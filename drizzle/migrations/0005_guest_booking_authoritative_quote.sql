CREATE OR REPLACE FUNCTION public.guest_stay_quote(p_guest uuid,p_room uuid,p_check_in date,p_check_out date,p_adults integer,p_children integer,p_rate_plan uuid DEFAULT NULL,p_discount text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE r record; g record; rp record; ov record; rule record; dc record; d date; amount numeric; base numeric; subtotal numeric:=0; discount numeric:=0; nights jsonb:='[]'; included integer:=2; extra numeric:=0; room_count integer; occupied integer; occupancy integer; override_used boolean; seasonal_name text; day_used boolean; occupancy_used boolean;
BEGIN
 SELECT * INTO g FROM public.guests WHERE id=p_guest AND auth_user_id=auth.uid() AND deleted_at IS NULL;
 SELECT * INTO r FROM public.rooms WHERE id=p_room;
 IF g.id IS NULL OR r.id IS NULL OR g.organization_id IS DISTINCT FROM public.property_org(r.property_id) OR NOT public.guest_has_organization(g.organization_id) OR NOT EXISTS(SELECT 1 FROM public.properties WHERE id=r.property_id AND is_active) OR r.status='maintenance' THEN RAISE EXCEPTION 'Guest booking access denied'; END IF;
 IF p_check_out<=p_check_in OR p_check_in<(now() AT TIME ZONE 'Asia/Colombo')::date THEN RAISE EXCEPTION 'Invalid stay dates'; END IF;
 IF p_adults<1 OR p_children<0 OR p_adults+p_children>coalesce(r.max_guests,10) THEN RAISE EXCEPTION 'Guest count exceeds room capacity'; END IF;
 base:=r.price;
 IF p_rate_plan IS NOT NULL THEN
  SELECT * INTO rp FROM public.rate_plans WHERE id=p_rate_plan AND property_id=r.property_id AND is_active;
  IF rp.id IS NULL THEN RAISE EXCEPTION 'Rate plan unavailable'; END IF;
  IF p_check_out-p_check_in<rp.min_stay OR (rp.max_stay IS NOT NULL AND p_check_out-p_check_in>rp.max_stay) THEN RAISE EXCEPTION 'Stay length is outside the rate plan limits'; END IF;
  base:=rp.base_price; included:=rp.included_guests; extra:=greatest(0,p_adults+p_children-included)*rp.extra_guest_fee;
  SELECT price_override INTO amount FROM public.rate_plan_room_types WHERE rate_plan_id=p_rate_plan AND room_type=r.room_type LIMIT 1;
  base:=coalesce(amount,base);
 END IF;
 SELECT count(*) INTO room_count FROM public.rooms WHERE property_id=r.property_id AND status<>'maintenance';
 FOR d IN SELECT generate_series(p_check_in,p_check_out-1,'1 day'::interval)::date LOOP
  amount:=base; override_used:=false; seasonal_name:=NULL; day_used:=false; occupancy_used:=false;
  SELECT * INTO ov FROM public.rate_overrides WHERE property_id=r.property_id AND room_type=r.room_type AND date=d AND (rate_plan_id IS NULL OR rate_plan_id=p_rate_plan) ORDER BY (rate_plan_id IS NOT NULL) DESC LIMIT 1;
  IF ov.id IS NOT NULL THEN
   IF ov.closed OR (ov.min_stay IS NOT NULL AND p_check_out-p_check_in<ov.min_stay) THEN RAISE EXCEPTION 'Selected dates are not bookable'; END IF;
   amount:=ov.price; override_used:=true;
  ELSE
   SELECT * INTO rule FROM public.seasonal_rules WHERE property_id=r.property_id AND is_active AND d BETWEEN start_date AND end_date AND (rate_plan_id IS NULL OR rate_plan_id=p_rate_plan) ORDER BY priority DESC,id LIMIT 1;
   IF rule.id IS NOT NULL THEN amount:=CASE WHEN rule.modifier_type='percent' THEN amount*(1+rule.modifier_value/100) ELSE amount+rule.modifier_value END; seasonal_name:=rule.name; END IF;
   SELECT * INTO rule FROM public.day_of_week_rules WHERE property_id=r.property_id AND is_active AND day_of_week=extract(dow FROM d) AND (rate_plan_id IS NULL OR rate_plan_id=p_rate_plan) ORDER BY id LIMIT 1;
   IF rule.id IS NOT NULL THEN amount:=CASE WHEN rule.modifier_type='percent' THEN amount*(1+rule.modifier_value/100) ELSE amount+rule.modifier_value END; day_used:=true; END IF;
   SELECT count(DISTINCT room_id) INTO occupied FROM public.bookings WHERE property_id=r.property_id AND check_in<=d AND check_out>d AND (status IN ('confirmed','checked_in','pending') OR (status='needs_review' AND (hold_expires_at IS NULL OR hold_expires_at>now())));
   occupancy:=CASE WHEN room_count>0 THEN round(occupied*100.0/room_count) ELSE 0 END;
   SELECT * INTO rule FROM public.occupancy_pricing_rules WHERE property_id=r.property_id AND is_active AND occupancy_threshold<=occupancy AND occupancy>0 ORDER BY occupancy_threshold DESC,id LIMIT 1;
   IF rule.id IS NOT NULL THEN amount:=CASE WHEN rule.modifier_type='percent' THEN amount*(1+rule.modifier_value/100) ELSE amount+rule.modifier_value END; occupancy_used:=true; END IF;
   amount:=amount+extra;
  END IF;
  amount:=greatest(0,round(amount,2)); subtotal:=subtotal+amount;
  nights:=nights||jsonb_build_array(jsonb_build_object('date',d,'basePrice',base,'finalPrice',amount,'override',override_used,'seasonal',seasonal_name,'dayOfWeek',day_used,'occupancy',occupancy_used,'closed',false));
 END LOOP;
 IF nullif(trim(p_discount),'') IS NOT NULL THEN
  SELECT * INTO dc FROM public.discount_codes WHERE property_id=r.property_id AND code=upper(trim(p_discount)) AND is_active AND (start_date IS NULL OR start_date<=(now() AT TIME ZONE 'Asia/Colombo')::date) AND (end_date IS NULL OR end_date>=(now() AT TIME ZONE 'Asia/Colombo')::date);
  IF dc.id IS NULL OR (dc.max_usage IS NOT NULL AND (SELECT count(*) FROM public.discount_code_usages WHERE discount_code_id=dc.id)>=dc.max_usage) THEN RAISE EXCEPTION 'Discount code unavailable'; END IF;
  discount:=least(subtotal,CASE WHEN dc.discount_type='percent' THEN subtotal*dc.discount_value/100 ELSE dc.discount_value END);
 END IF;
 RETURN jsonb_build_object('nights',nights,'subtotal',subtotal,'discount',round(discount,2),'discountCode',dc.code,'discountCodeId',dc.id,'total',round(subtotal-discount,2),'ratePlanName',rp.name,'extraGuestFee',extra*(p_check_out-p_check_in));
END $$;
REVOKE ALL ON FUNCTION public.guest_stay_quote(uuid,uuid,date,date,integer,integer,uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.guest_stay_quote(uuid,uuid,date,date,integer,integer,uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.guard_guest_booking_price() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE quote jsonb; code text;
BEGIN
 IF auth.uid() IS NOT NULL AND public.is_guest() THEN
  IF NEW.status<>'confirmed' OR NEW.booking_source<>'direct' THEN RAISE EXCEPTION 'Invalid guest booking status or source'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.guest_available_rooms(NEW.property_id,NEW.check_in,NEW.check_out) WHERE id=NEW.room_id) THEN RAISE EXCEPTION 'Room is no longer available'; END IF;
  IF NEW.discount_code_id IS NOT NULL THEN SELECT d.code INTO code FROM public.discount_codes d WHERE d.id=NEW.discount_code_id FOR UPDATE; END IF;
  quote:=public.guest_stay_quote(NEW.guest_id,NEW.room_id,NEW.check_in,NEW.check_out,NEW.num_adults,NEW.num_children,NEW.rate_plan_id,code);
  NEW.total_amount:=(quote->>'total')::numeric; NEW.discount_amount:=(quote->>'discount')::numeric; NEW.price_breakdown:=quote; NEW.num_guests:=NEW.num_adults+NEW.num_children;
  NEW.created_by:=auth.uid(); NEW.commission_rate:=0; NEW.commission_amount:=0; NEW.ota_price:=NULL; NEW.bank_fee_amount:=0;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guest_booking_price_guard BEFORE INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.guard_guest_booking_price();
CREATE OR REPLACE FUNCTION public.record_guest_booking_discount() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF public.is_guest() AND NEW.discount_code_id IS NOT NULL THEN INSERT INTO public.discount_code_usages(discount_code_id,booking_id) VALUES(NEW.discount_code_id,NEW.id); END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guest_booking_discount_usage AFTER INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.record_guest_booking_discount();
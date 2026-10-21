CREATE OR REPLACE FUNCTION public.prevent_booking_overlap() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(NEW.room_id::text,0));
 IF NEW.status NOT IN ('confirmed','checked_in','pending','needs_review') OR (NEW.status='needs_review' AND NEW.hold_expires_at IS NOT NULL AND NEW.hold_expires_at<=now()) THEN RETURN NEW; END IF;
 IF EXISTS(SELECT 1 FROM public.bookings b WHERE b.room_id=NEW.room_id AND b.id<>NEW.id AND b.check_in<NEW.check_out AND b.check_out>NEW.check_in AND (b.status IN ('confirmed','checked_in','pending') OR (b.status='needs_review' AND (b.hold_expires_at IS NULL OR b.hold_expires_at>now())))) THEN RAISE EXCEPTION 'Room is already booked for these dates'; END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.check_booking_overlap(p_room_id uuid,p_check_in date,p_check_out date,p_exclude_booking_id uuid DEFAULT NULL) RETURNS TABLE(has_overlap boolean,conflicting_booking_id uuid,conflicting_check_in date,conflicting_check_out date,conflicting_guest_name text) LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.is_staff() OR NOT EXISTS(SELECT 1 FROM public.rooms r WHERE r.id=p_room_id AND public.can_reach_property(r.property_id) AND (public.is_admin() OR public.is_manager() OR EXISTS(SELECT 1 FROM public.user_property_access a WHERE a.user_id=auth.uid() AND a.property_id=r.property_id))) THEN RAISE EXCEPTION 'Booking access denied'; END IF;
 RETURN QUERY SELECT true,b.id,b.check_in,b.check_out,g.name FROM public.bookings b JOIN public.guests g ON g.id=b.guest_id WHERE b.room_id=p_room_id AND (p_exclude_booking_id IS NULL OR b.id<>p_exclude_booking_id) AND b.check_in<p_check_out AND b.check_out>p_check_in AND (b.status IN ('confirmed','checked_in','pending') OR (b.status='needs_review' AND (b.hold_expires_at IS NULL OR b.hold_expires_at>now()))) LIMIT 1;
 IF NOT FOUND THEN RETURN QUERY SELECT false,NULL::uuid,NULL::date,NULL::date,NULL::text; END IF;
END $$;
REVOKE ALL ON FUNCTION public.check_booking_overlap(uuid,date,date,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.check_booking_overlap(uuid,date,date,uuid) TO authenticated;
ALTER POLICY "Company isolation" ON public.passport_photos USING (public.can_reach_guest(property_id,guest_id)) WITH CHECK (public.can_reach_guest(property_id,guest_id));
CREATE OR REPLACE FUNCTION public.consume_passport_upload(p_user uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE recent public.upload_rate_limits%ROWTYPE;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('passport-upload:'||p_user::text,0));
 SELECT * INTO recent FROM public.upload_rate_limits WHERE user_id=p_user AND action_type='passport_upload' AND window_start>now()-interval '1 hour' ORDER BY window_start DESC LIMIT 1 FOR UPDATE;
 IF recent.id IS NOT NULL THEN
  IF recent.request_count>=3 THEN RETURN false; END IF;
  UPDATE public.upload_rate_limits SET request_count=request_count+1 WHERE id=recent.id;
 ELSE INSERT INTO public.upload_rate_limits(user_id,action_type,request_count) VALUES(p_user,'passport_upload',1);
 END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.consume_passport_upload(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.consume_passport_upload(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.guest_available_rooms(p_property uuid,p_check_in date,p_check_out date)
RETURNS TABLE(id uuid,room_number text,room_type text,price numeric,max_guests integer,description text,property_id uuid)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.is_guest() OR NOT public.guest_has_organization(public.property_org(p_property)) OR NOT EXISTS(SELECT 1 FROM public.properties p WHERE p.id=p_property AND p.is_active) THEN RAISE EXCEPTION 'Portal access denied'; END IF;
 IF p_check_in IS NULL OR p_check_out IS NULL OR p_check_out<=p_check_in THEN RAISE EXCEPTION 'Check-out must be after check-in'; END IF;
 RETURN QUERY SELECT r.id,r.room_number,r.room_type,r.price,r.max_guests,r.description,r.property_id FROM public.rooms r
 WHERE r.property_id=p_property AND r.status<>'maintenance'
 AND NOT EXISTS(SELECT 1 FROM public.bookings b WHERE b.room_id=r.id AND b.check_in<p_check_out AND b.check_out>p_check_in AND (b.status IN ('confirmed','checked_in','pending') OR (b.status='needs_review' AND (b.hold_expires_at IS NULL OR b.hold_expires_at>now()))))
 AND NOT EXISTS(SELECT 1 FROM public.room_availability a WHERE a.room_id=r.id AND NOT a.is_available AND a.date>=p_check_in AND a.date<p_check_out);
END $$;
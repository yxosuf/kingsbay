ALTER TABLE public.guests ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id);
UPDATE public.guests g SET organization_id = COALESCE((SELECT p.organization_id FROM public.properties p WHERE p.id=g.property_id), (SELECT p.organization_id FROM public.bookings b JOIN public.properties p ON p.id=b.property_id WHERE b.guest_id=g.id ORDER BY b.created_at LIMIT 1), (SELECT id FROM public.organizations WHERE slug='kings-bay')) WHERE g.organization_id IS NULL;
DROP INDEX IF EXISTS public.idx_guests_auth_user_id;
CREATE UNIQUE INDEX IF NOT EXISTS guests_auth_organization_unique ON public.guests(auth_user_id, organization_id) WHERE auth_user_id IS NOT NULL AND organization_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS guests_organization_idx ON public.guests(organization_id);

CREATE OR REPLACE FUNCTION public.resolve_guest_portal(p_slug text)
RETURNS TABLE(id uuid, name text, slug text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT o.id,o.name,o.slug FROM public.organizations o WHERE o.slug=p_slug AND o.status='active'
$$;
REVOKE ALL ON FUNCTION public.resolve_guest_portal(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_guest_portal(text) TO anon,authenticated;

CREATE OR REPLACE FUNCTION public.join_guest_portal(p_slug text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE org uuid; gid uuid; u record;
BEGIN
 IF auth.uid() IS NULL OR EXISTS(SELECT 1 FROM public.organization_members WHERE user_id=auth.uid()) THEN RAISE EXCEPTION 'Guest sign-in required'; END IF;
 SELECT id INTO org FROM public.organizations WHERE slug=p_slug AND status='active';
 IF org IS NULL THEN RAISE EXCEPTION 'Portal unavailable'; END IF;
 SELECT id INTO gid FROM public.guests WHERE auth_user_id=auth.uid() AND organization_id=org;
 IF gid IS NOT NULL THEN RETURN gid; END IF;
 SELECT email,raw_user_meta_data INTO u FROM auth.users WHERE id=auth.uid();
 INSERT INTO public.guests(name,email,phone,auth_user_id,guest_type,organization_id)
 VALUES(left(coalesce(nullif(u.raw_user_meta_data->>'full_name',''),u.email),200),u.email,nullif(u.raw_user_meta_data->>'phone',''),auth.uid(),'international',org)
 ON CONFLICT (auth_user_id,organization_id) WHERE auth_user_id IS NOT NULL AND organization_id IS NOT NULL DO UPDATE SET auth_user_id=EXCLUDED.auth_user_id RETURNING id INTO gid;
 RETURN gid;
END $$;
REVOKE ALL ON FUNCTION public.join_guest_portal(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.join_guest_portal(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.handle_guest_signup() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE org uuid;
BEGIN
 IF NEW.raw_user_meta_data->>'user_type'='guest' THEN
  SELECT id INTO org FROM public.organizations WHERE slug=coalesce(nullif(NEW.raw_user_meta_data->>'portal_slug',''),'kings-bay') AND status='active';
  IF org IS NOT NULL THEN
   INSERT INTO public.guests(name,email,phone,auth_user_id,guest_type,organization_id)
   VALUES(coalesce(NEW.raw_user_meta_data->>'full_name',NEW.email),NEW.email,nullif(NEW.raw_user_meta_data->>'phone',''),NEW.id,'international',org);
  END IF;
 END IF;
 RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.guest_has_organization(org uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND EXISTS(SELECT 1 FROM public.guests g JOIN public.organizations o ON o.id=g.organization_id WHERE g.auth_user_id=auth.uid() AND g.organization_id=org AND g.deleted_at IS NULL AND o.status='active')
$$;
REVOKE ALL ON FUNCTION public.guest_has_organization(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.guest_has_organization(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.can_reach_property(prop uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT CASE WHEN EXISTS(SELECT 1 FROM public.organization_members WHERE user_id=auth.uid()) THEN prop IS NULL OR public.is_org_member(public.property_org(prop)) ELSE prop IS NOT NULL AND public.guest_has_organization(public.property_org(prop)) END
$$;
CREATE OR REPLACE FUNCTION public.can_reach_guest(g_property uuid,g_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.guests g WHERE g.id=g_id AND (public.is_org_member(g.organization_id) OR (g.auth_user_id=auth.uid() AND public.guest_has_organization(g.organization_id))))
$$;
ALTER POLICY "Company isolation" ON public.properties USING (public.is_org_member(organization_id) OR (is_active AND public.guest_has_organization(organization_id)));
ALTER POLICY "Company isolation" ON public.services USING (organization_id IS NULL OR public.is_org_member(organization_id) OR public.guest_has_organization(organization_id));

CREATE OR REPLACE FUNCTION public.guard_guest_organization() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='UPDATE' AND auth.uid() IS NOT NULL AND NOT public.is_staff() THEN
  NEW.organization_id:=OLD.organization_id; NEW.auth_user_id:=OLD.auth_user_id;
 ELSIF NEW.property_id IS NOT NULL THEN
  IF NEW.organization_id IS NOT NULL AND NEW.organization_id IS DISTINCT FROM public.property_org(NEW.property_id) THEN RAISE EXCEPTION 'Guest company mismatch'; END IF;
  NEW.organization_id:=public.property_org(NEW.property_id);
 ELSIF NEW.organization_id IS NULL THEN NEW.organization_id:=public.current_org_id();
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guest_organization_guard BEFORE INSERT OR UPDATE ON public.guests FOR EACH ROW EXECUTE FUNCTION public.guard_guest_organization();

CREATE OR REPLACE FUNCTION public.guard_booking_guest_organization() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE guest_org uuid;
BEGIN
 SELECT organization_id INTO guest_org FROM public.guests WHERE id=NEW.guest_id;
 IF guest_org IS DISTINCT FROM public.property_org(NEW.property_id) THEN RAISE EXCEPTION 'Booking and guest must belong to the same company'; END IF;
 IF NEW.rate_plan_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.rate_plans WHERE id=NEW.rate_plan_id AND property_id=NEW.property_id) THEN RAISE EXCEPTION 'Rate plan property mismatch'; END IF;
 IF NEW.discount_code_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.discount_codes WHERE id=NEW.discount_code_id AND property_id=NEW.property_id) THEN RAISE EXCEPTION 'Discount property mismatch'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER booking_guest_company_guard BEFORE INSERT OR UPDATE OF guest_id,property_id,room_id,rate_plan_id,discount_code_id ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.guard_booking_guest_organization();

CREATE OR REPLACE FUNCTION public.guest_available_rooms(p_property uuid,p_check_in date,p_check_out date)
RETURNS TABLE(id uuid,room_number text,room_type text,price numeric,max_guests integer,description text,property_id uuid)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.is_guest() OR NOT public.guest_has_organization(public.property_org(p_property)) OR NOT EXISTS(SELECT 1 FROM public.properties WHERE id=p_property AND is_active) THEN RAISE EXCEPTION 'Portal access denied'; END IF;
 IF p_check_out<=p_check_in THEN RAISE EXCEPTION 'Check-out must be after check-in'; END IF;
 RETURN QUERY SELECT r.id,r.room_number,r.room_type,r.price,r.max_guests,r.description,r.property_id FROM public.rooms r
 WHERE r.property_id=p_property AND r.status<>'maintenance'
 AND NOT EXISTS(SELECT 1 FROM public.bookings b WHERE b.room_id=r.id AND b.check_in<p_check_out AND b.check_out>p_check_in AND (b.status IN ('confirmed','checked_in','pending') OR (b.status='needs_review' AND (b.hold_expires_at IS NULL OR b.hold_expires_at>now()))))
 AND NOT EXISTS(SELECT 1 FROM public.room_availability a WHERE a.room_id=r.id AND NOT a.is_available AND a.date>=p_check_in AND a.date<p_check_out);
END $$;
REVOKE ALL ON FUNCTION public.guest_available_rooms(uuid,date,date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.guest_available_rooms(uuid,date,date) TO authenticated;

CREATE OR REPLACE FUNCTION public.can_access_private_photo(p_bucket text,p_path text) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF p_bucket='passports' THEN RETURN EXISTS(SELECT 1 FROM public.passport_photos pp JOIN public.guests g ON g.id=pp.guest_id WHERE pp.storage_path=p_path AND pp.deleted_at IS NULL AND (public.is_org_member(g.organization_id) OR g.auth_user_id=auth.uid())); END IF;
 IF p_bucket='housekeeping-photos' THEN RETURN EXISTS(SELECT 1 FROM public.housekeeping_task_instances t WHERE t.id::text=split_part(p_path,'/',1) AND public.can_reach_property(t.property_id)); END IF;
 RETURN false;
END $$;
REVOKE ALL ON FUNCTION public.can_access_private_photo(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_access_private_photo(text,text) TO authenticated;
CREATE POLICY "Private photo company isolation" ON storage.objects AS RESTRICTIVE FOR ALL TO authenticated USING (bucket_id NOT IN ('passports','housekeeping-photos','guest-documents') OR public.can_access_private_photo(bucket_id,name)) WITH CHECK (bucket_id NOT IN ('passports','housekeeping-photos','guest-documents') OR public.can_access_private_photo(bucket_id,name));
CREATE POLICY "Guests view own passport" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='passports' AND public.can_access_private_photo(bucket_id,name));
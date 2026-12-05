CREATE OR REPLACE FUNCTION public.guard_profile_email()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN NEW.email := OLD.email; NEW.id := OLD.id; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_profile_email_trg ON public.profiles;
CREATE TRIGGER guard_profile_email_trg BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_profile_email();

CREATE OR REPLACE FUNCTION public.add_org_member_by_email(p_email text, p_role staff_role)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_org uuid := public.current_org_id();
  v_target uuid;
BEGIN
  IF v_org IS NULL OR public.org_role(v_org) <> 'admin' THEN
    RAISE EXCEPTION 'Only company admins can add staff';
  END IF;
  SELECT u.id INTO v_target FROM auth.users u
   WHERE lower(u.email) = lower(trim(p_email)) AND u.email_confirmed_at IS NOT NULL LIMIT 1;
  IF v_target IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_target) THEN
    RAISE EXCEPTION 'No account found for that email. Ask them to sign up first.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.organization_members WHERE user_id = v_target) THEN
    RAISE EXCEPTION 'This person already belongs to a company';
  END IF;
  INSERT INTO public.organization_members (org_id, user_id, role, status, invited_by)
  VALUES (v_org, v_target, p_role, 'active', auth.uid());
  RETURN v_target;
END;
$function$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role staff_role)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT (_user_id = auth.uid() OR auth.role() = 'service_role') AND EXISTS (
    SELECT 1 FROM public.organization_members m
    JOIN public.organizations o ON o.id = m.org_id
    WHERE m.user_id = _user_id AND m.role = _role AND m.status = 'active' AND o.status = 'active'
  )
$function$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, staff_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, staff_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.org_has_plan(org uuid, min_plan plan_tier)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT (auth.role() = 'service_role' OR public.is_org_member(org) OR public.is_platform_admin() OR public.guest_has_organization(org))
    AND COALESCE((SELECT public.plan_rank(plan) >= public.plan_rank(min_plan)
                   FROM public.organizations WHERE id = org AND status = 'active'), false)
$function$;
REVOKE EXECUTE ON FUNCTION public.org_has_plan(uuid, plan_tier) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.org_has_plan(uuid, plan_tier) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.assert_plan(uuid, plan_tier) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.assert_plan(uuid, plan_tier) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guard_room_price()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.price IS DISTINCT FROM OLD.price
     AND public.org_role(public.property_org(NEW.property_id)) IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Only company admins can change room prices';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_room_price_trg ON public.rooms;
CREATE TRIGGER guard_room_price_trg BEFORE UPDATE ON public.rooms FOR EACH ROW EXECUTE FUNCTION public.guard_room_price();

CREATE OR REPLACE FUNCTION public.guard_guest_service_price()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_price numeric;
BEGIN
  IF auth.uid() IS NOT NULL AND public.is_guest() THEN
    SELECT price INTO v_price FROM public.services WHERE id = NEW.service_id AND coalesce(is_active, true);
    IF v_price IS NULL THEN RAISE EXCEPTION 'Service unavailable'; END IF;
    IF NEW.quantity IS NULL OR NEW.quantity < 1 OR NEW.quantity > 50 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
    NEW.unit_price := v_price;
    NEW.total_price := v_price * NEW.quantity;
    NEW.created_by := auth.uid();
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_guest_service_price_trg ON public.guest_services;
CREATE TRIGGER guard_guest_service_price_trg BEFORE INSERT OR UPDATE ON public.guest_services FOR EACH ROW EXECUTE FUNCTION public.guard_guest_service_price();
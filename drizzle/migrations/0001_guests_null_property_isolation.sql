CREATE OR REPLACE FUNCTION public.can_reach_guest(g_property uuid, g_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN NOT EXISTS (SELECT 1 FROM public.organization_members WHERE user_id = auth.uid()) THEN true
    WHEN g_property IS NOT NULL THEN public.is_org_member(public.property_org(g_property))
    ELSE EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.guest_id = g_id AND public.is_org_member(public.property_org(b.property_id)))
      OR NOT EXISTS (SELECT 1 FROM public.bookings b WHERE b.guest_id = g_id)
         AND public.is_org_member((SELECT id FROM public.organizations WHERE slug = 'kings-bay'))
  END
$$;

DROP POLICY "Company isolation" ON public.guests;
CREATE POLICY "Company isolation" ON public.guests AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.can_reach_guest(property_id, id))
  WITH CHECK (public.can_reach_guest(property_id, id));
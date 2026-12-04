DROP POLICY IF EXISTS "Company isolation" ON public.guests;
CREATE POLICY "Company isolation select" ON public.guests AS RESTRICTIVE FOR SELECT TO authenticated USING (public.can_reach_guest(property_id, id));
CREATE POLICY "Company isolation update" ON public.guests AS RESTRICTIVE FOR UPDATE TO authenticated USING (public.can_reach_guest(property_id, id)) WITH CHECK (public.can_reach_guest(property_id, id));
CREATE POLICY "Company isolation delete" ON public.guests AS RESTRICTIVE FOR DELETE TO authenticated USING (public.can_reach_guest(property_id, id));
CREATE POLICY "Company isolation insert" ON public.guests AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (
  public.is_org_member(organization_id) OR (auth_user_id = auth.uid() AND public.guest_has_organization(organization_id) IS NOT FALSE)
);
ALTER TABLE public.rooms DROP CONSTRAINT IF EXISTS rooms_room_number_key;
ALTER TABLE public.rooms ADD CONSTRAINT rooms_property_room_number_key UNIQUE (property_id, room_number);
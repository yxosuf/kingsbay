DROP POLICY IF EXISTS "Company isolation insert" ON public.guests;
CREATE POLICY "Company isolation insert" ON public.guests AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (
  public.is_org_member(organization_id)
  OR (auth_user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = organization_id AND o.status = 'active'))
);
DROP POLICY "Company isolation" ON public.audit_logs;
CREATE POLICY "Company isolation" ON public.audit_logs AS RESTRICTIVE FOR ALL TO authenticated
  USING (CASE WHEN property_id IS NULL THEN user_id = auth.uid() OR public.shares_org_with(user_id)
              ELSE public.can_reach_property(property_id) END)
  WITH CHECK (CASE WHEN property_id IS NULL THEN user_id = auth.uid()
              ELSE public.can_reach_property(property_id) END);
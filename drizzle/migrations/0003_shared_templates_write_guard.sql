CREATE POLICY "Shared templates read-only" ON public.housekeeping_checklists AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (property_id IS NOT NULL OR public.is_platform_admin()) WITH CHECK (property_id IS NOT NULL OR public.is_platform_admin());
CREATE POLICY "Shared templates no delete" ON public.housekeeping_checklists AS RESTRICTIVE FOR DELETE TO authenticated
  USING (property_id IS NOT NULL OR public.is_platform_admin());
CREATE POLICY "Shared accounts read-only" ON public.ledger_accounts AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (property_id IS NOT NULL OR public.is_platform_admin()) WITH CHECK (property_id IS NOT NULL OR public.is_platform_admin());
CREATE POLICY "Shared accounts no delete" ON public.ledger_accounts AS RESTRICTIVE FOR DELETE TO authenticated
  USING (property_id IS NOT NULL OR public.is_platform_admin());
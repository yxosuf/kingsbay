REVOKE INSERT, UPDATE, DELETE ON public.upload_rate_limits FROM anon,authenticated;
GRANT SELECT ON public.upload_rate_limits TO authenticated;
GRANT ALL ON public.upload_rate_limits TO service_role;
DO $$ DECLARE definition text; BEGIN
SELECT pg_get_functiondef('public.guest_stay_quote(uuid,uuid,date,date,integer,integer,uuid,text)'::regprocedure) INTO definition;
definition:=replace(definition,'IF p_check_out<=p_check_in OR','IF p_check_in IS NULL OR p_check_out IS NULL OR p_check_out<=p_check_in OR');
definition:=replace(definition,'IF p_adults<1 OR p_children<0 OR','IF p_adults IS NULL OR p_children IS NULL OR p_adults<1 OR p_children<0 OR');
EXECUTE definition;
END $$;
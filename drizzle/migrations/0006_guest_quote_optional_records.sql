DO $$ DECLARE definition text; BEGIN
 SELECT pg_get_functiondef('public.guest_stay_quote(uuid,uuid,date,date,integer,integer,uuid,text)'::regprocedure) INTO definition;
 definition := replace(definition, 'rp record;', 'rp public.rate_plans%ROWTYPE;');
 definition := replace(definition, 'dc record;', 'dc public.discount_codes%ROWTYPE;');
 EXECUTE definition;
END $$;
ALTER TABLE public.user_settings ADD COLUMN IF NOT EXISTS palette text NOT NULL DEFAULT 'clubm';
ALTER TABLE public.user_settings ALTER COLUMN theme SET DEFAULT 'light';
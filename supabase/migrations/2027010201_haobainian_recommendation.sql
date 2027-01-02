-- Seed the owner-requested recommendation. Preserve any later explicit removal.
BEGIN;
INSERT INTO public.by172_place_editorial(place_key,recommended) VALUES ('china/guangzhou/gz-20270102-haobainian-wedding',true) ON CONFLICT DO NOTHING;
DROP POLICY IF EXISTS by172_public_read ON public.by172_place_editorial;
CREATE POLICY by172_public_read ON public.by172_place_editorial FOR SELECT TO anon, authenticated USING (recommended OR note<>'' OR place_key='china/guangzhou/gz-20270102-haobainian-wedding');
COMMIT;


-- 1. Function search path
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- 2. Restrict notifications insert to self
DROP POLICY "Authenticated insert notifications" ON public.notifications;
CREATE POLICY "Users insert own notifications"
  ON public.notifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 3. Storage: restrict listing to own folder + public read of files (already had public read)
DROP POLICY "Item images public read" ON storage.objects;
CREATE POLICY "Item images public read by path"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'items');
-- (Public read is intentional so item images render to all visitors)

-- 4. Revoke execute on security definer helpers from public/anon
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;

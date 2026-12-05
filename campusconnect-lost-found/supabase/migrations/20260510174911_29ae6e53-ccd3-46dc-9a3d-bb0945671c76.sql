
-- Roles enum & table
CREATE TYPE public.app_role AS ENUM ('admin', 'student');

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  usn TEXT,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- Items
CREATE TYPE public.item_type AS ENUM ('lost', 'found');
CREATE TYPE public.item_status AS ENUM ('open', 'claimed', 'returned', 'closed');
CREATE TYPE public.item_category AS ENUM ('electronics','id_cards','bags','accessories','books','keys','others');

CREATE TABLE public.items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type item_type NOT NULL,
  status item_status NOT NULL DEFAULT 'open',
  name TEXT NOT NULL,
  description TEXT,
  category item_category NOT NULL DEFAULT 'others',
  location TEXT,
  date_event DATE NOT NULL DEFAULT CURRENT_DATE,
  image_url TEXT,
  contact TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
CREATE INDEX items_type_status_idx ON public.items(type, status);
CREATE INDEX items_category_idx ON public.items(category);

-- Claims
CREATE TYPE public.claim_status AS ENUM ('pending','approved','rejected');
CREATE TABLE public.claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  claimant_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message TEXT,
  status claim_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;

-- Notifications
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT,
  link TEXT,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Auto profile + role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, usn, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'usn', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'student');
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER items_updated_at BEFORE UPDATE ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER claims_updated_at BEFORE UPDATE ON public.claims
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- RLS Policies

-- profiles: viewable by any signed-in user (so item cards can show finder name); only owner updates
CREATE POLICY "Profiles viewable by authenticated"
  ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users insert own profile"
  ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- user_roles: user can read own roles; admins read all
CREATE POLICY "Users read own roles"
  ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins read all roles"
  ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins manage roles"
  ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

-- items: anyone authenticated browse; owner CRUD; admin all
CREATE POLICY "Items viewable by authenticated"
  ON public.items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users insert own items"
  ON public.items FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own items"
  ON public.items FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users delete own items"
  ON public.items FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage items"
  ON public.items FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

-- claims: claimant + item owner + admin can read; claimant inserts; item owner/admin updates
CREATE POLICY "Claims read by involved parties"
  ON public.claims FOR SELECT TO authenticated USING (
    auth.uid() = claimant_id
    OR EXISTS (SELECT 1 FROM public.items i WHERE i.id = claims.item_id AND i.user_id = auth.uid())
    OR public.has_role(auth.uid(),'admin')
  );
CREATE POLICY "Users create own claims"
  ON public.claims FOR INSERT TO authenticated WITH CHECK (auth.uid() = claimant_id);
CREATE POLICY "Item owner or admin update claims"
  ON public.claims FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.items i WHERE i.id = claims.item_id AND i.user_id = auth.uid())
    OR public.has_role(auth.uid(),'admin')
  );

-- notifications: only owner reads/updates; system inserts via service role
CREATE POLICY "Users read own notifications"
  ON public.notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users update own notifications"
  ON public.notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Authenticated insert notifications"
  ON public.notifications FOR INSERT TO authenticated WITH CHECK (true);

-- Storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('items','items', true)
  ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Item images public read"
  ON storage.objects FOR SELECT USING (bucket_id = 'items');
CREATE POLICY "Authenticated upload item images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'items' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Owners update own item images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'items' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Owners delete own item images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'items' AND auth.uid()::text = (storage.foldername(name))[1]);

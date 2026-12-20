CREATE TYPE public.app_role AS ENUM ('host');
CREATE TYPE public.booking_status AS ENUM ('pending', 'confirmed');

-- Farm stays
CREATE TABLE public.farm_stays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  place text NOT NULL,
  district text NOT NULL,
  price_per_night integer NOT NULL CHECK (price_per_night > 0),
  description text NOT NULL,
  activities text[] NOT NULL DEFAULT '{}',
  host_name text NOT NULL,
  max_guests integer NOT NULL DEFAULT 6 CHECK (max_guests > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.farm_stays TO anon, authenticated;
GRANT ALL ON public.farm_stays TO service_role;
ALTER TABLE public.farm_stays ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view farm stays" ON public.farm_stays FOR SELECT TO anon, authenticated USING (true);

-- Profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "Users create own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, left(coalesce(NEW.raw_user_meta_data ->> 'full_name', ''), 100))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Roles
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Bookings
CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stay_id uuid NOT NULL REFERENCES public.farm_stays(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  guest_name text NOT NULL CHECK (char_length(guest_name) BETWEEN 1 AND 100),
  phone text NOT NULL CHECK (char_length(phone) BETWEEN 7 AND 20),
  check_in date NOT NULL,
  check_out date NOT NULL,
  guests integer NOT NULL CHECK (guests BETWEEN 1 AND 30),
  status public.booking_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (check_out > check_in)
);
CREATE INDEX bookings_user_created_idx ON public.bookings (user_id, created_at DESC);
CREATE INDEX bookings_stay_id_idx ON public.bookings (stay_id);
CREATE INDEX bookings_created_idx ON public.bookings (created_at DESC, id);
GRANT SELECT, INSERT, UPDATE ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Guests view own bookings, hosts view all" ON public.bookings FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'host')));
CREATE POLICY "Guests create own pending bookings" ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND status = 'pending');
CREATE POLICY "Hosts update bookings" ON public.bookings FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'host')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'host')));

-- Sample stays
INSERT INTO public.farm_stays (slug, name, place, district, price_per_night, description, activities, host_name, max_guests) VALUES
('coorg-coffee-trails', 'Coorg Coffee Trails Homestay', 'Madikeri', 'Kodagu', 3200,
 'A family-run homestay inside a shaded coffee and pepper estate. Wake up to mist over the hills, walk the plantation with the planter and end the day with home-cooked Kodava food.',
 ARRAY['Plantation walk','Coffee tasting','Bird watching','Trekking','Farm cooking'], 'Poovaiah family', 6),
('sakleshpur-areca-farm', 'Malnad Areca Farm', 'Sakleshpur', 'Hassan', 2800,
 'A tiled-roof Malnad house surrounded by areca palms and cardamom. Ideal for monsoon lovers, with a stream on the property and green hills all around.',
 ARRAY['Plantation walk','Trekking','Waterfall visit','Campfire'], 'Gowda family', 8),
('chikmagalur-hills-estate', 'Chikmagalur Hills Estate', 'Mullayanagiri foothills', 'Chikkamagaluru', 4500,
 'A heritage planter''s bungalow on a working coffee estate below Mullayanagiri. Spacious rooms, wide verandahs and guided walks from bean to cup.',
 ARRAY['Coffee tasting','Plantation walk','Trekking','Bird watching','Campfire'], 'Shetty family', 10),
('hampi-paddy-cottages', 'Hampi Paddy Field Cottages', 'Anegundi', 'Koppal', 2200,
 'Simple mud-and-thatch cottages set among paddy fields and boulders across the river from Hampi. Cross the Tungabhadra by coracle and cycle through the old village.',
 ARRAY['Coracle ride','Village walk','Cycling','Farm cooking'], 'Hanumantha', 4),
('sirsi-spice-garden', 'Sirsi Spice Garden Stay', 'Sirsi', 'Uttara Kannada', 2500,
 'A Havyaka farm home in the Western Ghats growing pepper, vanilla, nutmeg and areca. Taste food cooked with spices picked that morning and visit nearby waterfalls.',
 ARRAY['Plantation walk','Waterfall visit','Farm cooking','Bird watching'], 'Hegde family', 6),
('mandya-sugarcane-home', 'Mandya Sugarcane Village Home', 'Srirangapatna', 'Mandya', 1800,
 'Live with a farming family in the sugarcane belt near the Kaveri. Ride a bullock cart, watch jaggery being made and try your hand at farm work.',
 ARRAY['Bullock cart ride','Jaggery making','Village walk','Farm cooking','Cycling'], 'Shivanna', 5),
('kabini-riverside-farm', 'Kabini Riverside Farm', 'H.D. Kote', 'Mysuru', 5200,
 'A quiet organic farm on the Kabini backwaters at the edge of Nagarahole. Spot elephants and birds from the water and unwind by a campfire at night.',
 ARRAY['Wildlife safari','Coracle ride','Bird watching','Campfire'], 'Nagaraj', 8),
('gokarna-coconut-grove', 'Gokarna Coconut Grove Farm', 'Gokarna', 'Uttara Kannada', 3000,
 'Laterite-stone cottages under coconut palms, a short walk from a quiet beach. Go out with local fishermen, cycle the village lanes and eat fresh coastal food.',
 ARRAY['Fishing','Cycling','Village walk','Farm cooking'], 'Naik family', 6);
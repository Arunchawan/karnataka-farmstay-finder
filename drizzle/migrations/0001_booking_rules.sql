REVOKE UPDATE ON public.bookings FROM authenticated;
GRANT UPDATE (status) ON public.bookings TO authenticated;

CREATE OR REPLACE FUNCTION public.validate_booking()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  stay_max integer;
BEGIN
  IF NEW.check_in < current_date THEN
    RAISE EXCEPTION 'Check-in date cannot be in the past';
  END IF;
  SELECT max_guests INTO stay_max FROM public.farm_stays WHERE id = NEW.stay_id;
  IF stay_max IS NOT NULL AND NEW.guests > stay_max THEN
    RAISE EXCEPTION 'This stay hosts at most % guests', stay_max;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER bookings_validate_insert
  BEFORE INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.validate_booking();
CREATE OR REPLACE FUNCTION public.protect_student_dates()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.joined_on := CURRENT_DATE;
    NEW.last_paid_on := NULL;
    NEW.created_at := now();
  ELSE
    IF NEW.last_paid_on IS DISTINCT FROM OLD.last_paid_on
       AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
      RAISE EXCEPTION 'Only an admin can change payment dates' USING ERRCODE = '42501';
    END IF;
    IF NEW.joined_on IS DISTINCT FROM OLD.joined_on
       AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
      RAISE EXCEPTION 'Only an admin can change joining dates' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.protect_student_dates() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER protect_student_dates BEFORE INSERT OR UPDATE ON public.students
FOR EACH ROW EXECUTE FUNCTION public.protect_student_dates();

CREATE INDEX IF NOT EXISTS trial_bookings_normalized_phone_idx
ON public.trial_bookings ((regexp_replace(phone, '[^0-9]', '', 'g')), preferred_date, created_at);

CREATE OR REPLACE FUNCTION public.guard_trial_booking()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  phone_key text := regexp_replace(NEW.phone, '[^0-9]', '', 'g');
BEGIN
  IF length(phone_key) < 8 OR length(phone_key) > 16
     OR length(btrim(NEW.full_name)) < 2 OR length(NEW.full_name) > 100
     OR NEW.age < 3 OR NEW.age > 80 OR length(coalesce(NEW.message, '')) > 500 THEN
    RAISE EXCEPTION 'Invalid trial booking' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('trial:' || phone_key, 0));
  IF EXISTS (SELECT 1 FROM public.trial_bookings
             WHERE regexp_replace(phone, '[^0-9]', '', 'g') = phone_key
             AND preferred_date = NEW.preferred_date) THEN
    RAISE EXCEPTION 'TRIAL_DUPLICATE' USING ERRCODE = 'P0001';
  END IF;
  IF (SELECT count(*) FROM public.trial_bookings
      WHERE regexp_replace(phone, '[^0-9]', '', 'g') = phone_key
      AND created_at >= clock_timestamp() - interval '24 hours') >= 3 THEN
    RAISE EXCEPTION 'TRIAL_RATE_LIMIT' USING ERRCODE = 'P0001';
  END IF;
  NEW.phone := phone_key;
  NEW.created_at := clock_timestamp();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_trial_booking() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER guard_trial_booking BEFORE INSERT ON public.trial_bookings
FOR EACH ROW EXECUTE FUNCTION public.guard_trial_booking();
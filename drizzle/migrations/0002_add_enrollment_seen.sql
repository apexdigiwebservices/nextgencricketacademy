ALTER TABLE public.students ADD COLUMN enrollment_seen boolean NOT NULL DEFAULT true;
ALTER TABLE public.students ALTER COLUMN enrollment_seen SET DEFAULT false;

CREATE OR REPLACE FUNCTION public.protect_student_dates()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.joined_on := CURRENT_DATE;
    NEW.last_paid_on := NULL;
    NEW.created_at := now();
    NEW.enrollment_seen := false;
  ELSE
    IF NEW.last_paid_on IS DISTINCT FROM OLD.last_paid_on
       AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
      RAISE EXCEPTION 'Only an admin can change payment dates' USING ERRCODE = '42501';
    END IF;
    IF NEW.joined_on IS DISTINCT FROM OLD.joined_on
       AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
      RAISE EXCEPTION 'Only an admin can change joining dates' USING ERRCODE = '42501';
    END IF;
    IF NEW.enrollment_seen IS DISTINCT FROM OLD.enrollment_seen
       AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
      RAISE EXCEPTION 'Only an admin can change enrollment status' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.protect_student_dates() FROM PUBLIC, anon, authenticated;
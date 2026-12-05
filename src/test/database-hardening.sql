-- Run against the database through the SQL data tool. The inner exception
-- rolls back every test row, role and date adjustment, including on failure.
DO $$
DECLARE
  student_id uuid;
  test_user uuid := gen_random_uuid();
  test_phone text := '88' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
  row_joined date;
  row_paid date;
BEGIN
  test_phone := '88' || lpad((abs(hashtext(test_phone)::bigint) % 10000000000)::text, 10, '0');
  BEGIN
    PERFORM set_config('request.jwt.claim.sub', test_user::text, true);
    PERFORM set_config('request.jwt.claims', json_build_object('sub', test_user, 'role', 'authenticated')::text, true);

    INSERT INTO public.students(user_id, full_name, joined_on, last_paid_on)
    VALUES (test_user, 'Hardening regression test', '2000-01-01', '2099-01-01')
    RETURNING id, joined_on, last_paid_on INTO student_id, row_joined, row_paid;
    IF row_joined IS DISTINCT FROM CURRENT_DATE THEN RAISE EXCEPTION 'Joining date was not reset to today'; END IF;
    IF row_paid IS NOT NULL THEN RAISE EXCEPTION 'Payment date was not reset to NULL'; END IF;

    BEGIN
      UPDATE public.students SET last_paid_on = CURRENT_DATE WHERE id = student_id;
      RAISE EXCEPTION 'Non-admin changed payment date';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;

    INSERT INTO public.user_roles(user_id, role) VALUES (test_user, 'admin');
    UPDATE public.students SET last_paid_on = CURRENT_DATE WHERE id = student_id;
    SELECT last_paid_on INTO row_paid FROM public.students WHERE id = student_id;
    IF row_paid IS DISTINCT FROM CURRENT_DATE THEN RAISE EXCEPTION 'Admin payment update failed'; END IF;

    INSERT INTO public.trial_bookings(full_name, phone, age, preferred_date)
    VALUES ('Hardening regression test', test_phone, 20, '2099-01-01');
    BEGIN
      INSERT INTO public.trial_bookings(full_name, phone, age, preferred_date)
      VALUES ('Different name', '+' || test_phone, 25, '2099-01-01');
      RAISE EXCEPTION 'Duplicate phone/day booking was accepted' USING ERRCODE = 'ZX002';
    EXCEPTION WHEN SQLSTATE 'P0001' THEN
      IF SQLERRM <> 'TRIAL_DUPLICATE' THEN RAISE; END IF;
    END;

    INSERT INTO public.trial_bookings(full_name, phone, age, preferred_date)
    VALUES ('Hardening regression test', test_phone, 20, '2099-01-02'),
           ('Hardening regression test', test_phone, 20, '2099-01-03');
    BEGIN
      INSERT INTO public.trial_bookings(full_name, phone, age, preferred_date)
      VALUES ('Hardening regression test', test_phone, 20, '2099-01-04');
      RAISE EXCEPTION 'Fourth booking within 24h was accepted' USING ERRCODE = 'ZX002';
    EXCEPTION WHEN SQLSTATE 'P0001' THEN
      IF SQLERRM <> 'TRIAL_RATE_LIMIT' THEN RAISE; END IF;
    END;

    UPDATE public.trial_bookings SET created_at = clock_timestamp() - interval '24 hours 1 second'
    WHERE phone = test_phone AND preferred_date = '2099-01-01';
    INSERT INTO public.trial_bookings(full_name, phone, age, preferred_date)
    VALUES ('Hardening regression test', test_phone, 20, '2099-01-04');

    RAISE EXCEPTION 'All database hardening tests passed; discard test rows' USING ERRCODE = 'ZX001';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN
    RAISE NOTICE 'PASS: today/NULL insert dates, admin-only payment updates, duplicate protection, 3-per-24h limit and expiry';
  END;
END;
$$;
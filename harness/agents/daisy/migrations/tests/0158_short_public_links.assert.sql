-- Run after 0158 inside a transaction that is rolled back (live rehearsal):
-- BEGIN; <0158 body without BEGIN/COMMIT>; <this file>; ROLLBACK;
DO $$
DECLARE sup bigint; o bigint; ar bigint; t uuid; code text;
BEGIN
  -- Fixed vectors, shared with app/lib/public-link.test.ts.
  IF public.public_link_code('00000000-0000-4000-8000-000000000000') <> '0000000000'
    OR public.public_link_code('ffffffff-ffff-4fff-bfff-ffffffffffff') <> 'gaCAoPNZQF'
    OR public.public_link_code('3f2504e0-4f89-41d3-9a0c-0305e82c3301') <> 'AVE5HMaHPt'
    OR public.public_link_code('a1b2c3d4-e5f6-4789-8abc-def012345678') <> 'QtdXWdL3g4' THEN
    RAISE EXCEPTION 'code vectors';
  END IF;

  -- Existing public rows got their code; private rows have none.
  IF EXISTS (SELECT 1 FROM public.orders WHERE (public_token IS NULL) <> (public_code IS NULL)
             OR public_code <> public.public_link_code(public_token))
    OR EXISTS (SELECT 1 FROM public.availability_requests WHERE (public_token IS NULL) <> (public_code IS NULL)
             OR public_code <> public.public_link_code(public_token)) THEN
    RAISE EXCEPTION 'backfill';
  END IF;

  SELECT id INTO sup FROM public.suppliers WHERE is_active ORDER BY id LIMIT 1;
  INSERT INTO public.job_requests(id, name, status) OVERRIDING SYSTEM VALUE VALUES (99458, 'Test 0158', 'committed');

  -- An order: publish, rotate, revoke.
  INSERT INTO public.orders(job_request_id, supplier_id) VALUES (99458, sup) RETURNING id INTO o;
  IF (SELECT public_code FROM public.orders WHERE id = o) IS NOT NULL THEN RAISE EXCEPTION 'private order has code'; END IF;
  t := gen_random_uuid();
  UPDATE public.orders SET public_token = t WHERE id = o RETURNING public_code INTO code;
  IF code IS NULL OR code !~ '^[0-9A-Za-z]{10}$' OR code <> public.public_link_code(t) THEN RAISE EXCEPTION 'order code'; END IF;
  UPDATE public.orders SET public_token = gen_random_uuid() WHERE id = o;
  IF (SELECT public_code FROM public.orders WHERE id = o) = code THEN RAISE EXCEPTION 'order code not rotated'; END IF;
  UPDATE public.orders SET public_token = NULL WHERE id = o;
  IF (SELECT public_code FROM public.orders WHERE id = o) IS NOT NULL THEN RAISE EXCEPTION 'order code not revoked'; END IF;
  -- Closing clears the token (guard trigger), and so the code.
  UPDATE public.orders SET public_token = gen_random_uuid() WHERE id = o;
  UPDATE public.orders SET status = 'closed_lost' WHERE id = o;
  IF (SELECT public_code FROM public.orders WHERE id = o) IS NOT NULL THEN RAISE EXCEPTION 'closed order keeps code'; END IF;

  -- An AR: the same.
  INSERT INTO public.availability_requests(supplier_id, job_request_id, status) VALUES (sup, 99458, 'new') RETURNING id INTO ar;
  t := gen_random_uuid();
  UPDATE public.availability_requests SET public_token = t WHERE id = ar RETURNING public_code INTO code;
  IF code IS DISTINCT FROM public.public_link_code(t) THEN RAISE EXCEPTION 'AR code'; END IF;
  UPDATE public.availability_requests SET status = 'closed' WHERE id = ar;
  IF (SELECT public_code FROM public.availability_requests WHERE id = ar) IS NOT NULL THEN RAISE EXCEPTION 'closed AR keeps code'; END IF;

  -- The code cannot be written directly.
  BEGIN
    UPDATE public.orders SET public_code = 'AAAAAAAAAA' WHERE id = o;
    RAISE EXCEPTION 'code writable';
  EXCEPTION WHEN generated_always THEN NULL;
  END;
END $$;

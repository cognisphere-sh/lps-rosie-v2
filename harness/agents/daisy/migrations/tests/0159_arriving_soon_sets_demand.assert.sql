-- Run after 0159 inside a transaction that is rolled back (live rehearsal):
-- BEGIN; <0159 body without BEGIN/COMMIT>; <this file>; ROLLBACK;
DO $$
DECLARE sup bigint; ar_id bigint; cand bigint; got numeric;
BEGIN
  INSERT INTO public.job_requests(id, name, status) OVERRIDING SYSTEM VALUE VALUES (99590, 'Test 0159', 'availability');
  INSERT INTO public.job_request_items(id, job_request_id, name, size, demanded_quantity) OVERRIDING SYSTEM VALUE
    VALUES (99590, 99590, 'Shrub Live Oak', '45 G', 23);
  SELECT supplier_id INTO sup FROM public.candidates
    WHERE id = (SELECT default_candidate_id FROM public.job_request_items WHERE id = 99590);
  INSERT INTO public.availability_requests(supplier_id, job_request_id) VALUES (sup, 99590) RETURNING id INTO ar_id;
  INSERT INTO public.candidates(supplier_id, job_request_item_id, availability_request_id, name, size, description, is_original)
    VALUES (sup, 99590, ar_id, 'Shrub Live Oak', '45 G', '45 G Shrub Live Oak', false) RETURNING id INTO cand;

  -- Pending → Arriving Soon: the demand, like Available.
  UPDATE public.candidates SET status = 'arriving_soon' WHERE id = cand;
  SELECT available_quantity INTO got FROM public.candidates WHERE id = cand;
  IF got IS DISTINCT FROM 23::numeric THEN RAISE EXCEPTION 'arriving_soon qty %, want 23', got; END IF;

  -- Partial Qty 5 → Arriving Soon: back to the demand.
  UPDATE public.candidates SET status = 'partial_qty', available_quantity = 5 WHERE id = cand;
  UPDATE public.candidates SET status = 'arriving_soon' WHERE id = cand;
  SELECT available_quantity INTO got FROM public.candidates WHERE id = cand;
  IF got IS DISTINCT FROM 23::numeric THEN RAISE EXCEPTION 'partial → arriving_soon qty %, want 23', got; END IF;

  -- Unchanged: Available = demand, Unavailable = 0, Can Order and pending.
  UPDATE public.candidates SET status = 'unavailable' WHERE id = cand;
  IF (SELECT available_quantity FROM public.candidates WHERE id = cand) IS DISTINCT FROM 0::numeric THEN RAISE EXCEPTION 'unavailable not 0'; END IF;
  UPDATE public.candidates SET status = 'available' WHERE id = cand;
  IF (SELECT available_quantity FROM public.candidates WHERE id = cand) IS DISTINCT FROM 23::numeric THEN RAISE EXCEPTION 'available not demand'; END IF;
  UPDATE public.candidates SET status = 'can_order', available_quantity = 4 WHERE id = cand;
  IF (SELECT available_quantity FROM public.candidates WHERE id = cand) IS DISTINCT FROM 4::numeric THEN RAISE EXCEPTION 'can_order changed qty'; END IF;
  UPDATE public.candidates SET status = NULL WHERE id = cand;
  IF (SELECT available_quantity FROM public.candidates WHERE id = cand) IS NOT NULL THEN RAISE EXCEPTION 'pending kept qty'; END IF;

  -- Through the supplier's answer RPC, as the AR page saves it.
  PERFORM public.answer_availability_request(ar_id, sup, cand,
    '{"status":"arriving_soon","note_from_supplier":"due Dec 8"}'::jsonb, false);
  SELECT available_quantity INTO got FROM public.candidates WHERE id = cand;
  IF got IS DISTINCT FROM 23::numeric THEN RAISE EXCEPTION 'RPC arriving_soon qty %, want 23', got; END IF;
  RAISE NOTICE '0159 asserts passed';
END $$;

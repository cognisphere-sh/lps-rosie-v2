-- Run after 0157, inside a transaction that is rolled back (rehearsal), or
-- against the applied migration inside BEGIN … ROLLBACK.
BEGIN;
DO $$
DECLARE
  n bigint;
  job bigint;
  other_contact bigint;
  own_contact bigint;
  other_customer bigint;
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public'
             AND table_name = 'customers' AND column_name IN ('company', 'email', 'phone'))
    THEN RAISE EXCEPTION 'customers still has person columns'; END IF;

  -- One company per distinct non-blank company, plus one per company-less row.
  SELECT count(*) INTO n FROM (
    SELECT DISTINCT CASE WHEN nullif(btrim(company), '') IS NOT NULL
      THEN 'c:' || lower(regexp_replace(btrim(company), '\s+', ' ', 'g')) ELSE 'p:' || id END
    FROM public.customers_pre_0157) g;
  IF n <> (SELECT count(*) FROM public.customers WHERE id IN (SELECT id FROM public.customers_pre_0157))
    THEN RAISE EXCEPTION 'expected % companies from the snapshot', n; END IF;

  -- No job lost its customer; merged jobs point at a company with the same name.
  IF EXISTS (
    SELECT 1 FROM public.job_requests_customer_pre_0157 b
    JOIN public.job_requests j ON j.id = b.id
    JOIN public.customers_pre_0157 old ON old.id = b.customer_id
    LEFT JOIN public.customers c ON c.id = j.customer_id
    WHERE c.id IS NULL
       OR lower(c.name) <> lower(coalesce(nullif(btrim(old.company), ''), btrim(old.name)))
  ) THEN RAISE EXCEPTION 'a job lost or changed its customer company'; END IF;

  -- Every person kept their name, email, phone and notes as a contact at their company.
  IF EXISTS (
    SELECT 1 FROM public.customers_pre_0157 old
    WHERE ((nullif(btrim(old.company), '') IS NOT NULL AND lower(btrim(old.name)) <> lower(btrim(old.company)))
        OR (nullif(btrim(old.company), '') IS NULL AND (nullif(btrim(old.email), '') IS NOT NULL OR nullif(btrim(old.phone), '') IS NOT NULL)))
      AND NOT EXISTS (
        SELECT 1 FROM public.customer_contacts cc JOIN public.customers c ON c.id = cc.customer_id
        WHERE cc.name = btrim(old.name)
          AND lower(c.name) = lower(coalesce(nullif(btrim(old.company), ''), btrim(old.name)))
          AND cc.email IS NOT DISTINCT FROM nullif(btrim(old.email), '')
          AND cc.phone IS NOT DISTINCT FROM nullif(btrim(old.phone), '')
          AND cc.notes IS NOT DISTINCT FROM old.notes)
  ) THEN RAISE EXCEPTION 'a person was not carried into customer_contacts'; END IF;

  -- Each job that pointed at a person is linked to exactly that person.
  IF EXISTS (
    SELECT 1 FROM public.job_requests_customer_pre_0157 b
    JOIN public.customers_pre_0157 old ON old.id = b.customer_id
    WHERE nullif(btrim(old.company), '') IS NOT NULL AND lower(btrim(old.name)) <> lower(btrim(old.company))
      AND (SELECT count(*) FROM public.job_request_contacts l JOIN public.customer_contacts cc ON cc.id = l.contact_id
           WHERE l.job_request_id = b.id AND cc.name = btrim(old.name)) <> 1
  ) THEN RAISE EXCEPTION 'a job lost its contact'; END IF;

  -- No email or phone was dropped.
  IF (SELECT count(*) FROM public.customers_pre_0157 WHERE nullif(btrim(email), '') IS NOT NULL)
     <> (SELECT count(*) FROM public.customer_contacts WHERE email IS NOT NULL)
    THEN RAISE EXCEPTION 'email count changed'; END IF;
  IF (SELECT count(*) FROM public.customers_pre_0157 WHERE nullif(btrim(phone), '') IS NOT NULL)
     <> (SELECT count(*) FROM public.customer_contacts WHERE phone IS NOT NULL)
    THEN RAISE EXCEPTION 'phone count changed'; END IF;

  -- A contact needs a name, email or phone.
  SELECT id INTO other_customer FROM public.customers ORDER BY id LIMIT 1;
  BEGIN
    INSERT INTO public.customer_contacts (customer_id, name, email, phone) VALUES (other_customer, ' ', '', NULL);
    RAISE EXCEPTION 'accepted an empty contact';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  -- Links must stay within the job's company; moving the job drops them.
  INSERT INTO public.customers (name) VALUES ('0157 test company A') RETURNING id INTO other_customer;
  INSERT INTO public.customer_contacts (customer_id, name) VALUES (other_customer, 'A person') RETURNING id INTO own_contact;
  INSERT INTO public.job_requests (customer_id, status) VALUES (other_customer, (SELECT status FROM public.job_requests LIMIT 1))
    RETURNING id INTO job;
  INSERT INTO public.job_request_contacts (job_request_id, contact_id) VALUES (job, own_contact);
  INSERT INTO public.customers (name) VALUES ('0157 test company B') RETURNING id INTO other_customer;
  INSERT INTO public.customer_contacts (customer_id, name) VALUES (other_customer, 'B person') RETURNING id INTO other_contact;
  BEGIN
    INSERT INTO public.job_request_contacts (job_request_id, contact_id) VALUES (job, other_contact);
    RAISE EXCEPTION 'linked a contact from another company';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  UPDATE public.job_requests SET customer_id = other_customer WHERE id = job;
  IF EXISTS (SELECT 1 FROM public.job_request_contacts WHERE job_request_id = job)
    THEN RAISE EXCEPTION 'moving a job kept the old company''s contacts'; END IF;
  INSERT INTO public.job_request_contacts (job_request_id, contact_id) VALUES (job, other_contact);
END $$;
ROLLBACK;

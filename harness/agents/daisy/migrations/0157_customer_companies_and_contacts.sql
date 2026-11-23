-- 0157_customer_companies_and_contacts.sql
--
-- Bhoumik (2026-11-23): "Separate out [customers] into company and contacts.
-- One company can have multiple contacts with their email id, phone number,
-- name, designation and notes etc." Decisions taken with him the same day:
--
--   * `customers` keeps its ids and becomes the COMPANY: `name` is the company
--     name, or the person's own name when there is no company (a homeowner).
--     Type, address, company notes and the Rosie thread stay on it, so
--     `job_requests.customer_id` keeps meaning "the job's customer".
--   * New `customer_contacts`: the people (and main lines) at a company — name,
--     email, phone, designation, notes. `customers.company/email/phone` drop.
--   * New `job_request_contacts`: which of the company's contacts a job is for,
--     zero or many, no primary (JR-142: Land Water Light with BOTH Dior Goodwin
--     and Nina Logan).
--   * Rows sharing a company (case/space-insensitive) merge into one company.
--     The survivor is the row with the most jobs (then the lowest id); it keeps
--     its id. The company's Rosie thread is the busiest row's that has one; the
--     others stay in `threads` as history and are listed in customers_pre_0157.
--     Jobs are repointed to the survivor (audited by the job changelog trigger).
--
-- How each old row maps (no names are inferred from notes, emails or titles):
--   * company set, name ≠ company  → a person: contact {name, email, phone,
--     notes}; job links kept by linking the job to that contact.
--   * company set, name = company  → company only: notes stay on the company;
--     email/phone, if any, become a nameless contact designated 'Main line'
--     (the suppliers convention from 0016).
--   * company blank                → company named after the person; a contact
--     {name, email, phone, notes} only when there is an email or phone, since
--     otherwise it would repeat the company name and nothing else.
--
-- Rollback: everything needed is in customers_pre_0157 (every column of every
-- row) and job_requests_customer_pre_0157 (each job's customer_id). Recreate
-- company/email/phone, restore those rows by id, restore job customer_id,
-- drop job_request_contacts and customer_contacts.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
SELECT set_config('app.actor', 'migration 0157', true);

-- ------------------------------------------------------------ snapshots
CREATE TABLE public.customers_pre_0157 AS SELECT * FROM public.customers;
ALTER TABLE public.customers_pre_0157 ADD PRIMARY KEY (id);
ALTER TABLE public.customers_pre_0157 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.customers_pre_0157 FROM PUBLIC, anon, authenticated;
COMMENT ON TABLE public.customers_pre_0157 IS
  'Every customers row before 0157 split customers into companies and contacts. Drop once the change has settled.';

CREATE TABLE public.job_requests_customer_pre_0157 AS
  SELECT id, customer_id FROM public.job_requests WHERE customer_id IS NOT NULL;
ALTER TABLE public.job_requests_customer_pre_0157 ADD PRIMARY KEY (id);
ALTER TABLE public.job_requests_customer_pre_0157 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.job_requests_customer_pre_0157 FROM PUBLIC, anon, authenticated;
COMMENT ON TABLE public.job_requests_customer_pre_0157 IS
  'job_requests.customer_id before 0157 merged customers sharing a company. Drop once the change has settled.';

-- ------------------------------------------------------------ new tables
CREATE TABLE public.customer_contacts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES public.customers (id) ON DELETE CASCADE,
  name text,
  email text,
  phone text,
  designation text,
  notes text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customer_contacts_identity_check CHECK (
    num_nonnulls(nullif(btrim(name), ''), nullif(btrim(email), ''), nullif(btrim(phone), '')) > 0
  )
);
COMMENT ON TABLE public.customer_contacts IS
  'The people (or main lines) at a customer company. At least one of name, email, phone. Retire with is_active = false rather than deleting. Owned by the rosie agent.';
COMMENT ON COLUMN public.customer_contacts.designation IS
  'Role or title at the company, as given (e.g. Project Manager, Main line).';
COMMENT ON COLUMN public.customer_contacts.notes IS
  'Durable facts about this person, edited in place.';
CREATE INDEX customer_contacts_customer_idx ON public.customer_contacts (customer_id);

CREATE TABLE public.job_request_contacts (
  job_request_id bigint NOT NULL REFERENCES public.job_requests (id) ON DELETE CASCADE,
  contact_id bigint NOT NULL REFERENCES public.customer_contacts (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (job_request_id, contact_id)
);
COMMENT ON TABLE public.job_request_contacts IS
  'Which of the job''s customer''s contacts the job is for. Zero or many, no primary. A contact must belong to the job''s customer; changing the job''s customer drops links to the old company''s contacts.';
CREATE INDEX job_request_contacts_contact_idx ON public.job_request_contacts (contact_id);

CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.customer_contacts
  FOR EACH ROW EXECUTE FUNCTION moddatetime('updated_at');

-- A link's contact must be at the job's company.
CREATE FUNCTION public.job_request_contacts_same_customer()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.job_requests j
    JOIN public.customer_contacts c ON c.customer_id = j.customer_id
    WHERE j.id = NEW.job_request_id AND c.id = NEW.contact_id
  ) THEN
    RAISE EXCEPTION 'Contact % is not at the customer of job %', NEW.contact_id, NEW.job_request_id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER job_request_contacts_same_customer
  BEFORE INSERT OR UPDATE ON public.job_request_contacts
  FOR EACH ROW EXECUTE FUNCTION public.job_request_contacts_same_customer();

-- Moving a job to another company drops its links to the old company's people.
CREATE FUNCTION public.job_requests_drop_stale_contacts()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  DELETE FROM public.job_request_contacts l
  USING public.customer_contacts c
  WHERE l.job_request_id = NEW.id AND c.id = l.contact_id
    AND c.customer_id IS DISTINCT FROM NEW.customer_id;
  RETURN NULL;
END $$;
CREATE TRIGGER job_requests_drop_stale_contacts
  AFTER UPDATE OF customer_id ON public.job_requests
  FOR EACH ROW WHEN (OLD.customer_id IS DISTINCT FROM NEW.customer_id)
  EXECUTE FUNCTION public.job_requests_drop_stale_contacts();

ALTER TABLE public.customer_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_request_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated full access" ON public.customer_contacts
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated full access" ON public.job_request_contacts
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ------------------------------------------------------------ classify old rows
CREATE TEMP TABLE m0157 ON COMMIT DROP AS
WITH r AS (
  SELECT c.*,
         nullif(btrim(c.company), '') AS co,
         nullif(btrim(c.email), '') AS em,
         nullif(btrim(c.phone), '') AS ph,
         (SELECT count(*) FROM public.job_requests j WHERE j.customer_id = c.id) AS jobs
  FROM public.customers c
)
SELECT r.id, r.name, r.co, r.em, r.ph, r.notes, r.type, r.rosie_thread_id, r.jobs,
       CASE WHEN r.co IS NOT NULL THEN 'c:' || lower(regexp_replace(r.co, '\s+', ' ', 'g'))
            ELSE 'p:' || r.id END AS grp,
       CASE WHEN r.co IS NOT NULL THEN lower(btrim(r.name)) <> lower(r.co)
            ELSE r.em IS NOT NULL OR r.ph IS NOT NULL END AS is_person
FROM r;

ALTER TABLE m0157 ADD COLUMN survivor bigint;
UPDATE m0157 m SET survivor = s.id
FROM (SELECT DISTINCT ON (grp) grp, id FROM m0157 ORDER BY grp, jobs DESC, id) s
WHERE s.grp = m.grp;

-- ------------------------------------------------------------ contacts
ALTER TABLE public.customer_contacts ADD COLUMN source_customer_id bigint;

INSERT INTO public.customer_contacts (customer_id, name, email, phone, designation, notes, source_customer_id)
SELECT survivor, btrim(name), em, ph, NULL, notes, id
FROM m0157 WHERE is_person
ORDER BY survivor, jobs DESC, id;

INSERT INTO public.customer_contacts (customer_id, name, email, phone, designation, notes, source_customer_id)
SELECT survivor, NULL, em, ph, 'Main line', NULL, id
FROM m0157 WHERE NOT is_person AND (em IS NOT NULL OR ph IS NOT NULL)
ORDER BY survivor, id;

-- ------------------------------------------------------------ companies
UPDATE public.customers c SET
  name = coalesce(s.co, btrim(s.name)),
  type = coalesce(s.type, g.only_type),
  notes = g.company_notes,
  rosie_thread_id = g.thread
FROM m0157 s
JOIN (
  SELECT grp,
         CASE WHEN count(DISTINCT type) = 1 THEN min(type) END AS only_type,
         string_agg(notes, E'\n\n' ORDER BY id) FILTER (WHERE NOT is_person) AS company_notes,
         (array_agg(rosie_thread_id ORDER BY jobs DESC, id) FILTER (WHERE rosie_thread_id IS NOT NULL))[1] AS thread
  FROM m0157 GROUP BY grp
) g ON g.grp = s.grp
WHERE c.id = s.id AND s.id = s.survivor;

-- Repoint jobs from merged rows, then link each job to the person it came from.
UPDATE public.job_requests j SET customer_id = m.survivor
FROM m0157 m WHERE j.customer_id = m.id AND m.id <> m.survivor;

INSERT INTO public.job_request_contacts (job_request_id, contact_id)
SELECT b.id, cc.id
FROM public.job_requests_customer_pre_0157 b
JOIN public.customer_contacts cc ON cc.source_customer_id = b.customer_id
JOIN m0157 m ON m.id = b.customer_id AND m.is_person;

DELETE FROM public.customers c USING m0157 m WHERE c.id = m.id AND m.id <> m.survivor;

ALTER TABLE public.customer_contacts DROP COLUMN source_customer_id;

-- ------------------------------------------------------------ drop person columns
ALTER TABLE public.customers DROP COLUMN company, DROP COLUMN email, DROP COLUMN phone;

COMMENT ON TABLE public.customers IS
  'One row per customer company (a homeowner is a company named after themselves). Its people are customer_contacts; a job''s people are job_request_contacts. Owned by the rosie agent.';
COMMENT ON COLUMN public.customers.name IS
  'The company name, or the person''s own name when there is no company.';
COMMENT ON COLUMN public.customers.notes IS
  'Durable facts about the company, edited in place. Facts about one person go on their customer_contacts row.';

-- ------------------------------------------------------------ realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.customer_contacts, public.job_request_contacts;

NOTIFY pgrst, 'reload schema';
COMMIT;

-- 0160 — Terms acceptance and text-message consent on app accounts (2026-12-03)
--
-- (Bhoumik 2026-12-03) Add an accept-Terms-and-Privacy checkbox to the
-- password page, then a website opt-in for the Twilio 10DLC A2P campaign.
-- `/change-password` records, on the same write that clears
-- must_change_password: when the Terms of Service and Privacy Policy were
-- accepted, the mobile number to text, and two separate opt-ins —
-- transactional texts (jobs, orders, account codes) and marketing. The latest
-- choice replaces any earlier one; NULL means not given. Additive, no backfill.
BEGIN;
SET LOCAL lock_timeout = '250ms';
SET LOCAL statement_timeout = '5s';
SET LOCAL app.actor = 'migration 0160';

ALTER TABLE public.app_users
  ADD COLUMN terms_accepted_at timestamptz,
  ADD COLUMN sms_phone text,
  ADD COLUMN sms_consent_at timestamptz,
  ADD COLUMN sms_marketing_consent_at timestamptz,
  -- E.164 US number, as app/lib/sms-consent.ts normalizes it.
  ADD CONSTRAINT app_users_sms_phone_format CHECK (sms_phone ~ '^\+1[2-9][0-9]{2}[2-9][0-9]{6}$'),
  -- An opt-in names the number it is for.
  ADD CONSTRAINT app_users_sms_consent_phone CHECK (
    (sms_consent_at IS NULL AND sms_marketing_consent_at IS NULL) OR sms_phone IS NOT NULL);

COMMENT ON COLUMN public.app_users.terms_accepted_at IS 'When the Terms of Service and Privacy Policy were last accepted on /change-password (0160).';
COMMENT ON COLUMN public.app_users.sms_phone IS 'Mobile number (E.164, US) the account opted in to texts at (0160).';
COMMENT ON COLUMN public.app_users.sms_consent_at IS 'When transactional text consent (jobs, orders, account codes) was given; NULL = none (0160).';
COMMENT ON COLUMN public.app_users.sms_marketing_consent_at IS 'When marketing text consent was given, separately; NULL = none (0160).';

COMMIT;

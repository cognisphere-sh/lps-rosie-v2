-- Run after 0160 inside a transaction that is rolled back (live rehearsal):
-- BEGIN; <0160 body without BEGIN/COMMIT>; <this file>; ROLLBACK;
DO $$
DECLARE u uuid;
BEGIN
  -- Existing accounts carry no consent.
  IF EXISTS (SELECT 1 FROM public.app_users WHERE terms_accepted_at IS NOT NULL OR sms_phone IS NOT NULL
             OR sms_consent_at IS NOT NULL OR sms_marketing_consent_at IS NOT NULL) THEN
    RAISE EXCEPTION 'no backfill';
  END IF;

  SELECT id INTO u FROM public.app_users ORDER BY created_at LIMIT 1;

  -- The write /change-password makes.
  UPDATE public.app_users SET terms_accepted_at = now(), sms_phone = '+15124153811',
    sms_consent_at = now(), sms_marketing_consent_at = NULL WHERE id = u;
  -- Terms alone, no number.
  UPDATE public.app_users SET sms_phone = NULL, sms_consent_at = NULL WHERE id = u;

  -- An opt-in without a number is refused.
  BEGIN
    UPDATE public.app_users SET sms_marketing_consent_at = now() WHERE id = u;
    RAISE EXCEPTION 'consent without phone accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  -- So is a number that is not E.164 US.
  BEGIN
    UPDATE public.app_users SET sms_phone = '512-415-3811' WHERE id = u;
    RAISE EXCEPTION 'unnormalized phone accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

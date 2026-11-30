-- 0159 — Arriving Soon sets the available quantity to the demand (2026-11-24)
--
-- (Bhoumik 2026-11-24) "when arriving soon status is selected, make available
-- qty = demand qty [same as selecting available]." candidate_status_quantity
-- (0132, demand read from the line since 0139) now treats a change to
-- arriving_soon as it treats available: the quantity becomes the line's
-- demand, for every writer. Only a status change fires it, so existing
-- Arriving Soon rows keep their quantity.
BEGIN;
SET LOCAL lock_timeout = '250ms';
SET LOCAL statement_timeout = '5s';
SET LOCAL app.actor = 'migration 0159';

CREATE OR REPLACE FUNCTION public.candidate_status_quantity() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public' AS $function$
DECLARE demand numeric;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
  demand := (SELECT demanded_quantity FROM public.job_request_items WHERE id = NEW.job_request_item_id);
  IF NEW.status IN ('available', 'arriving_soon') THEN
    NEW.available_quantity := coalesce(demand, NEW.available_quantity);
  ELSIF NEW.status = 'unavailable' THEN
    NEW.available_quantity := 0;
  ELSIF NEW.status = 'diff_size_sub' AND NEW.available_quantity IS NULL THEN
    NEW.available_quantity := demand;
  ELSIF NEW.status IS NULL AND TG_OP = 'UPDATE' THEN
    NEW.available_quantity := NULL;
  END IF;
  RETURN NEW;
END $function$;

COMMIT;

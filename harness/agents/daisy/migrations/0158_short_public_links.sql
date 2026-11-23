-- Short public links (2026-11-23): an AR's or order's public URL is
-- `https://<app>/<public_code>` instead of `/public/<kind>/<public_token>`.
-- The code is derived from the token (its 59 random leading bits in base62,
-- always 10 characters), so it appears, rotates and is revoked with the token
-- and needs no writer of its own. `app/lib/public-link.ts` computes the same
-- code; keep the two in step. The long token URLs keep working.
BEGIN;

CREATE FUNCTION public.public_link_code(token uuid) RETURNS text
LANGUAGE plpgsql IMMUTABLE STRICT PARALLEL SAFE SET search_path = '' AS $$
DECLARE
  hex constant text := replace(token::text, '-', '');
  -- Hex digits 1-12 and 14-16: digit 13 is the UUID version, not random.
  n bigint := ('x' || substr(hex, 1, 12) || substr(hex, 14, 3))::bit(60)::bigint >> 1;
  code text := '';
BEGIN
  FOR i IN 1..10 LOOP
    code := substr('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', (n % 62)::int + 1, 1) || code;
    n := n / 62;
  END LOOP;
  RETURN code;
END $$;
COMMENT ON FUNCTION public.public_link_code(uuid) IS
  'Short public-link code for a public_token: 10 base62 characters. Mirrored by app/lib/public-link.ts.';

ALTER TABLE public.availability_requests
  ADD COLUMN public_code text UNIQUE GENERATED ALWAYS AS (public.public_link_code(public_token)) STORED;
COMMENT ON COLUMN public.availability_requests.public_code IS
  'Short public link: https://<app>/<public_code>. Follows public_token; null while private.';

ALTER TABLE public.orders
  ADD COLUMN public_code text UNIQUE GENERATED ALWAYS AS (public.public_link_code(public_token)) STORED;
COMMENT ON COLUMN public.orders.public_code IS
  'Short public link: https://<app>/<public_code>. Follows public_token; null while private.';

NOTIFY pgrst, 'reload schema';
COMMIT;

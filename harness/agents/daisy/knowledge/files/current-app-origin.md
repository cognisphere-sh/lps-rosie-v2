# Current app origin

2026-12-03 07:02:29 CST — Nova confirmed current deployment origin: https://plantsupply.app . Historical https://lps.cognisphere.sh is not a verified alias; its supplier link returned a reported 404 today. Source: Nova main investigation of Chris Telegram1091/1092; Daisy outbound web259 had reused the historical host.

Current checked route contract: app/app/(workspace)/suppliers/[id]/page.tsx reads numeric id from useParams, so supplier93 path is /suppliers/93. Source inspection only; no authenticated runtime verification performed by Daisy. No global URL rewrite or changes to historical evidence.

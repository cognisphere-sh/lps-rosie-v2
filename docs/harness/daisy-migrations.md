# Daisy migration history

Historical engineering reference; ordinary supplier tasks do not need this file.
The current database contract is [the shared schema](../supabase-schema.md).

## Migrations (`migrations/`)

- `0159_arriving_soon_sets_demand.sql` — applied 2026-11-24. `candidate_status_quantity`
  treats a change to `arriving_soon` as it treats `available`: the quantity
  becomes the line's demand, for every writer. No backfill. Rollback: restore
  the 0132/0139 body. Assertions: `tests/0159_arriving_soon_sets_demand.assert.sql`.

- `0157_customer_companies_and_contacts.sql` — applied 2026-11-23. `customers` becomes the
  company; new `customer_contacts` (the people: name, designation, email,
  phone, notes) and `job_request_contacts` (a job's contacts, zero or many).
  Rows sharing a company merge into the one with the most jobs; jobs are
  repointed and keep their person as a linked contact; `company`, `email`,
  `phone` drop. Rollback from `customers_pre_0157` and
  `job_requests_customer_pre_0157`. Assertions:
  `tests/0157_customer_companies_and_contacts.assert.sql`.

- `0156_close_ar_on_order.sql` — applied 2026-11-05. `create_order` closes the supplier's AR for
  the same job and clears its public token atomically, including when adding
  lines to an existing order. No backfill or permission changes. Rollback:
  restore `create_order` from 0154. Regression assertions cover AR lifecycle
  states, scope, failed-order rollback, supplier writes and orders without ARs.

- `0152_line_status_as_given_select_unhides.sql` — applied 2026-10-21. `update_job_line` stores Diff Sz/Sub on an original with no substitute instead of refusing it; `select_candidate` unhides the candidate it selects. Functions only, no data. Rollback: 0145's `update_job_line` and 0130's `select_candidate` (live md5s in the file header).
- `0151_order_details_json.sql` — 2026-10-21. Makes `orders.additional_details` jsonb, an ordered `{"field", "value"}` list (CHECK `is_order_details`); converts the markdown (backup `orders_pre_0151`); `create_order` and `update_partner_order` take the list.
- `0150_order_change_log.sql` — 2026-10-21. Adds `orders.change_log` (bullets of material changes), moves existing "**Change log**" sections out of `additional_details` (backup `orders_pre_0150`), and lets `update_partner_order` write it.
- `0149_order_additional_details.sql` — 2026-10-21. Orders read pickup/delivery and the date from their job: drops `orders.fulfillment_date`/`fulfillment_method` and the order/row `note_for_customer` (backed up in `orders_pre_0149`, `order_items_pre_0149`), renames `orders.note_for_supplier` → `additional_details` (markdown for the supplier), and replaces `create_order`, `update_partner_order` and `confirm_order` (old ones in `functions_pre_0149`).
- `0130_job_lines_from_selected_candidate.sql` — 2026-10-14. Job lines read price, status, available quantity and customer note from their selected candidate through the `job_lines` view; every line gets a database-created APS default candidate; `update_job_line`, `reopen_availability_request`; `diff_size_qty_sub` → `diff_size_sub`; no automatic AR → New. The deprecated line columns are dropped by 0131 once the app and Rosie are verified.
- `0127_ar_publish_and_retention.sql` — 2026-10-02. Removes the AR header deletion flag; database guards prohibit DELETE/TRUNCATE. Former inactive ARs become private Draft history. Draft publication and withdrawal preserve candidate answers; LPS content changes reset published requests to New. Whole-job deletion retains closed AR history. Rollback-only regression assertions cover supplier/public exclusion, publish/republish, edits, answers, submissions and job deletion.

**Operator-run** DDL against Supabase project `xyeyiqchadfszewztnrf` (lps-rosie),
because daisy's own `query` script blocks DDL. `NOTE.md` records what was applied
and when; the summaries below are one line each.

- `0001_availability_versioning.sql` — 2026-07-01. Reworks `public.rate_charts`:
  renames `common_name`→`common_names`, adds `category` (backfilled) and
  `is_active` (+ `rate_charts_supplier_active_idx` for versioned ingestion),
  drops `section_id` and the `rate_chart_sections` table. No data lost, RLS
  unchanged.
- `0002_supplier_communication_notes.sql` — 2026-07-27. Adds
  `suppliers.communication_notes` and the column comments separating it from
  `suppliers.notes`.
- `0003_search_prefix_match.sql` — 2026-07-28. Adds trailing-word prefix matching
  to `search_inventory` / `search_suppliers`.
- `0004_active_plant_aliases.sql` — 2026-07-31. Adds `plant_other_names.is_active`
  so only active aliases power search and display.
- `0005_inventory_name_consolidation.sql` — 2026-07-31. Moves the whole plant
  identity into `inventory.name` as `Name [scientific name, variant]` and
  **drops** `inventory.category` and `inventory.variety`; rebuilds both search
  indexes, both views, and `search_inventory` (which loses `category_filter`).
- `0006_cultivar_alias_cleanup.sql` — 2026-07-31. Deactivates cultivar and
  trade-name alias pairs, which made sibling cultivars match each other.
- `0007_retire_carryforward_aliases.sql` — 2026-07-31. Retires 0005's alias
  carry-forward, which had become the largest source of search false positives.
- `0008_alias_quality_audit.sql` — 2026-07-31. Audits and prunes the alias
  directory (generic labels, junk, wrong taxa, cultivar residue); 19,106 → 13,452
  active pairs. Records the rules that were **rejected** for destroying genuine
  names — read it before writing another cleanup.
- `0011_nullable_inventory_prices.sql` — applied 2026-08-04. Makes
  `inventory.unit_price` nullable so missing supplier prices remain `NULL`
  instead of being represented as zero; it deliberately leaves legacy zero rows
  untouched pending source-level review.
- `0012_search_inventory_nulls_last.sql` — nullable-price follow-up. Replaces
  `search_inventory` without changing its signature/search behavior so optional
  server-side sorts keep missing values last in both directions.
- `0013_legacy_zero_prices_to_null.sql` — approved 2026-08-04. One-time cleanup
  converting all historical `unit_price = 0` placeholders to `NULL`; future
  numeric zero remains reserved for a supplier-explicit printed zero.
- `0021_retire_abelia_cultivar_aliases.sql` — approved/applied 2026-08-11.
  Retires 15 audited sibling-cultivar/bare-hub Abelia edges while preserving
  legitimate Glossy Abelia species/common mappings; no inventory changed.
- `0022_inventory_size_structure_cleanup.sql` — approved/applied 2026-08-11.
  Guarded 2,309-row cleanup moving explicit dimensions out of `inventory.size`
  into the existing human-readable height/width/caliper fields without touching
  containers, conflicts, provenance, timestamps or inventory identity.
- `0023_numeric_inventory_dimensions.sql` — approved/applied 2026-08-11 by
  Nova. Adds standardized numeric feet/inch companions, view/RPC contracts,
  pre-pagination range bounds and partial supplier/dimension indexes; Daisy's
  ingestion skill requires future ingests to write the preserved source string
  and reviewed numeric companion together.
- `0024_inventory_dimension_std_backfill.sql` — approved/applied 2026-08-11.
  Guarded direct-field-only backfill: 94,297 rows gained at least one numeric
  standard (height feet; width/caliper inches) without changing any human
  string or other inventory field; exact values live in the checksummed
  compressed artifact under `migrations/artifacts/`.
- `0025_retire_crape_myrtle_cultivar_aliases.sql` — approved/applied 2026-08-12.
  Retires 66 audited Crape Myrtle sibling-cultivar/form edges while preserving
  the safe `Lagerstroemia indica` / `Crepe Myrtle` common-name edge.
- `0026_exact_plant_identity_search.sql` — approved/applied 2026-08-12.
  Removes reverse-hub sibling traversal from RPC/view aliases and enforces a
  bounded distinguishing token for multi-word cultivar intent without changing
  the RPC signature; the app displays direct aliases as **Also known as**.
- `0027_cultivar_prefix_intent.sql` — approved/applied 2026-08-12.
  Uses an explicit word-prefix predicate alongside bounded fuzzy intent, and
  pairs with removal of the app's unsafe zero-result split-word fallback.
- `0033_supplier_locations.sql` — approved/applied 2026-08-14. Adds
  `supplier_groups` + `suppliers.group_id` so a multi-location company's
  locations are enumerable instead of guessed from names; each location stays
  its own `suppliers` row. 16 groups seeded over 57 rows, no row merged.
- `0034_contact_supplier_links.sql` — approved/applied 2026-08-14. Moves the
  contact ↔ supplier relationship (and `is_primary`) onto a `supplier_contacts`
  link table so one contact can be the PoC for several nurseries. 1,843 links
  backfilled one-to-one; nothing merged.
- `0036_merge_duplicate_contacts.sql` — approved/applied 2026-08-14. Merges the
  duplicates 0034 left behind: 33 contact rows into 13, every link kept, matched
  on email **and** phone with no conflicting field. Shared inboxes with
  per-location phones were deliberately not merged.
- `0037_fix_newton_spring_and_ycnursery_contacts.sql` — approved/applied
  2026-08-14. Newton Nurseries Spring gets its own `Main line` contact instead
  of reading `info@rileyfuzzelfarm.com`, the inbox of the company Newton
  acquired in 2023 and since closed; the phone was already correct. Also strips
  a leading colon from one stored phone number.
- `0038_retire_riley_fuzzel_farm.sql` — approved/applied 2026-08-14. Retires
  supplier 963, which is Newton Nurseries Spring (1320) under its
  pre-acquisition name; no inventory, sources or queries were attached. 1320
  takes the site's current address.

- `0039_inventory_internal_notes.sql` — approved/applied 2026-08-14. Adds
  `inventory.internal_notes` and splits the two kinds of note that had shared
  `inventory.notes`: `notes` is what the **supplier** said about an offering
  (dated status, lead time, their row description), `internal_notes` is what
  **we** concluded (split sizes, tentative quantities, parse caveats, QA
  exceptions). Column comments lock the split; `inventory_enriched` gains the
  column, `search_inventory` deliberately does not. Additive, no backfill —
  pre-0039 `notes` content was not reclassified.
- `0040_typed_plant_identity.sql` — approved/applied 2026-08-14. Splits the
  plant identity into `common_name` / `botanical_name` /
  `cultivar_variety_trade_name`, each holding only what the source printed, and
  makes `inventory.name` trigger-composed from them (bracketed then; dash-delimited since 0043) —
  the format the SOP already required, so no existing row and no search index
  moved. Replaces `plant_other_names` with **typed** `plant_aliases`: a `plant`
  edge is matched against a row's common/botanical name, a `cultivar` edge
  against its cultivar column alone, which structurally closes the failure mode
  0006/0007/0021/0025/0028/0029 each cleaned up after. Pairs now carry
  `source_id` + `source_line`, and the dedupe trigger rejects mirrored
  orientations. `search_inventory` recreated with the three parts and
  `internal_notes` in its return type. No backfill, by instruction — the
  catalogue is being dropped and re-ingested.
- `0041_multi_name_cultivar_keys.sql` — approved/applied 2026-08-14, correcting
  0040 the same day. `cultivar_variety_trade_name` captures **everything the
  printed name carries that the common and botanical name don't**, not just the
  cultivar, so its key becomes the array `cultivar_keys` — one per
  comma-separated name — and alias matching moves from `=` to overlap. Without
  it a row naming two selections keyed as one string and silently matched
  neither.
- `0042_alias_query_term_expansion.sql` — approved/applied 2026-08-14. An alias
  edge is now reached by **any contiguous run of query words**, not only by the
  whole query. pgroonga's `&@~` is AND across tokens, so `Live Oak Boardwalk`
  could never reach the `Live Oak` ↔ `Quercus virginiana` edge; the cases that
  appeared to work were the pg_trgm fallback firing on string similarity.
  Additive — every prior condition is still OR'd in — and admission is still
  exact key equality behind the unchanged identity-intent gate.
- `0043_dash_delimited_plant_name.sql` — approved/applied 2026-08-14. The
  derived `inventory.name` joins its three parts with ` - ` instead of wrapping
  the tail in brackets. One separator between every part: the comma stopped
  being available when 0041 made the cultivar column comma-separated. Function
  only, no row rewritten; bracket and dash forms share an identity key and a
  token array, so no search result moves.
- `0044_search_inventory_cultivar_keys_out.sql` — approved/applied 2026-08-14.
  Adds `cultivar_keys` to the RPC's projection so the app can filter the
  cultivar in SQL over the result. Part of moving every column filter off the
  browser: filtering the page the server already truncated made 32 of 105
  matching `15G` rows unreachable on a `Crape Myrtle` search.
- `0045_alias_query_expansion_no_params.sql` — approved/applied 2026-08-14.
  Strips every filter and sort parameter from `search_inventory` (now just
  `search`, `fuzzy_ratio`) and switches aliases from key matching to **query
  expansion**: `live oak boardwalk` becomes
  `((live oak) OR (quercus virginiana)) boardwalk`. Alias-reached rows now score
  instead of ranking at a structural 0. **Trade-off:** `alias_type` no longer
  constrains matching, so a bad species↔cultivar pair again fans a cultivar
  search out across the species — the SOP quality bar is the only defence.
- `0046_bm25_search.sql` — approved/applied 2026-08-14. Rewrites search:
  matches names/size/notes, typo tolerant, **partial at both ends** (`ycamor`
  finds `sycamore`), alias-expanded, and ranked by **IDF-weighted term
  coverage** instead of gated. Two pgroonga indexes over one expression — bigram
  for substring, word for fuzzy — because fuzzy is meaningless on a bigram
  lexicon (`mvskogee`: 0 rows vs 188). Drops the identity-intent gate, the
  pg_trgm fallback and two superseded indexes. **Result sets are much larger by
  design** (OR retrieval, ranked tail).
- `0047_size_as_ranking_group.sql` — approved/applied 2026-08-14. A size typed
  into a query becomes one phrase group, so `15g Live Oak` **ranks** 15 G first
  instead of filtering — and instead of contributing the two least selective
  tokens in the corpus (`g` is in 63% of rows; the query used to return 42,099
  rows with no size signal). Retires the app's client-side size chip.
- `0050_drop_other_names_and_alias_type.sql` — approved/applied 2026-08-15.
  Drops `inventory_enriched`, the `plant_alias_names()` function behind its
  `other_names` column, that column from `search_inventory`'s projection (now 30
  columns), and `plant_aliases.alias_type`. **Retrieval is unchanged** — since
  0045 the query expander never read the type — and this was verified after
  apply rather than assumed: a botanical-name search still reaches 85 rows whose
  own name does not contain the term. Uniqueness becomes
  `(name_key, other_name_key)`; `dedupe_plant_aliases()` loses its type leg.
- `0049_supplier_head_branch.sql` — approved/applied 2026-08-15. Replaces the
  `supplier_groups` table with `suppliers.head_branch_id`: every supplier points
  at its company's head branch, and a head branch — like every single-site
  supplier — points at itself, so the column is never null and never chains. The
  16 heads were picked from the contacts on file and confirmed against each
  company's published head-office address; the table is dropped.
- `0051_plant_photo_catalogue.sql` — approved/applied 2026-08-16. The searchable
  photo catalogue: `public.plant_photos`, the **private** `plant-photos` bucket,
  and `search_plant_photos` — `search_inventory`'s ranking over a photo's name,
  size, caption, tags and notes, so the alias graph reaches photos too. Purely
  additive; nothing existing was touched. Deliberately an MVP of the plan in
  `knowledge/files/plans/searchable-photo-catalogue-plan.md`: one table rather
  than the plan's seven, and **no review/approval gate**.
- `0052_plant_photos_name_key.sql` — approved/applied 2026-08-16. Adds
  `plant_photos.name_key`, generated with the expression `inventory.name_key`
  uses, so the two tables join on identity; `search_plant_photos` is recreated
  to project it (33 columns). A **whole-identity** key — `= normalize_plant_key`
  of the *composed* name — not a plant-name one. `height_std` / `width_std` /
  `caliper_std` remain the one deliberate difference from `inventory`.
- `0053_plant_photos_bucket_normalised.sql` — approved/applied 2026-08-16.
  Bucket config only: `plant-photos` narrows to **`image/webp`, 8 MB**. Follows
  the decision that the catalogue is a **reference library, not an archive** —
  photos are normalised before upload (`prepare-photo`), so the narrow type list
  is what enforces the pipeline rather than the skill merely describing it. Gates
  uploads only; the 44 existing JPEGs are untouched and deliberately not
  backfilled.
- `0054_plant_photo_reclaimable.sql` — approved/applied 2026-08-16. Adds
  `plant_photo_reclaimable(older_than_days)`, listing bucket objects no **active**
  catalogue row points at — retired photos' tombstoned objects and true orphans
  from a failed insert. `SECURITY DEFINER` (PostgREST cannot see
  `storage.objects`) granted to `service_role` only, so the safety rule — an
  active photo's object is never a candidate — lives in the database rather than
  in a script's arguments.

- `0081_quoted_literal_substring_plant_search.sql` — approved and applied
  2026-08-29. Replaces `search_inventory`'s quoted exact-identity branch with
  escaped case-insensitive literal-substring matching over the composed and
  split identity fields only; size and notes cannot qualify. It bypasses aliases,
  normalization, token partials and fuzzy matching; unquoted discovery and the
  RPC signature/projection are unchanged.
- `0118_search_inventory_precision.sql` — approved and applied 2026-09-29
  after a search audit. Unquoted `search_inventory`: a span with a number is
  never alias-expanded (it swallowed the size in `salvia greggii 1 g`, leaving
  a stray `g` that matched 69% of rows); retrieval and scoring share one hit
  list with graded per-word credit (whole word, typo, word start, notes at
  0.4); aliases and sizes count only as whole phrases; rows below half the best
  score are dropped. Quoted mode gains a trigram-indexed prefilter
  (`inventory_identity_trgm_idx`, partial on `is_active`), same results.
  Signature, projection and grants unchanged. Rollback: re-run 0081's function
  (live body matched it byte for byte before apply) and drop the index.
- `0142_alias_typo_partial_match.sql` — applied 2026-10-15.
  Moves the unquoted query parse into `search_query_groups(search)` (used by
  `search_inventory` and Rosie's `aps-price`) and makes alias lookup forgive
  typos (`japanse maple`, `whale tounge`), an unfinished last word (`acer
  palm`) and part of a name (`palmatum`); adds `plant_word_distance`. Scoring,
  signature, projection, grants and quoted mode unchanged. Rollback: re-run
  0118's `search_inventory` (live body matched it byte for byte before 0142)
  and drop the two new functions.
- `0143_zero_price_is_a_price.sql` — applied 2026-10-15. A candidate's
  `unit_price` NULL means not priced and 0 is a $0 price (it meant "not
  found"). `create_job_line_default` creates the default unpriced, `job_lines`
  reads price and total as stored (no `NULLIF(…, 0)`), `create_order` refuses
  only NULL and `order_items_unit_price_check` allows 0. The 117 candidates
  priced 0 became NULL (`candidates_zero_price_pre_0143`). Rollback: re-run
  0140's `create_order`, 0138's view and 0136's `create_job_line_default`,
  restore `> 0` and set the backed-up ids back to 0.
- `0144_line_edits_leave_candidates.sql` — applied 2026-10-16. Editing a job
  line's name or size no longer copies onto its unasked default candidate:
  the candidate keeps its price and mapping, so it would have named one size
  while priced for another. `sync_job_line_default` keeps only 0136's demand
  rules; `update_job_line` is unchanged. Function only, no data. Rollback:
  re-run 0136's `sync_job_line_default` (live body matched it byte for byte
  before apply).
- `0145_update_job_line_drops_size_name.sql` — applied 2026-10-16.
  `update_job_line` refuses `size` and `name` (0133 had added them; the app
  stopped sending them on 2026-10-15). Its four line values work as before.
  Function only, no data. Rollback: `tests/0145_rollback_update_job_line.sql`,
  the previous live body (0134's with 0139's in-place demand edit), verified
  to reproduce the live md5 before apply.
- `0146_order_per_job_supplier.sql` — applied 2026-10-16 with the matching app
  and harness deploy. Each order belongs to one job (`orders.job_request_id`)
  and one supplier, one open order per job and supplier; each row is one
  selected candidate (`order_items.candidate_id` unique); `note_from_supplier`
  on orders and rows; `create_order(job, supplier, line ids, …)` replaces both
  order RPCs; the allocation table is dropped. Rollback: the allocation
  backup `order_item_job_request_items_pre_0146` and the previous function
  definitions in `functions_pre_0146`.
- `0147_job_chat_tags.sql` — applied 2026-10-19. `thread_messages.sender_kind`, `origin_thread_id` and
  `job_request_id` (FK, `ON DELETE SET NULL`) with a check and a partial
  index, backfilled from `role`/`portal` and each row's thread. Additive;
  rollback is dropping the three columns.
- `0148_reserved_job_chat_tags.sql` — written 2026-10-20, **not yet applied**.
  AFTER INSERT trigger on `job_requests` tags the untagged `jr-<id>` messages
  sent while the id was only reserved. Rollback: drop the trigger and
  `tag_reserved_job_messages()`.

- `0064_supplier_daisy_thread_id.sql` — applied 2026-08-23. Adds
  `suppliers.daisy_thread_id` — the company's one dedicated daisy thread
  (`supplier-<slug of head-branch name>`, one per head branch, every location
  row carries the head's value). 1,395 rows backfilled, 1,335 threads.
- `0065_inventory_notes_boilerplate_cleanup.sql` — applied 2026-08-23,
  data-only. Strips provenance boilerplate ("available as of" dates,
  source-file names, verbatim row restatements) from active `inventory.notes`
  per Chris's lean-notes rule; 18,162 of 48,771 noted rows cleared, text
  halved. Backup: `inventory_notes_backup_20260823`.
- `0066_drop_supplier_messages.sql` — applied 2026-08-23. Drops the
  `supplier_messages` chat transcript (its UI left the supplier page and
  portal the same day); 213 rows snapshotted to
  `supplier_messages_backup_20260823`, `communication_notes` stays as the
  frozen pre-0063 archive.
- `0067_supplier_type_tags.sql` — applied 2026-08-23. Chris's supplier Type
  vocabulary: `category` CHECK narrowed to `Grower` | `Wholesale Supplier` |
  `Retail` | `Broker/Platform` (NULL = insufficient evidence), 697 of 1,395
  rows reclassified in a reviewed per-company pass (rationale:
  `migrations/artifacts/0067_supplier_type_review.csv`). Backup:
  `supplier_category_backup_20260823`.
- `0068_rosie_thread_ids.sql` — applied 2026-08-23 (rosie's restructure).
  Adds `suppliers.rosie_thread_id` (backfilled with the same
  `supplier-<slug>` values as `daisy_thread_id` — per-agent namespaces) and
  `customers.rosie_thread_id` (minted by rosie on first contact; table empty
  on apply). Daisy's onboarding sets both supplier columns.

`migrations/NOTE.md` carries the full record, including 0028–0032 and 0035.

- `0111_directional_notes.sql` — rename job, AR and order note columns to the
  singular `note_from_customer`, `note_from_supplier`, `note_internal`,
  `note_for_customer` and `note_for_supplier` contract. Preserve mixed legacy
  order-line notes by source, update note-dependent RPCs, and add the missing
  order customer/supplier directions. Disposable PostgreSQL fixtures verify
  data/audit preservation, note ownership, public submissions and order snapshots.

- `0112_drop_order_item_availability_anchor.sql` — applied 2026-09-23 13:44 UTC.
  Drops the direct order-item AR pointer; existing job-item allocations resolve
  related supplier requests and remaining quantities. Preserves all order
  snapshots and junctions, updates creation and whole-job deletion, and serializes
  same-supplier order creation. Rehearsal and apply verify unchanged retained
  data across 12 tables and unchanged unrelated functions/privileges.

- `0114_public_orders.sql` — applied 2026-09-23 14:40:01 UTC after a rolled-back rehearsal. Adds nullable unique order public
  tokens, cleared by order closure/deactivation. Anonymous access remains in the
  app's read-only token route; database grants are unchanged.

- `0115_merged_audience_notes.sql` — applied 2026-09-24 15:19:09 UTC after
  a rolled-back live rehearsal (3 second total transaction limit). Combines customer origin/destination notes
  and supplier origin/destination notes on jobs, ARs, orders and their items.
  Preserves distinct text, timestamps, audit history and lifecycle state; removes
  redundant columns and updates note-dependent RPCs. Shared note-only LPS edits
  do not impersonate a supplier answer. Disposable SQL tests cover both order
  creation paths, submitted header notes and supplier lifecycle updates.

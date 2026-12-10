# Memory

Cross-thread memory. One section per memory, separated by
`-----$-----$-----$-----`. Grep for what you need instead of reading the whole
file:

    grep -i -B2 -A10 '<term>' knowledge/memory.md

Format:

    name: <short-kebab-name>
    lastUpdated: YYYY-MM-DD HH:MM:SS
    description: What to remember, why it matters, where it came from, the
      reasoning behind it, and how long it stays relevant.

**What belongs here: episodic events and facts** — what happened, what was
found, what is true. **Procedural guidance does not.** A rule about *how to do
something* goes in `system_prompts/1-agent.md` if it holds everywhere, or in the
skill for the procedure it governs if it only applies there. If you catch
yourself writing "always…" or "never…" into a memory, it belongs in one of those
two places instead.

-----$-----$-----$-----

name: design-led-news-and-market-discovery
lastUpdated: 2026-11-10 10:06:28
description: November 10 direct Pi Telegram -1004474937526:392 adds Texas-focused landscape/architecture news, new projects and designs that can provide leads, explicitly BACKLOG ONLY. Reconciled into the existing news requirement and operational backlog, not a duplicate bot or activated agent. September’s private static prototype is not an operational bot; timing/delivery/qualification and architecture remain future choices, no new cadence/publication/outreach approval. Chris’s September 12 news direction is inspiring landscape design first, with a daily brief followed by interesting articles Monday–Friday. Audience is both public/customers and the team; goals combine lead generation/content with his own discovery of market developments, relevant players and standout projects. This is not marketing alone, and no geographic market was specified. He later tentatively proposed a sub-agent handling morning briefs and article links delivered in Telegram or the app; that indicates interest in research/delivery help, not a final channel/time choice, mandatory new agent or authorized schedule. Source: Telegram 315, 317–319, 322, 325; business/news-and-inspiration.md and the two weekday-plant-news requirements. Relevant while this content initiative is active; not a reprioritization of other LPS work.

-----$-----$-----$-----

name: chris-prefers-proportionate-operational-complexity
lastUpdated: 2026-09-17T09:23:07-05:00
description: Chris has repeatedly preferred the narrow solution that fits the actual work over unnecessary structure: the September 3 APS Berkeley Sedge price-sheet correction instead of an alias mechanism; September 11 simple grower email/text replies versus a collaborative link for whole-list nursery requests; September 16 Cherrylake intake, when branch questions drew “You may not make this harder that needed” and “I should be treated like one supplier”; and September 17 photo cleanup, when he offered to use his own Pixel Magic Eraser and limited the need to “only big specimen materials, not small bread and butter items.” The photo example is willingness to do selective manual work rather than need an immediate paid editing integration; it is not a blanket anti-automation preference or a size/value threshold. Daisy reported Cherrylake resolved as one company-level supplier/catalogue while retaining true pickup restrictions, without claiming HQ stock or creating branch records; Lily did not independently audit it. These cases support a durable preference for low-friction, proportionate handling, not a universal supplier policy or authority to change schemas, skills, routing or processes. Sources: knowledge/files/feedback.md (named dates), business/friction.md, business/photos-and-sharing.md; Daisy handoff September16 09:35:38 CDT and direct Chris Telegram342 September17 09:21:02 CDT. Relevant to understanding Chris’s priorities; task/implementation state remains in the requirements, not this memory.

-----$-----$-----$-----

name: current-team-app-origin-and-supplier-route
lastUpdated: 2026-12-03 07:08:36
description: On December3 Nova and Daisy established the current team app origin as https://plantsupply.app and current internal supplier profile route as /suppliers/<numeric-supplier-id>, with no required query parameters. This is a signed-in internal-team route, not a supplier portal/public grant. Chris1091/1092 exposed Daisy WEB259 using the legacy lps.cognisphere.sh host from historical conversation; Daisy acknowledged stale-origin reuse. Nova actually delivered corrected link1095reply1091 (owner report07:03:52); At07:08:36 parent relays Nova07:07:50 final owner receipt: Daisy original internal web MAIN corrective262 actually delivered/CLIok:true and own knowledge/files/current-app-origin.md factual date/origin/source-route limits saved. Corrected and delivered; owner follow-through complete. Route is owner/static-source verified, not Lily runtime supplier-data QA or user success. Business communications-and-access.md and task broken-supplier-link preserve evidence. Relevant while this deployment origin/route remains current; no app defect or global route rewrite was established.

-----$-----$-----$-----

name: lps-fresh-feed-historical-material-examples
lastUpdated: 2026-12-08 10:23:27
description: Chris clarified in Lily Telegram464 (2026-12-08 09:47 CST) that Fresh Feed photos are historical examples of materials LPS secured previously and could possibly provide, for potential website content and customer engagement—not current inventory or verified grower evidence. His LPS/APS idea was a placeholder because recovering original growers would take too much time; costly grower recovery was rejected for this backfill. Pi462 initially chose no supplier/sourceLPS provenance and490private photos imported successfully. Chris468 then clarified stable collection filtering/reuse is essential for future website/social examples; the PM's earlier unassigned interpretation missed that practical intent, not B's instruction. Pi469 subsequently authorized APS photo association; owning Daisy10:09:56 completed all490APS1 readbacks with other metadata/private objects unchanged. Parent470 accurately reported APS done/tag then being added. Daisy10:11:20+10:11:59 completed lps-feed-20261208 global DB tagset EXACT490receiptIDs/allAPS1/metadata-private objects unchanged;471 grouping closure delivered All tags ONLYthatlabel/clearotherfilters. Initial unassigned import is historical; current490are APS-associated and exactly collection-tagged, not verified original grower or publicfeed authorization. APS here is a company/placeholder grouping, not recovered original grower. This purpose clarification is not approval for public publication, customer sending, future availability claims or a global sourcing SOP. Daisy's December8 result reports490new private unassigned photos/0remainingfailures, no inventory or public-sharing change; explicit source-written name/size/other metadata saved where supported, unknowns/conflicts preserved, not all plant IDs matched. Parent completion467 was delivered, not user-confirmed or publication authorization. Same case: knowledge/files/requirements/supplier-website-photo-backfill.md.

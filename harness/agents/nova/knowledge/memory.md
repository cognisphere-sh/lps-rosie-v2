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

name: telegram-contacts
lastUpdated: 2026-08-03 00:00:00
description: Telegram group chat `-1004330045748` is Nova's communication group
  with Bhoumik Shah and Chris. Bhoumik instructed Nova (2026-08-03) to use this
  group to reach both of them. The instruction to use it lives in `1-agent.md`
  (§Telegram communication); what is recorded here is who is in the group and
  who asked for it.

-----$-----$-----$-----

name: texas-sedge-jr82-pricing-reference
lastUpdated: 2026-09-25 19:12:06
description: For JR-82, Chris approved Austin Plant Supply's generic Sedge 1G
  $6.50 as a supplier- and size-specific pricing reference for Texas Sedge |
  Carex texensis 1G, not a botanical alias or evidence of offered stock. JR-82
  already uses $6.50 and the supplier's notes retain the decision. Daisy and
  Lily reported this on 2026-09-25. Lily's approved pricing-reference reuse
  assessment found saved APS notes plus Rosie's existing 1G reuse guidance
  sufficient, with source and recheck on list updates; no demonstrated future
  retrieval failure warrants new schema, UI or matching. Stable correspondence
  does not freeze future prices; AR automatic prefill would be a separate
  money/workflow decision for Bhoumik. Chris explicitly rejected the phrase
  “proxy pricing” in internal notes but wanted the provenance retained.

-----$-----$-----$-----



name: chris-austin-landscape-email-digest
lastUpdated: 2026-11-21 13:51:40
description: Chris requested a personal Austin-metro landscape/design/high-end-development news email with ranked reports and separate verified official-business firm/contact leads, not CRM/outreach/public-news UI (web277/279/282). Telegram872 selected Daisy-owned chris.r@localplantsupply.com From, chris@localplantsupply.com To; normal Monday/Wednesday/Friday8am America/Chicago, prepare7/send8 timers remain active. Sole owner main-§-[TASK]-§-austin-news-digest; procedural authority is the austin-landscape-digest skill. Nov13 provider-accepted once/id1a1d5365a0fc10bc, receipt explicitly confirmed by Chris884, who requested improved formatting. Private886 preview was advisory, not a new approval gate. Checked multipart relay c847322fc19bbed8c15f9de16cefeba1cedd4238 activated Nov16 with canonical plaintext first/HTML second; actual Nov16 accepted once08:00:49/id-thread1a1e4a919abf5e58, then Nov18 accepted once08:00:48/id-thread1a1eef5dddb40de0. Nov18 canonical SHA445e0628bb97347b57ee9352d20594bc77cfd3c4753788bcb1da3fdabcba1d32/owned claimed-file hash privately reconciled. Later Inbox/HTML-client rendering and optional887 feedback remain unknown; provider acceptance is not recipient rendering proof. FridayNov20 missed: interrupted8SEND recovered10:17 after window, with no Nov20input/stage/claim/attempt/provider; missing7PREP cause not established. Scheduler expected-fire calculations and replayed events are not execution proof. Main918 offered fresh Friday catch-up versus Monday, but no exception arrived before interruption resumed Saturday; offer expired. Fresh Friday10:30 draft is historical398-word/3reports1official-form snapshot (SHA6d008b6520f6ba859154cc3ace7760cbdbebafd22e2774c428781dac1dc8e1d4), not current/send-ready. No Nov20/21 claim or mail, weekend exception, clock/timer/code/auth/Sent change or cadence/style hold. Main920 clarified stale-unsent Friday draft and normal Mon23 schedule; last actual accepted18 anchors next current research. Archive/proofs in owner runtime/drafts and task notes; current reconciliation workspace/threads/main/handoff-2026-11-21-current.md. Separate paused app/CI work is unrelated.

-----$-----$-----$-----



name: chris-mobile-ar-visual-review-preference

lastUpdated: 2026-11-12 21:37:08

description: Chris said a five-page PDF with Grokbot mockups helped clarify his preferred AR UX/UI direction (Nova Telegram875), then clarified mobile AR specifically (876). He values visual comparisons for deciding direction, not just textual descriptions. Nova offered a pain-points/three-alternatives/recommendation visual pack and optional review of the referenced PDF; no PDF was supplied at that point. This is a design preference, not an objective model benchmark, every-task five-page requirement, print-worksheet activation or permission to deploy workflow changes. Lily owns the design brief/feedback; current scope and audience clarification are in workspace/threads/main/handoff-2026-11-12.md and main notes.

-----$-----$-----$-----

name: all-jobs-mobile-compact-nov19
lastUpdated: 2026-11-21 13:51:40
description: Chris909/910/912 approved compact MOBILE All Jobs text-only Quote/Avail/Committed/Won pills plus Clear icon in one row, no checkmarks/empty squares; title first then Stage/date-mode-full amount/Rosie summary, omit card item count only while retaining footer totals and desktop/shared behavior. Sole builder main-§-[TASK]-§-all-jobs-mobile-compact-layout implemented a7ff559/typecheck88focusedPASS after surgical own JR160b27 parking55d2e75/tagparked-jr160-selected-plant-b27f27b; older AR145/Orderccf remain parked. An external Nov20~10:20 app build Hw8R0Y_AT4ICEXSplIFkF already contains compact-summary code before independent visual review; not Nova task deployment, operator intent919 still unanswered. Fourteen partial actual LIGHT PNGs durable, but native/dark/1440/hosts/forced-colors/final coverage and reviewer incomplete. Post916 authorized QA recovery had corrected metadata failure then disk-full metrics failure; current STOP persists despite17GBfree. Main920 asks new permission for remaining read-only checks/no app restart or rollback; no reply as ofNov21. No source patch/revert/production action or full visual PASS claimed. Candidate/source and partial evidence/provenance retained; source runtime fingerprint difference alone did not prove source difference. Current facts in workspace/threads/main/handoff-2026-11-21-current.md; this does not clear older AR/JR160/Order870/CI836 or PlantSearch907 holds.

-----$-----$-----$-----

name: jr-alternative-size-entry-gap
lastUpdated: 2026-11-21 15:03:46
description: Chris explicitly requested fixing same-JR-line alternative available-size entry in Lily Telegram425 after423/424 guidance. Lily requirement jr-alternative-size-entry.md is STAGED_B for a narrow guarded manual-candidate-create/source-status-quantity/nullable-price contract, not a Nova UI/API implementation assignment yet. Dated Lily capability audit (reported sourcea56) found existing candidate structured fields but no safe browser same-line candidate creation; existing actions/new-demand/AR-send paths are not that outcome. Desired result preserves requested identity, old offers/AR answers/bindings and current selection, uses actual offered size/quantity/price without old-price copying, and explicit optional quote selection distinct from customer acceptance. Available-trigger demand autofill and unknown-quantity semantics remain B-owned contract decisions, not approved blind defaults or global status/model changes. Nova acknowledged waiting for B contract and dependent UI handoff; no duplicate audit/builder or old JR160 QA recovery was assigned. References ../lily/knowledge/files/requirements/jr-alternative-size-entry.md and ../lily/workspace/threads/main/tasks/jr-alternative-size-guidance/source-capability-2026-11-21.md.

-----$-----$-----$-----

name: mobile-jr-filter-disclosure-design
lastUpdated: 2026-11-23 01:43:29
description: Chris Telegram921 says the seven-status filter/counter panel on mobile focused JR Request items is prominent but rarely used and requests three collapse/open options without visible words, using actions, color or symbols. Private photo921 shows the panel between totals and item cards; this is not All Jobs four quick filters or AR. Main922 acknowledged three icon-only concepts (chevron beside totals, highlighted sliders icon, tap/swipe handle) and promised collapsed/expanded mock-ups, with status names retained when expanded. Feature design was handed to Lily for one synthetic-data visual owner and requirements; no implementation choice/build authorization yet. Current AllJobs disk-full QA stop, external app ownership question and B-staged candidate-size-entry contract remain separate. Current handoff workspace/threads/main/handoff-2026-11-21-current.md. User923standard-icon question led to canonical Lucide funnel replacing sliders in option2; Main924answered,926sent immediate glyph,928confirmed SVG library access. Final six synthetic browser captures were reviewed and delivered as three collapsed/expanded pairs in Nova929930931; Chevron/Funnel/Handle, swipe proposed only. Main prefers funnel recognition, Lily favors chevron simplicity; Chris932subsequentlychoseoption2FUNNELONLYwithNOarrow; openstateindicatoristhehighlight(Main933ack). ThisisspecifictothismobileJRstatuspanel, notglobalremovalofdropdownarrows. LilyfinalUIrequirementroutingpending; no anothermockapprovalroundrequested. One mock owner/browser completed/closed; no app implementation or oldQApermission from these concepts. LilyfullapprovedUIhandoffreceived18:53:53;Chris935clarifiedremoveVISIBLESubtotallabelonly, keepamount-calculation-meaning-format-placementonthismobileJRsurface(Main937ack). ONEwholeNovabuilderfocused-jr-mobile-status-disclosureactuallyspawned/brief935included. Fresh18:59preflightconfirmedHEAD306/appTREEa7unchanged-clean/public-localHw8/staticchunkbytesNov20same/no unrelatedunreleasedappchanges. Existinglivebaseonly/notoldQAqualification; scopedimplementationproceeds/nocandidate-review-releaseproofyet/no newhumanGO. Furtherlivefeedback940/941requestslessverticalpadding;944/945movesamountintoSAMEtabsROW(notinside/beneathnames),947renamesmobiletabRequest,955removesaggregateitemcountANDlabelentirelyonthisheader(all7filtercounts/plantqty/desktopdataunchanged). User949askedclarity/951requestedmock/953showme; MainreadcorrectNOCOUNTpairanddelivered957(Request|Orders|amount|smallFunnel), askslayoutconfirmation. SingleLilymockownerclosed/resourcesfree; appbuilder89-f28+uncheckedlocaltabbridgePAUSEDpendingthisactualuserclarification. No finalAppQA/releaseyet/no newOrdersaggregate, onlyexistingRequestamountwhenRequestactive. SunNov22Chris961saidbuttonmuchbetter(ACCEPTShalfvisualSVG9/paint15/native44)andproposedamountatTOPRIGHTwithdate/mode. Main962recommendedrightendexistingdate/modeline/no dedicatednewrow/willmock; tabsrownowRequestOrdersFunnelonly/no amount/count/Subtotal. SAMELilyownerV4previewinprogress/placementnotyetfinal/no more sizequestion. Sourceappworkerpausedexceptreadonlyreconcile: operator47dabsorbedexact3ownbridge-testdiffs+nonappfiles/treeclean/liveHw8unchanged; notoperatorQA/release. CurrentheaderDTO/activeRequestslot-or-visibilityplanUI-onlyfeasible/no newOrderstotal/API. User965APPROVEDamountheader-right-date/modeline;964requiredtrailingfunnelfarRight/notmiddle. V5read-delivered968asreference/no moredesignGo. Dedicatedmobile-ui-designskill7e20795nowexistsNova+Lily(selfworksheetnotnewreleasegate), correctedalignmentdoneconcept/appsourcecontinuation. NEWcurrentimplementationSTOPaftertwofinaltargeted-testOOMs(kernel6.8/7.1GB/harnessautorestart);typecheckPASSbutpartial10+10notfulltests. LiveHw8unchanged/no appdeploy;Main969asksBboundedrecoverypermission, none received asof12:19. Readonlysource-logdiagnosisallowed/notnewheavy-sourcepatch. Latestyes969wouldrefercurrentOOMrecovery, notold920orlayoutselection. Later973YESto972SELECTSV6amountIMMEDIATELYafterTOPopportunityQuote, superseding965dateMode-rightLOCATIONonly/sameamount-originalActiveRequestmeaning. 974975clarifiedgenericprofilemock=existingRosiechat/ellipsisMore(notnewfeatures),977removeonlycopybuttonchevron/currenticon-menuactions-ARIA-token-audience/desktopothersunchanged. Main976explicitlykept969testretryapprovalpending:973placementyesNOTtechnicalrecovery. ActualUI2OOMstop/uncommittedsourcepreserved/no heavy-sourcepatch-reviewrelease, readonlystaleassertDOMdiffhypothesisnotproven; V6mockclosedfree/notappQA. MonNov23Pi986ExecuteThem(repliesMain985threeUIstatuses)NOWGRANTS969test-onlystaleassertfix→ONEisolatedverify→IFPASSnormalUIchecks, plusAllJobs920remainingQA; bothGRANTED-QUEUEDuntilARsource-resourcefree/notstillhumanpending. CurrentUIactualWIPsaved92be055/tagparked-focused-jr-mobile-20261123/separateparkc66appbasea7/operator47NONAPPpreserved; latest973977intentretained. ARnewcb93207currentproofREADY/ONEfreshrevieweractive, notyetARdeployed. UIrestorelatermustpreserveARlivebase(no resetA7/47wholerevert/92cherrypickalone); no broaderBsize-oldOrderCIbusinesspermission/newgenericGo.

-----$-----$-----$-----

name: ar-desktop-compact-recovery
lastUpdated: 2026-11-23 01:57:40
description: Pi/operator Telegram981 explicitly replied to old896 please proceed; Main own Nov16 record identifies896 as AR888 used-font fixture correction/desktop validation only, not focused-JR OOM969 or old combined/Order/b-size permission. Main982 acknowledged AR-specific scope. Same ar-summary-compact-preview owner reactivated;302 desktopR2/mobileunchanged approval persists, old145 source parked3f02/tag. FreshNov23preflight7e/Hw8public-localassetmatch found onlyOWNunreleasedfocusedUI5appfiles+READMEhunk/Nov21entry; safe preservation and separate surgical quarantine preparing before ARrestore, not yet reported complete. Operator47nonapp and skills7e/306/other work preserved; current focused-JR testfix969permission remains pending. AR is sole app writer/currentJRownerreadonlyinventory. Actual newARcurrentchecks-PNG-review-releaseproof still awaited; no live feature rollback/certification implied. Current fullstate workspace/threads/main/handoff-2026-11-23-current.md. SubsequentlyWIPPRESERVED92be055/tagparked-focused-jr-mobile-20261123/separatec66park/appa7safe; ARnewcb93207current41tests+16mobilepixel-identicalpairs+40contextproofpassedONEfreshindependentreviewandACTUALLYSHIPPED01:51:41CSTviaAPP-onlyrestart0. NewBuildAhbh5Ov8O0l69YSIcYSHt/public-local-diskARJS-CSSassetsmanifesthealthmatch/harnessidentityunchanged;Main988reportedlivewithsafeDemoheadercrop/mobileunchanged. ActualARreleaseDONE/notold145proof. Pi986alsoGRANTEDJR969minimaltestrecovery+AllJobs920remainingQAinsequence;AllJobsnowACTIVEpostdeploymentqualification/JRqueued-preserveARlivewhenrestore. No otherbusinessbackendholdwaiver.


-----$-----$-----$-----

name: workspace-ai-policy-nov24-2026
lastUpdated: 2026-11-24 16:21:24
description: Daisy received Google Workspace notice1a20fa09827b6736 Nov24; recipient Gmail reported aligned Google DKIM/SPF/DMARC PASS and an independent read-only Nova task corroborated official Google Addendum/tier/pricing/CLI pages dated Nov24. Agent-driven Workspace access must use Google MCP from Feb1 2027; published technical enforcement limits direct agentic REST to Standard quotas, not a proven blanket shutdown. Deployment uses existing gws0.22.5 REST/discovery/Gmail MIME plugin, not the newly documented gwscli MCP front door. Scaled Gmail/Calendar/Drive MCP bills from FIRST request Apr1 2027 (no REST-style daily free allowance); Standard default remains no-charge, and internal-use exception is non-agentic REST only. Technical Information30day restriction excludes user data; disconnect-retention obligations are separate. Actual tier/traffic/retention compliance and Daisy OAuth-client match to listed elliptical-flow-454307-b0 remain unverified; Main1009 asks Bhoumik that nonsecret project-match fact only, not migration/billing/terms authorization. No settings, auth, terms, code, timers, mail or normal guarded cadence changed. Exact mail hrefs unavailable; independent MCP config page still says Preview despite official GA announcement; linked Updates page429 not reviewed. Private evidence/citations/scope limits: workspace/threads/main/tasks/workspace-notice-verification-20261124/report.md. This is distinct from previous agentic OAuth/inactive-client notices and does not lift PhotosQA1008 or other source/workflow holds.

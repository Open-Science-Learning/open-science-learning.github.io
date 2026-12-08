# SEO audit

2026-12-08: SEO-1 opened from main 0107bad1e3dbca00ab135f34c825aa92502a3508. Stage 4 certified ancestor 2330ddd20b6d06f13a7cdc89cc6a16e86b733147; two documentation-only commits since certification. Stage 5 11 ahead, modifies homepage, regression workflow, browser checks and ledgers; reconcile before integration. Main sitemap and robots returned GitHub 404. Homepage canonical present, description absent; 43 static lab links. Projectile canonical present. Full canonical and production audit pending. Sitemap intentionally omits dates and non-catalogue resources. Official references: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap and https://developers.google.com/search/docs/crawling-indexing/robots/intro.

## Intended inventory (44)
- https://open-science-learning.github.io/
- https://open-science-learning.github.io/ac-rlc.html
- https://open-science-learning.github.io/acoustic-impedance.html
- https://open-science-learning.github.io/bridge-rectifier.html
- https://open-science-learning.github.io/capacitor-rc.html
- https://open-science-learning.github.io/circuit-builder.html
- https://open-science-learning.github.io/collisions.html
- https://open-science-learning.github.io/damping.html
- https://open-science-learning.github.io/diffraction-grating.html
- https://open-science-learning.github.io/doppler.html
- https://open-science-learning.github.io/double-slit.html
- https://open-science-learning.github.io/driven-resonance.html
- https://open-science-learning.github.io/electric-field.html
- https://open-science-learning.github.io/energy.html
- https://open-science-learning.github.io/first-law.html
- https://open-science-learning.github.io/forces.html
- https://open-science-learning.github.io/gas-laws.html
- https://open-science-learning.github.io/hubble-law.html
- https://open-science-learning.github.io/induction.html
- https://open-science-learning.github.io/interference.html
- https://open-science-learning.github.io/internal-resistance.html
- https://open-science-learning.github.io/lenses.html
- https://open-science-learning.github.io/line-spectra.html
- https://open-science-learning.github.io/magnetic-force.html
- https://open-science-learning.github.io/moments.html
- https://open-science-learning.github.io/momentum-2d.html
- https://open-science-learning.github.io/motion-graphs.html
- https://open-science-learning.github.io/nuclear-decay.html
- https://open-science-learning.github.io/ohms-law.html
- https://open-science-learning.github.io/pendulum.html
- https://open-science-learning.github.io/pet-scanning.html
- https://open-science-learning.github.io/photoelectric.html
- https://open-science-learning.github.io/polarization.html
- https://open-science-learning.github.io/potential-divider.html
- https://open-science-learning.github.io/potentiometer.html
- https://open-science-learning.github.io/projectile-motion.html
- https://open-science-learning.github.io/radioactive-decay.html
- https://open-science-learning.github.io/refraction.html
- https://open-science-learning.github.io/resistivity.html
- https://open-science-learning.github.io/rms-speed.html
- https://open-science-learning.github.io/standing-waves.html
- https://open-science-learning.github.io/stellar-radius.html
- https://open-science-learning.github.io/wave-explorer.html
- https://open-science-learning.github.io/xray.html

Certification, production HTTP verification and registration pending.

## Candidate CI evidence
Run 47997457942 at 9d9950d49d3914cae245090f6c7510946ede9044: all three browser jobs successful. Actual logs 147244192938, 147244193194, 147244193292 each confirm 44 canonical indexable HTTP pages and valid sitemap/robots. 24 screenshot archives listed, contents not independently inspected; no rendered changes in this batch. Production verifier extended to require exact robots/sitemap hashes and reject restrictive HTTP and HTML directives and incorrect canonicals. Final CI and public deployment pending.

## Integrated certification
PR 6 merged exact candidate 2c9af634005aea44f120a949cb38c3209640fbb4 into main 9e529d7d4f2c2da7ec59cba816ef5a23d0050694; compare returned zero file differences. Candidate run 47999732837 all three engines passed; logs 147251662183,147251662235,147251661804 confirm 44 URLs. Post-integration runs 48002374659 regression (90 steps), 48002374687 performance (10), 48002374674 stability (90), 48002374726 production (11): 14 jobs, 201 successful steps, three expected skips. All 11 archives downloaded, CRC checked and JSON parsed: 16141597545 production, 16141844643 performance, 16143420242,16143380267,16143170843,16143016248,16142996301,16142593826,16142108251,16141664032,16140749224 stability. Exact benchmark pair 7a94e2e20ac79eda566d7e41d5927070946fff85 and integrated SHA verified. 1896 unique performance samples, 1332 transfer sums reconcile. Mean cold/warm/outlier load ms 31.237/31.386,16.524/16.533,32.371/32.315; cold transfer 26430.349 B both; all warm sessions 383563 B. Stability 516 ordinary,96 targeted,48 retention sessions; 172800 operations,1140 targeted actions. Mean settled heap differences desktop/mobile B: wave +598/-390, RMS -100/+182, stellar +4/-24, AC RLC -242/+336, standing -8/-14, polarization -48/0. No material aggregate regression evident in bounded measurements; not statistical equivalence or indefinite stability. Production report exact revision, one attempt, 57/57 HTTP 200 and exact hashes including robots/sitemap, 44/44 browser records without errors. Separate direct public retrieval attempted via curl (DNS unavailable) and web (homepage/robots/sitemap inaccessible to tool); independent external HTTP check remains outstanding, not evidence of site outage. Separate Pages workflow status not returned. Screenshot contents not independently reviewed; no rendered changes. SEO-1 integrated and CI/production artifact certified; formal closure pending separate public retrieval. SEO-2 not started.


SEO-1 formally closed 2026-12-08 with user-approved qualification: independent production artifact (57 HTTP 200/hash matches, 44 browser checks) accepted as sufficient HTTP certification despite separate retrieval environment DNS/access limitation. Pages dynamic runs 48002372768 (integrated revision) and 48006005573 (ledger revision) passed; subsequent regression 48006007410 and production 48006007426 passed. SEO-2 authorized: unique descriptive titles and meta descriptions across 44 public pages; preserve scientific content and Stage 5 isolation.

## SEO-2 post-Stage 5 implementation
Baseline 3eba5930018514492faa2df7bf5b07c80126d1af; Stage 5 formally closed. All 44 sitemap pages inspected: 44 titles, no descriptions detected. Metadata implemented in 9527e3ab03f37a8f288ae8f2aee53f9ad79cc6db (14), f5d106d544540307078a6d74a404cdf668ebf6e1 (15), 92805dbce9f9c4be8a2f4a67971cb725d9fa9478 (15). Head title replacement and description insertion only. Intermediate commits skip CI pending complete metadata assertions and branch trigger. Full diff verification, scientific accuracy review, uniqueness/HTML checks, fresh combined CI and production certification pending. Main unchanged.

SEO-2C: extend source/HTTP metadata assertions, add three-engine rendered metadata/source comparison, extend production browser metadata checks and enable SEO-2 branch CI. No existing checks removed. Certification pending.

SEO-2D correction: run 48064959220 failed identically in all three jobs at source title placement for index.html; downstream screenshot failures and skipped scientific checks consequential. All 44 candidate sources inspected: optional head tags, initial metadata before header. Correct conservative source parser to recognize initial metadata region and permanently close on body content; add positive explicit/implicit and negative late/duplicate fixtures. Browser DOM head assertions unchanged. No public HTML changes. Fresh CI required.


## SEO-2 visual reconciliation and pre-integration certification — 2026-12-09 NZDT

**Visual checkpoint recovered and completed: 1,227 of 1,227 screenshots individually examined at native resolution; 0 pending.** The JSON and CSV inventories each contain 1,227 records, match in configuration order, and mark every record `visually_inspected_native_resolution`. The persistent Library copies are version 4. The inspection resumed from the saved 1,128/1,227 checkpoint; completed screenshots were not re-opened. Evidence comprises 51 archives and 17 batch/browser groups (4A–4H, 5A–5I).

Findings requiring tracking outside the SEO scope: (1) `first-law.html` configurations show the displayed volume/plot at 5 L while the exact-value input reads 2.5 L across browsers and viewports; (2) the 5F bridge-rectifier desktop screenshots omit the live graph in Firefox and WebKit while other sampled viewports/Chromium show it; (3) native range/select styling differs by browser. These are treated as pre-existing/out-of-scope observations because the SEO candidate changes only page title/description metadata in public HTML and does not alter simulation, layout, or styling code. They are not claimed as corrected by SEO-2.

Candidate `f29682f9502376e6dabceb5f948d622376bf67a1` is 10 commits ahead and 0 behind the Stage 5 certified revision `8c77c1b58c191b7e5b05f7558140de05a83379ed`; that revision is the merge base. The candidate retains Stage 5 history. Its 44 public HTML changes are title and meta-description updates; accompanying changes are metadata checks, workflow wiring, and audit documentation. Final candidate run #235 (`48070573512`) passed in Chromium, Firefox, and WebKit: 117 successful steps, three expected fork-only skips, zero failures. All three engines completed metadata/search, viewport, scientific, accessibility, anonymity, and existing Stage 4/5 audit steps.

Direct production browser pre-integration check loaded the homepage and all 43 laboratory pages and confirmed titles and canonical links. None of those live pages exposed a meta description at that time, establishing the expected pre-deployment baseline; this is not a post-deployment certification. Production verification after integration and deployment remains required, including response and metadata checks.

**Pre-integration SEO-2 qualification: PASS.** Visual reconciliation is complete with the above non-SEO observations recorded. Normal integration is authorized after the new documentation revision's CI passes. Post-integration CI, deployment, and direct production verification remain open. Do not start SEO-3 or Stage 6.


## SEO-2 final post-integration certification and closure — 2026-12-09 NZDT

**SEO-2 COMPLETE.** PR #9 merged normally; integrated revision `90b5adf302bc892b24eacd99516668464bca571c` is the current `main` revision at certification. The certified Stage 5 revision `8c77c1b58c191b7e5b05f7558140de05a83379ed` remains an ancestor. Comparing the final candidate `8072e99a0f6fe6c175d106ba69f0400ce3c8e324` with the merge commit shows one merge commit and zero changed files, so the integrated executable tree is the certified candidate tree.

### Visual inventory and pre-integration evidence
The recovered visual checkpoint is complete: **1,227/1,227 screenshots individually inspected at native resolution; 0 pending.** Persistent JSON and CSV inventories each contain 1,227 rows with identical configuration order and all records marked inspected (Library version 4). No completed screenshot was re-opened. Visual observations remain out of SEO scope: first-law displayed volume/graph versus exact-value readout mismatch; bridge-rectifier graph absent in Firefox/WebKit desktop captures; native range/select styling differences. They were not introduced or corrected by SEO-2 because no simulation, layout, or style code changed.

Final pre-integration documentation-checkpoint runs #237 (`48165027568`, push) and #238 (`48165126943`, PR) passed Chromium, Firefox, and WebKit. Post-integration regression run #239 (`48166548940`) passed all three engines: 117 successful steps, three expected fork-only skips, zero failures. Existing scientific, Stage 4/5, responsive/accessibility, anonymity, and discoverability checks remain enabled and passed. The regression run produced 51 screenshot batch artifacts. The executable tree matches the inspected candidate; no repeat visual inspection was required.

### Post-integration performance and stability
Performance comparison run #36 (`48166548932`), artifact `16221747085`, passed. The ZIP is intact and contains a single machine-readable artifact comparing baseline `7a94e2e20ac79eda566d7e41d5927070946fff85` with integrated revision `90b5adf302bc892b24eacd99516668464bca571c`. Reconciled raw data: 516 normal page/viewport measurements, 300 repeated outlier measurements, and 564 animation windows. Across 86 page/viewport summaries, median deltas were load 0.000%, readiness +0.281%, transfer +1.115%, script −2.617%, task −0.267%, first contentful paint 0.000%, and JS heap +0.002%. Transfer increased in all 86 groups, consistent with the added metadata bytes. Median animation frame time was 16.7 ms; zero long tasks were recorded across all 564 windows. No material aggregate regression was identified; this is not a claim of statistical equivalence.

Stability comparison run #34 (`48166548983`) passed all nine jobs. All nine ZIP archives passed integrity checks and identify the same baseline and integrated revision. The three browser artifacts contain 172 comparison samples and 86 page/viewport summaries each (516 samples total); the seeded five-round, twenty-cycle runs reconcile to 172,800 control-parameter operations. Additional evidence comprises 96 targeted follow-up sessions and 48 retention sessions. In core Chromium sessions, document and listener counts did not increase. Across retention sessions both revisions retained one document and showed the same maximum listener increase of 13; median settled heap deltas were +621,938 bytes (baseline) and +621,204 bytes (integrated). Heap instrumentation is available in Chromium only. The evidence supports no material new retention regression, not indefinite leak freedom.

### Production certification
Production verification run #14 (`48166548825`) passed against revision `90b5adf302bc892b24eacd99516668464bca571c`; artifact `16220795235` (archive digest `sha256:d4b99bb8c166fce5ae2a3d4acb27db2a0837fb8506ae27106a155cdc3095a7b8`) records `passed: true`. Its single CI-origin public HTTP attempt returned 200 for all 57 checked files and every deployed SHA-256 matched the expected repository hash (57/57, zero mismatch). Its browser verifier covered 44 public pages with zero page errors and zero verifier errors. Observed response times were 86–991 ms.

Separately, direct browser review of the published site confirmed the homepage description and 43/43 lab titles, unique descriptions, and canonical links. The live sitemap lists 44 unique public URLs; `robots.txt` allows crawling and references that sitemap. This live browser evidence is distinct from raw HTTP status/hash evidence: those status and hash results were collected by the GitHub Actions production verifier, not by an independent external shell request. The deployed content is independently proven by matching public asset hashes and the direct rendered-page checks.

**Formal closure:** SEO-2 certification and integration complete. The authorized metadata changes are deployed; project anonymity, analytics, feedback forms, category order, licensing, scientific models, and existing safeguards were preserved. SEO-3 and Stage 6 have not started.


## SEO-4 registration and ownership safeguards — 2026-12-09 NZDT
SEO-2 closure verified before commencement. Google ownership HTML added to main in 0dad04ee91d26ca450d864dff6c29a3b11aa8599. User confirmed Google ownership verification and Bing verification via Search Console import. User dashboard evidence: Google sitemap submitted at /sitemap.xml, status Couldn't fetch, zero discovered; live inspection of sitemap returned 404 at 11:13:56 NZDT, crawl allowed. Homepage live inspection at 11:15 NZDT passed and was eligible for indexing; user requested indexing for homepage and ohms-law.html. User browser retrieved sitemap (44 URLs) and robots.txt (allow all, correct sitemap reference). Bing dashboard reports Success, 44 discovered, zero errors/warnings; no duplicate submission needed. Discovery is not indexing; actual indexed counts not established. Google-specific failure cause unknown; recheck after 24–48 hours, no sitemap changes justified yet.
Permanent checks: require exact Google verification filename and bytes in repository and local HTTP; exclude only this auxiliary file from laboratory inventory, keep sitemap at 44 URLs. Production verifier requires exact source bytes and HTTP 200/hash match at unmodified verification URL, without cache-busting query. Existing checks retained. CI and production certification pending. SEO-4 remains OPEN awaiting Google sitemap retrieval and internal certification. Revised execution order SEO-1, SEO-2, SEO-4, SEO-3, SEO-5, SEO-6, SEO-7; SEO-3 may proceed separately after internal safeguards certified. Stage 6 remains unstarted.


### SEO-4 internal technical certification — 2026-12-09 NZDT
**INTERNAL QUALIFICATIONS CERTIFIED; SEO-4 EXTERNAL QUALIFICATION OPEN.** Exact tested main revision: `8758b6269abfc03a6f17856b8810c1e95c119386`; paired benchmark baseline `7a94e2e20ac79eda566d7e41d5927070946fff85` (older Stage 4 reference, not the immediate SEO-4 parent). All four workflow runs succeeded: regression 48176458452 (3/3 browser jobs; SEO-4 exact local-file/HTTP tests, SEO-1/2, 16,977 scientific assertions and anonymity pass), production 48176458641 (1/1), performance 48176458406 (1/1), stability 48176458383 (9/9): **14/14 jobs, zero reported failures**.
Production artifact 16224108065 directly parsed: first attempt, exact tested revision, 58/58 HTTP 200, 58/58 SHA-256 source/deployed matches, 44/44 browser pages and zero reported browser errors. Verification file `google44c4d5874b301c4a.html` returned HTTP 200 in 25 ms with expected and actual SHA-256 `920ab5ba5829b23e8a66e3427b8985007fb0ee3261e772c26a075f678ad989cf`. Raw HTTP evidence is GitHub CI-origin, not a second independent public crawler vantage point.
Downloaded and independently parsed performance artifact 16225757915 and all nine stability artifacts: 16226452870, 16226291525, 16226253776, 16225567638, 16225332787, 16225207739, 16225091307, 16225067792, 16225062947. All ten ZIP integrity tests passed; independently calculated SHA-256 values matched GitHub artifact digests; every JSON contains exact expected baseline/candidate SHA. Performance: 516 ordinary + 516 warm + 300 repeated outlier observations, 86 per-page summaries, 216 primary + 288 extended + 60 pendulum animation windows (564 total), 16.7 ms median window frame time, no sampled frame over 50 ms. Independently recomputed pooled baseline/candidate mean differences (not statistical equivalence): ordinary load +1.740%, readiness +1.592%, transfer +1.199%, script -0.820%, task +1.192%, heap +0.100%; warm load -0.047%, readiness +0.639%, transfer +3.495%, script -1.244%, task -0.367%, heap +0.784%; repeated outlier load +1.936%, readiness +0.913%. Per-sample resource-transfer sums reconciled without mismatch. Comparing against an older baseline does not isolate SEO-4 causality; SEO-4's four-file commit changed only tests and audit/roadmap documentation, not the laboratory executable assets. Small observed performance differences do not establish a new material SEO-4 regression; no statistical equivalence or unchanged performance is claimed.
Stability: 516 ordinary sessions across Chromium, Firefox and WebKit; 258 paired summaries, 172,800 parameter operations; 96 targeted non-retention follow-ups and 48 Chromium retention sessions covering six simulations. Ordinary Chromium listener counts remained constant; observed DOM changes in polarization occurred in both baseline and candidate (browser/viewport variation) and require no SEO-4-specific corrective change. In 48 retention sessions all recorded a single document, with maximum observed listener increase of 13 in both revisions; changes in settled heaps were comparable but do not prove indefinite leak freedom. Firefox and WebKit did not expose Chromium's heap/document/listener instrumentation (recorded null), so that instrumentation was not certified on those engines. No newly attributable material instability identified. Known Stage 5/SEO-2 scientific/UI qualifications remain unchanged.
**Decision:** SEO-4 internal verification-file regression, production HTTP/hash, cross-browser scientific/anonymity, paired performance and stability qualification PASS. Documentation-only certification appended after successful CI; no executable mutation and no further workflow required for this append. SEO-4 is **not formally closed**: Google Search Console sitemap still showed Couldn't fetch / zero discovered on the last user-provided evidence, despite Bing Success / 44 URLs. External sitemap follow-up is pending; indexing is not certified. SEO-3 and Stage 6 have not been commenced by this certification.


## SEO-3 implementation — 2026-12-09 NZDT
Candidate branch qa/seo-3-social-metadata from ffe2eb31388fc48e536b1f03efc97fbd17de30b1. All 44 sitemap pages receive static Open Graph and Twitter large-image card metadata matching certified titles/descriptions/canonical URLs, plus JSON-LD WebSite, Organization and CollectionPage (home) or LearningResource/WebApplication (labs). Anonymous project organization only; no fabricated reviews, ratings, author identities, breadcrumbs or social accounts. Shared first-party 1200x630 PNG (189732 bytes) designed for WhatsApp and other social previews; no tracking or external requests added. No guarantee of rich results or platform-specific preview rendering. Existing metadata and body retained. Browser and production verification extended to assert all fields, graph structure and actual PNG decode/HTTP content type; branch CI enabled. Pending CI, visual preview review, integration and production verification. SEO-4 Google sitemap external qualification remains open; Stage 6 unstarted.

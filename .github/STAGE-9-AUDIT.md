# Stage 9 Persistent Audit Ledger — SEO Implementation and Measurement

## 1. Pre-Stage 9 Baseline (Archived 2026-12-18 NZDT, prior to any Stage 9 edits)
- **Baseline commit SHA:** `0e3c7615625801ca925d4906d5e2a7abb8352665` (`Formally close Stage 8 (Scientific and numerical integrity) (#48)`).
- **Working branch:** `stage-9/seo-implementation` branched from `0e3c7615625801ca925d4906d5e2a7abb8352665`.
- **Canonical URL inventory:** 50 canonical, indexable URLs (homepage `index.html` + 49 interactive physics laboratories).
- **Baseline SEO findings on `0e3c761`:**
  - Titles `< 52 chars`: **8** | Titles `> 60 chars`: **24** | Titles `> 65 chars`: **14**.
  - Meta descriptions outside `115–165 chars`: **0 / 50** (all unique and audited in `tests/seo-inventory.json`).
  - Pinch-to-zoom viewport (`width=device-width,initial-scale=1`): **50 / 50** pages clean.
  - Canonical URLs & Open Graph metadata present: **50 / 50** pages (all sharing a single `social-preview.png`).
  - `rel="icon"` favicon & `site.webmanifest`: **0 / 50** pages.
  - `robots.txt`: `User-agent: * / Allow: / / Sitemap: https://open-science-learning.github.io/sitemap.xml`.
  - `sitemap.xml` `<lastmod>`: **0 / 50** entries populated (no `<lastmod>` tags yet). Genuine per-file last-commit dates recorded from `git log -1 --format=%cs -- <file>` below.
  - JSON-LD `@graph`: `Organization`, `WebSite`, plus `CollectionPage` (`index.html`) or `["LearningResource", "WebApplication"]` (49 labs). **0 / 50** pages currently have `BreadcrumbList`, `educationalLevel`, `teaches`, `ItemList` (on `index.html`), or free-resource `offers`.
  - Legacy visible em dashes (`—`, excluding `og:image:alt`/`twitter:image:alt`): **8** pages — `diffraction-grating.html` (1), `doppler.html` (1), `double-slit.html` (1), `electric-field.html` (1), `momentum-2d.html` (1), `motion-graphs.html` (4), `resistivity.html` (11), `standing-waves.html` (4).
  - Internal-link graph baseline: **199** crawlable page edges, all 49 labs at depth 1, zero broken links or orphans (verified by `tests/seo-checks.py`).

## 2. Search Measurement Baselines
- **Google Search Console (Dec 7–16, 2026):** Pre-change baseline CSV exports were provided by the user prior to Stage 8 (overall desktop/mobile diagnostic baseline referenced in `.github/STAGE-8-AUDIT.md`; raw CSV files are **not** stored inside the repository and are archived externally by the user). Mobile average position is treated strictly as a diagnostic metric, and re-crawling does not guarantee indexing or improved rankings.
- **Bing Webmaster Tools:** **Unavailable** — no Bing Webmaster Tools export or baseline has been provided in this session or stored in the repository.

## 3. Pre-Stage 9 Per-Page Inventory (50 Canonical URLs at `0e3c761`)

| File | Domain | Title (chars) | Desc (chars / SHA-12) | Links | Em dashes | Git `<lastmod>` |
|---|---|---:|---:|---:|---:|---|
| `index.html` | Free interactive science | Interactive Physics Simulations & Virtual Labs \| Open Science Learning (70) | 134 / `17a4af17d3eb` | 49 | 0 | `2026-12-18` |
| `ac-rlc.html` | Electricity | AC RLC Circuit Simulation \| Open Science Learning (49) | 138 / `6ca2e474c471` | 3 | 0 | `2026-12-13` |
| `acoustic-impedance.html` | Waves · Medical physics | Acoustic Impedance & Ultrasound Simulation \| Open Science Learning (66) | 134 / `ae470557a310` | 1 | 0 | `2026-12-13` |
| `bridge-rectifier.html` | Electricity | Bridge Rectifier Circuit Simulation \| Open Science Learning (59) | 140 / `8549180a5008` | 2 | 0 | `2026-12-13` |
| `capacitor-rc.html` | Electricity | RC Circuit: Capacitor Charging & Discharging Simulation \| Open Science Learning (79) | 137 / `c926ea497f22` | 3 | 0 | `2026-12-13` |
| `circuit-builder.html` | Electricity | Interactive Electric Circuit Builder \| Open Science Learning (60) | 144 / `47530603757e` | 1 | 0 | `2026-12-18` |
| `collisions.html` | Mechanics | 1D Collision Simulation: Elastic & Inelastic Collisions \| Open Science Learning (79) | 137 / `5d3b6860da95` | 2 | 0 | `2026-12-13` |
| `damping.html` | Waves | Damped Oscillations Simulation \| Open Science Learning (54) | 136 / `7b01c918c4ab` | 2 | 0 | `2026-12-13` |
| `density-upthrust.html` | Mechanics | Density and Upthrust \| Open Science Learning (44) | 137 / `c33f7b9a4b78` | 2 | 0 | `2026-12-15` |
| `diffraction-grating.html` | Optics | Diffraction Grating Simulation \| Open Science Learning (54) | 121 / `cd036f6855a2` | 2 | 1 | `2026-12-13` |
| `doppler.html` | Waves | Doppler Effect Simulation \| Open Science Learning (49) | 135 / `a08949ca293e` | 2 | 1 | `2026-12-13` |
| `double-slit.html` | Optics | Young’s Double-Slit Interference Simulation \| Open Science Learning (67) | 125 / `e28e0bdd1607` | 2 | 1 | `2026-12-13` |
| `driven-resonance.html` | Waves | Driven Oscillations & Resonance Simulation \| Open Science Learning (66) | 128 / `afe5c17070f1` | 2 | 0 | `2026-12-13` |
| `electric-field.html` | Electricity | Electric Field & Potential Simulation \| Open Science Learning (61) | 137 / `a8aa69a9638a` | 1 | 1 | `2026-12-13` |
| `energy.html` | Mechanics | Energy Conservation Simulation \| Open Science Learning (54) | 139 / `9844067c0f03` | 2 | 0 | `2026-12-13` |
| `first-law.html` | Thermodynamics | First Law of Thermodynamics Simulation \| Open Science Learning (62) | 131 / `a43ec5db13dc` | 2 | 0 | `2026-12-18` |
| `forces.html` | 04 / Mechanics | Forces & Newton’s Second Law Simulation \| Open Science Learning (63) | 125 / `0eac261e393c` | 3 | 0 | `2026-12-13` |
| `gas-laws.html` | Thermodynamics | Ideal Gas Laws Simulation \| Open Science Learning (49) | 129 / `20ea07c0fc18` | 2 | 0 | `2026-12-13` |
| `hubble-law.html` | Astrophysics | Hubble’s Law & Redshift Simulation \| Open Science Learning (58) | 137 / `2ef9557cb1bf` | 2 | 0 | `2026-12-18` |
| `induction.html` | Electricity | Electromagnetic Induction Simulation \| Open Science Learning (60) | 140 / `b00cfc755371` | 3 | 0 | `2026-12-13` |
| `interference.html` | Waves | Wave Interference Simulation \| Open Science Learning (52) | 158 / `c00b1a19b65d` | 2 | 0 | `2026-12-13` |
| `internal-resistance.html` | Electricity | Internal Resistance of a Cell Simulation \| Open Science Learning (64) | 139 / `0ca27e243af6` | 2 | 0 | `2026-12-13` |
| `lenses.html` | Optics | Convex & Concave Lens Simulation \| Open Science Learning (56) | 147 / `5884ca23af8d` | 1 | 0 | `2026-12-13` |
| `line-spectra.html` | Quantum physics | Hydrogen Emission & Absorption Spectra Simulation \| Open Science Learning (73) | 144 / `032b40597526` | 4 | 0 | `2026-12-18` |
| `magnetic-force.html` | Electricity | Magnetic Force on a Current-Carrying Wire \| Open Science Learning (65) | 143 / `4c698816af1d` | 2 | 0 | `2026-12-18` |
| `moments.html` | Mechanics | Moments of Forces & Torque Simulation \| Open Science Learning (61) | 135 / `30921d6f741d` | 1 | 0 | `2026-12-13` |
| `momentum-2d.html` | Mechanics | Two-Dimensional Momentum Simulation \| Open Science Learning (59) | 151 / `4dfbb5b7f902` | 1 | 1 | `2026-12-13` |
| `motion-graphs.html` | Mechanics | Motion Graphs: Vertical Ball Throw Simulation \| Open Science Learning (69) | 141 / `a45f1add22fc` | 3 | 4 | `2026-12-13` |
| `motors-generators.html` | Electricity | Electric Motors and Generators \| Open Science Learning (54) | 133 / `ddd4ddbf867b` | 3 | 0 | `2026-12-18` |
| `nuclear-decay.html` | Nuclear physics | Alpha, Beta & Gamma Decay Simulation \| Open Science Learning (60) | 145 / `837a4211a137` | 2 | 0 | `2026-12-13` |
| `ohms-law.html` | 01 / Electricity | Ohm’s Law Simulation \| Open Science Learning (44) | 151 / `2322aebdd62b` | 3 | 0 | `2026-12-13` |
| `pendulum.html` | Waves | Simple Pendulum Simulation \| Open Science Learning (50) | 142 / `442c0920a4a1` | 2 | 0 | `2026-12-18` |
| `pet-scanning.html` | Nuclear physics | PET Scanning Physics Simulation \| Open Science Learning (55) | 153 / `0a7e9168e233` | 3 | 0 | `2026-12-18` |
| `photoelectric.html` | Quantum physics | Photoelectric Effect Simulation \| Open Science Learning (55) | 154 / `956c65535193` | 1 | 0 | `2026-12-18` |
| `polarization.html` | Optics | Light Polarisation & Malus’s Law Simulation \| Open Science Learning (67) | 123 / `9f9019f59bb5` | 1 | 0 | `2026-12-13` |
| `potential-divider.html` | Electricity | Potential Divider Circuit Simulation \| Open Science Learning (60) | 143 / `8636f7bf2738` | 2 | 0 | `2026-12-13` |
| `potentiometer.html` | Electricity | Potentiometer and Bridge Measurements \| Open Science Learning (61) | 140 / `25955a1e8ed7` | 2 | 0 | `2026-12-17` |
| `projectile-motion.html` | 02 / Motion | Projectile Motion Simulation \| Open Science Learning (52) | 147 / `27ee8692dcf9` | 1 | 0 | `2026-12-13` |
| `radioactive-decay.html` | Nuclear physics | Radioactive Decay & Half-Life Simulation \| Open Science Learning (64) | 152 / `31bea80d4a2c` | 2 | 0 | `2026-12-13` |
| `refraction.html` | Optics | Light Refraction & Snell’s Law Simulation \| Open Science Learning (65) | 156 / `f5cc468ca3ee` | 2 | 0 | `2026-12-13` |
| `resistivity.html` | Electricity | Electrical Resistance & Resistivity Simulation \| Open Science Learning (70) | 128 / `418808c14d26` | 2 | 11 | `2026-12-13` |
| `rms-speed.html` | Thermodynamics | Maxwell–Boltzmann Distribution & Molecular RMS Speed Simulation \| Open Science Learning (87) | 139 / `44c83521bb8d` | 2 | 0 | `2026-12-13` |
| `standing-waves.html` | Waves | Standing Waves & Harmonics Simulation \| Open Science Learning (61) | 139 / `6cd7b702c793` | 3 | 4 | `2026-12-13` |
| `stellar-life-cycle.html` | Astrophysics | Stellar Life Cycle Simulation \| Open Science Learning (53) | 150 / `8056eea2bde2` | 2 | 0 | `2026-12-18` |
| `stellar-radius.html` | Astrophysics | Stellar Radius & Blackbody Radiation Simulation \| Open Science Learning (71) | 143 / `e9733ce89cf2` | 1 | 0 | `2026-12-18` |
| `thermal-transfer.html` | Thermodynamics | Thermal Transfer: Conduction, Convection and Radiation \| Open Science Learning (78) | 153 / `288d9dd1e02e` | 3 | 0 | `2026-12-18` |
| `transformers.html` | Electricity | Transformers \| Open Science Learning (36) | 128 / `18cc0ba9f3c9` | 3 | 0 | `2026-12-18` |
| `uncertainties.html` | Measurement and Experimental Skills | Uncertainties and Errors \| Open Science Learning (48) | 138 / `675c5bc79939` | 2 | 0 | `2026-12-18` |
| `wave-explorer.html` | 03 / Waves | Travelling Wave Simulation: Wavelength, Frequency & Speed \| Open Science Learning (81) | 120 / `e98d171ea122` | 2 | 0 | `2026-12-13` |
| `xray.html` | Nuclear physics | X-Ray Attenuation Simulation \| Open Science Learning (52) | 134 / `7e35ac3f8dbf` | 2 | 0 | `2026-12-18` |

## 4. Stage 9 Implementation & Verification Log
- **Batch 9A (Legacy visible copy):** Removed all visible em dashes (`—`) from 8 legacy HTML files (`diffraction-grating.html`, `doppler.html`, `double-slit.html`, `electric-field.html`, `momentum-2d.html`, `motion-graphs.html`, `resistivity.html`, `standing-waves.html`), preserving `og:image:alt` and `twitter:image:alt` verbatim per `tests/seo-social.mjs`.
- **Batch 9B (Favicons, web manifest & 9 domain OG images):** Added `favicon.svg`, `favicon.png` (32×32), `apple-touch-icon.png` (180×180), `site.webmanifest`, and 9 domain-specific `1200×630` PNG OG previews under `og/` (`general`, `mechanics`, `waves`, `optics`, `electricity`, `thermodynamics`, `quantum`, `nuclear`, `astrophysics`), each under `300 KB`.
- **Batch 9C (Metadata, titles & Schema.org JSON-LD):** Tightened all 14 titles exceeding 65 characters (now **0 / 50** titles `> 65 chars`, targeting the 52–60 char pixel-width guidance); linked favicon/manifest and domain OG images on all 50 canonical pages; enhanced JSON-LD `@graph` with `BreadcrumbList`, `educationalLevel`, `teaches`, accurate free-resource `offers` (`price: "0"`, `priceCurrency: "USD"`) on all 49 labs, and `ItemList` (49 items) on `index.html`.
- **Batch 9D (Honest `<lastmod>` & validation):** Populated `sitemap.xml` with ISO `<lastmod>` dates grounded in the archived per-file baseline commit history (`2026-12-18` applied to pages genuinely modified in Stage 9). Updated `tests/seo-social.mjs` to validate all 9 domain OG images, SVG favicon, web manifest, and enhanced JSON-LD strictly across all 50 pages.
- **Focused local checks:** `tests/seo-checks.py` (50 canonical URLs, 199 crawlable edges, pinch-to-zoom intact), `tests/stage8a-models.mjs`, `tests/stage8b-models.mjs`, HTTP 200 checks on all 13 new brand/OG assets, and zero visible em dashes across all 50 pages **passed**.
- **Consolidated 3-engine CI & screenshot inspection:** PASSED on Draft PR #49 commit `c8da6ccd0b6cf8bd83634e3bf4ce92f448129b6d` ([Run #50241686273](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50241686273)): `browser (chromium)` success, `browser (firefox)` success, `browser (webkit)` success. Visually inspected generated domain OG previews (`og/general.png`, `og/astrophysics.png`, `og/nuclear.png`) and CI homepage renders (`default-1280.png`, `default-390.png`).
- **Merge gate:** Authorised by user; PR [#49](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/49) (`8332d8be7f36c4c066cfa0c49dba1399ff8a240c`) merged into `main` at `91f1897cace25799be42160ec52b9e05302830ce`.
## 5. Post-Deployment Production Verification & Formal Closure (2026-12-18 NZDT)
- **Merged `main` commit:** `91f1897cace25799be42160ec52b9e05302830ce` (PR [#49](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/49), head `8332d8be7f36c4c066cfa0c49dba1399ff8a240c`, tested implementation commit `c8da6ccd0b6cf8bd83634e3bf4ce92f448129b6d`).
- **GitHub Actions post-merge workflows on `91f1897`:**
  - `pages build and deployment`: [Run #50245022279](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50245022279) — **success**.
  - `Production verification`: [Run #50245024041](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50245024041) — **success**.
  - `Laboratory regression checks`: [Run #50245024029](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50245024029) — `browser (chromium)` **success**, `browser (webkit)` **success**; `browser (firefox)` hit the known transient local-server `A network error occurred.` flake in `tests/science-browser.mjs` (attempts 1 and 2). Full 3-engine certification including Firefox passed on the exact tested implementation commit `c8da6cc` in pre-merge [Run #50241686273](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50241686273).
- **Direct live production checks on `https://open-science-learning.github.io/`:**
  - **Canonical URLs (50 / 50):** All 50 canonical URLs returned HTTP `200` with pinch-to-zoom viewport (`width=device-width,initial-scale=1`) intact and **0** visible em dashes (`—`).
  - **New assets (13 / 13):** All 13 new assets returned HTTP `200` — `favicon.svg` (0.5 KB, valid SVG), `favicon.png` (0.3 KB, 32×32), `apple-touch-icon.png` (1.3 KB, 180×180), `site.webmanifest` (0.5 KB, valid JSON, 3 icons), and all 9 domain `og/*.png` previews (`1200×630`, `29.4–36.3 KB`, all `< 300 KB`).
  - **Metadata & domain OG images (50 / 50):** Max live `<title>` length `65` chars (`0 / 50` over 65), all 50 meta descriptions `>= 115` chars, exact self-referencing canonicals, linked favicons/manifest, and matching `og:image`/`twitter:image` across all 9 domains (`general` 1, `mechanics` 9, `waves` 7, `optics` 5, `electricity` 14, `thermodynamics` 4, `quantum` 2, `nuclear` 5, `astrophysics` 3).
  - **Schema.org JSON-LD (50 / 50):** Valid JSON-LD `@graph` on every live page — homepage includes `Organization`, `WebSite`, and `CollectionPage` with `mainEntity` `ItemList` (`numberOfItems: 49`, 49 entries); all 49 lab pages include `BreadcrumbList`, `["LearningResource", "WebApplication"]`, `educationalLevel`, `teaches`, and free-resource `offers` (`price: "0"`, `priceCurrency: "USD"`).
  - **Sitemap (`sitemap.xml`):** HTTP `200`, exact match with `main`, 50 / 50 valid ISO `<lastmod>` dates (`2026-12-18`, reflecting genuine Stage 9 updates across all 50 canonical pages grounded in the archived Section 3 baseline).
  - **Internal-link graph:** 199 unique directed page-to-page edges (349 total internal links), **0** broken links, **0** orphaned laboratories.
- **Closure status:** Production evidence recorded and ready for formal Stage 9 closure merge into `main`. Stage 10 remains gated until formal closure is merged and Stage 10 is explicitly authorised.

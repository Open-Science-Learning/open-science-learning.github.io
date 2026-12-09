# Stage 6A.1 scientific explanations audit

## 6A.1A — entry and architecture

- 2026-12-09 NZDT. SEO-7 formally closed the internal workstream. Google's observed sitemap fetch result remains an external qualification, with no verified indexing claim. The live sitemap returned HTTP 200 and matched the certified source SHA-256.
- Branch parent is post-SEO main `775a5aa32eb923a93851ae2cc5ba8500b1d98617`. Its two commits since certified production `cff32a8a4d5f26098f7438addba8db23e724f9c4` change only the SEO ledger and roadmap. Use the certified public payload as the immediate benchmark baseline and retain the historical reference. The open-pull-request query returned zero. The branch was created through the dedicated project account.
- Reference inspected from Word source and a local page render. The source uses 12-point Aptos body defaults, paragraph spacing, centered stacked fractions in Cambria Math, and a superscript in the field equation. The denominator contains Symbol-font π and ε glyphs, which vanished in the local PDF conversion. The intended expressions are V = q/(4πεr) and E = q/(4πεr²). The prose introduces potential before field and distinguishes signed scalar addition from directional vector addition. The pilot retains this teaching sequence and uses the site's typography.
- The pilot uses native HTML MathML. It supplies source-visible mathematical structure without runtime scripts, font requests or a build step. A locally hosted MathJax renderer would add a script and font bundle but offers a wider fallback and accessibility features. Pre-rendered KaTeX could eliminate browser-side rendering work, while adding generation tooling, styles and font assets. Plain HTML and image equations provide weaker mathematical structure. Verify native layout and accessibility with the actual browser matrix before general adoption.
- Architecture references are [MDN MathML](https://developer.mozilla.org/en-US/docs/Web/MathML), [NIST MathML implementation notes](https://dlmf.nist.gov/help/mathml), [KaTeX options](https://katex.org/docs/options) and [MathJax local hosting](https://docs.mathjax.org/en/latest/web/hosting.html).

## 6A.1B — electric field and potential pilot

- Existing section inspected. It compressed the signed scalar sum and signed axial field into one line and described zero charges, coincident sources, undefined values and graph ranges. It omitted definitions, the reference at infinity and the distinction between field magnitude and a signed component.
- Implemented original prose, native display fractions, a magnitude with vector notation, inline axial subscript, variable definitions and SI units, decay with distance, and contrasting midpoint cases. Checked against [OpenStax electric potential](https://openstax.org/books/physics/pages/18-4-electric-potential) and [OpenStax field and potential equations](https://openstax.org/books/physics/pages/18-key-equations).
- Independent checks by inspection. With zero at infinity, integrating the inverse-square radial field gives the inverse-distance potential. Coulomb constant units yield J/C for potential and N/C for field. At equal distances, opposite charges cancel potential while their fields point the same way. Equal positive charges double potential while their fields oppose. Both single-source quantities tend to zero at infinity and diverge in magnitude at a nonzero ideal point source. The lab models the vacuum constant, sums signed axial contributions, combines coincident charges and removes zeros before evaluating the singularity. No simulation defect identified in this review.
- Main certification and deployment pending. First incomplete implementation batch after pilot approval is 6A.1C. Stage 6A.0 defects S6-D01, S6-D02 and S6-D03 remain as recorded in the roadmap.

## Primary inventory

Each row is a published laboratory matched to the homepage catalogue and sitemap. Pending rows have no claimed editorial inspection, validation, implementation, commit, CI, screenshot inspection or certification. Add individual findings and evidence as each row progresses.

| Batch | Laboratory | Status |
| --- | --- | --- |
| 6A.1B | `electric-field.html` | Pilot approved on 2026-12-09 NZDT, certification pending |
| 6A.1C | `collisions.html` | Implemented, certification pending |
| 6A.1C | `energy.html` | Implemented, certification pending |
| 6A.1C | `forces.html` | Implemented, certification pending |
| 6A.1C | `moments.html` | Implemented, certification pending |
| 6A.1C | `momentum-2d.html` | Implemented, certification pending |
| 6A.1C | `motion-graphs.html` | Implemented, certification pending |
| 6A.1C | `projectile-motion.html` | Implemented, certification pending |
| 6A.1D | `acoustic-impedance.html` | Implemented, certification pending |
| 6A.1D | `damping.html` | Implemented, certification pending |
| 6A.1D | `doppler.html` | Implemented, certification pending |
| 6A.1D | `driven-resonance.html` | Implemented, certification pending |
| 6A.1D | `interference.html` | Implemented, certification pending |
| 6A.1D | `pendulum.html` | Implemented, certification pending |
| 6A.1D | `standing-waves.html` | Implemented, certification pending |
| 6A.1D | `wave-explorer.html` | Implemented, certification pending |
| 6A.1E | `diffraction-grating.html` | Implemented, certification pending |
| 6A.1E | `double-slit.html` | Implemented, certification pending |
| 6A.1E | `lenses.html` | Implemented, certification pending |
| 6A.1E | `polarization.html` | Implemented, certification pending |
| 6A.1E | `refraction.html` | Implemented, certification pending |
| 6A.1F | `ac-rlc.html` | Implemented, certification pending |
| 6A.1F | `bridge-rectifier.html` | Implemented, certification pending |
| 6A.1F | `capacitor-rc.html` | Implemented, certification pending |
| 6A.1F | `circuit-builder.html` | Implemented, certification pending |
| 6A.1F | `induction.html` | Implemented, certification pending |
| 6A.1F | `internal-resistance.html` | Implemented, certification pending |
| 6A.1F | `magnetic-force.html` | Implemented, certification pending |
| 6A.1F | `ohms-law.html` | Implemented, certification pending |
| 6A.1F | `potential-divider.html` | Implemented, certification pending |
| 6A.1F | `potentiometer.html` | Implemented, certification pending |
| 6A.1F | `resistivity.html` | Implemented, certification pending |
| 6A.1G | `first-law.html` | Implemented, certification pending |
| 6A.1G | `gas-laws.html` | Implemented, certification pending |
| 6A.1G | `rms-speed.html` | Implemented, certification pending |
| 6A.1H | `line-spectra.html` | Implemented, certification pending |
| 6A.1H | `nuclear-decay.html` | Implemented, certification pending |
| 6A.1H | `pet-scanning.html` | Implemented, certification pending |
| 6A.1H | `photoelectric.html` | Implemented, certification pending |
| 6A.1H | `radioactive-decay.html` | Implemented, certification pending |
| 6A.1H | `xray.html` | Implemented, certification pending |
| 6A.1I | `hubble-law.html` | Implemented, certification pending |
| 6A.1I | `stellar-radius.html` | Implemented, certification pending |

6A.1J covers cross-site evidence reconciliation, certification, integration and production deployment.

## Pilot verification checkpoint

- Local SEO suite passed all 44 pages, 168 static links and 13 negative fixtures. The direct scientific model suite passed 1,059 assertions.
- Firefox passed initial collapsed state, keyboard expansion and collapse, native MathML fraction geometry, no explanation overflow, graph presence and zero page exceptions at 1440 × 1000, 768 × 1024 and 390 × 844. All three complete expanded-section captures were individually inspected. The repository CI step adds an equivalent layout and interaction gate to the existing engine matrix.
- Full candidate CI, accessibility tree and assistive-technology checks, benchmark reconciliation and production certification are pending. Screenshots for each remaining browser/viewport pair require actual inspection. User approved the rendered pilot on 2026-12-09 NZDT. Pilot CI run 48207550631 was in progress at the start of the Mechanics batch.

## 6A.1C — Mechanics implementation

| Lab | Existing claim and change | Model alignment and independent check |
| --- | --- | --- |
| Collisions | Added signed momentum equation, restitution interpretation and energy limits to the existing one-dimensional model description. | Equal and opposite impulses conserve total linear momentum. Equal final velocities follow at zero restitution, and kinetic energy is conserved at unit restitution. Retained per-trial position scaling. |
| Energy | Added the total energy equation, units and interpretation of the ideal bounce. | Potential and kinetic energy have dimensions of joules. At floor level all mechanical energy is kinetic, and preserving speed at impact preserves the release height. |
| Forces | Expanded signed force addition and acceleration with the display equation and interpretation at zero net force. | Force divided by inertial mass gives acceleration. Zero net force keeps velocity constant. |
| Moments | Separated moment magnitude from sign convention and explained the visual tilt. | Force times perpendicular distance gives N·m. Opposing equal moments cancel. Retained the 30° cap and horizontal, weightless beam reference. |
| Motion graphs | Added slope interpretation, display equation and downward terminal-speed limit. | Drag has opposite sign to velocity, vanishes at the apex and balances gravity at the limiting downward speed. Retained illustrative drag coefficient and pre-impact endpoint. |
| Projectile motion | Added component position equations and complementary-angle comparison. | Differentiating recovers constant horizontal velocity and constant downward acceleration. Equal launch and landing heights yield a range proportional to sin(2θ). |
| Momentum in 2D | Added vector momentum equation and interpretation of zero total vertical momentum. | Equal and opposite centre-line impulses preserve both momentum components. Perfect restitution also preserves total kinetic energy. Retained the unbounded motion model. |

Mechanics uses the same native MathML markup as the pilot. Exact candidate CI and screenshot review pending. Mechanics candidate `293c98bc122fe14782e5fcbf3bd882757e19121c`; regression run 48208204265 was in progress when checked. Local source comparison confirmed only explanation markup changed in the seven pages. The local SEO suite, 1,059 direct model assertions and 57,584 standing-wave envelope cases passed.

## 6A.1D — Waves and oscillations implementation

| Lab | Existing claim and change | Independent check and model assumptions |
| --- | --- | --- |
| Acoustic impedance | Presented the reflection coefficient as a display equation and explained intensity, matching and the logarithmic graph. | Amplitude reflection squared is dimensionless. Equal impedances give zero reflection and complementary intensity fractions conserve energy at a lossless normal-incidence boundary. |
| Damping | Explained velocity-proportional resistance and the three damping regimes. | Opposing force removes energy at a rate proportional to speed squared. The characteristic roots bracket critical damping at a repeated real root, consistent with the rest-release model. |
| Doppler | Explained the separate effects of source and listener motion using front spacing and encounter speed. | Distance per time divided by distance yields frequency. Stationary objects recover the emitted frequency. The model uses one axis and a constant sound speed of 343 m/s. |
| Driven resonance | Typeset steady response and defined normalisation, frequency ratio, damping and phase. | The model tends to the static response at zero frequency, has quadrature at the natural frequency with damping and falls at high frequency. The amplitude and input are schematic. |
| Interference | Set out signed displacement addition and phase-dependent cancellation. | Equal and opposite displacements sum to zero without changing the component waves. Kept the common wavelength and 1 Hz frequency. |
| Pendulum | Typeset the small-angle formula and explained length scaling and the fixed amplitude. | The units reduce to seconds and quadrupling length doubles period. The model uses a 15° release and ideal small-angle period. |
| Standing waves | Explained reflection and mode spacing, preserving the driven-boundary qualification. | Half-wavelength fits for like ends and odd-quarter fits for mixed ends give frequencies in Hz. Kept the displacement, slope and damping specifications. |
| Wave explorer | Explained crest motion, wavelength and frequency using the wave-speed relationship. | The product is in m/s. Fixed speed forces reciprocal frequency and wavelength. Amplitude is fixed at 0.5 m. |

Mechanics and waves references include [OpenStax University Physics Volume 1](https://openstax.org/books/university-physics-volume-1/pages/1-introduction), particularly its chapters on motion, collisions, oscillations, waves and sound. The existing CI matrix now checks and captures all implemented sections. Individual visual review, complete accessibility checks and full candidate certification remain pending. The next primary implementation batch is 6A.1E.

## 6A.1E — Optics implementation

| Lab | Existing claim and change | Independent check and model assumptions |
| --- | --- | --- |
| Diffraction grating | Explained path difference, order indexing and the two angular views. | The path difference is a length. The sine domain bounds observable orders and gives symmetric positions, including grazing endpoints. Intensity and width are unspecified. |
| Double slit | Separated interference fringes and finite-width envelope with typeset intensity and phase terms. | Both phases are dimensionless. The small-angle limit recovers the stated fringe spacing and the centre tends to unit relative intensity. Kept the Fraunhofer model. |
| Lenses | Defined the sign convention and described real, virtual and focal-point cases. | Each term has inverse-length units. At object distance equal to converging focal length the image is at infinity in the paraxial model. |
| Polarisation | Explained the amplitude projection and squared intensity response for successive axes. | Uniform incident orientations give mean squared cosine one half. Parallel and crossed axes give the unit and zero intensity limits. The diagram and source-relative percentages are preserved. |
| Refraction | Added equation and critical-angle displays with direction and normal conventions. | The sine relation is dimensionless. Normal incidence leaves direction unchanged. A lower transmitted index gives a critical angle where the right-hand sine reaches unity. |

Next primary implementation batch is 6A.1F. Optics candidate CI and individual screenshot evidence are pending.

## 6A.1F — Electricity and magnetism implementation

| Lab | Existing claim and change | Independent check and model assumptions |
| --- | --- | --- |
| Series AC RLC | Organised RMS quantities, impedance, out-of-phase voltages and scope controls. | Reactances and impedance have units of ohms, current is voltage divided by impedance, and equal reactances cancel. Retained ideal steady state and separate fixed axes. |
| Bridge rectifier | Explained alternate conduction paths and the output threshold with a display equation. | Two drops subtract 1.4 V, with zero output below the threshold. Symmetry gives two pulses per input period when threshold is exceeded. S6-D02 graph rendering remains open. |
| RC capacitor | Unified charging and discharging around the initial and asymptotic voltages. | The exponential is dimensionless because Ω·F equals seconds. Initial, one-time-constant and long-time cases recover the stated behaviour. |
| Circuit builder | Explained junction conservation, voltage difference, battery polarity and meter loading. | Node currents sum to zero in steady state, and meter resistances agree with the existing explanation and solver. |
| Induction | Explained Faraday’s law, the sign, Gaussian coupling and the physical meaning of the controls. | The derivative has units Wb/s. It vanishes at the maximum flux and when the magnet stops. Retained 0.5 m width and 1 mWb calibration. |
| Magnetic force | Distinguished force magnitude, direction, reaction load and tare offset. | T·A·m reduces to newtons. Zero-angle and current reversal agree with the force projection. Retained uniform field and independent wire support. |
| Internal resistance | Explained open-circuit intercept, current and terminal voltage slope. | I·r is a voltage. The open-circuit and zero-internal-resistance limits recover the source voltage. |
| Ohm’s law | Presented the current relation with units and proportionality. | V/Ω gives amperes. At fixed resistance the current–voltage relation is linear through zero. |
| Potential divider | Explained the unloaded ratio, sensor position and trends. | Output across the lower component follows the common-current voltage drop. Equal resistances give half the supply. Sensor curves remain illustrative. |
| Potentiometer | Explained the uniform wire gradient, off-null sign and zero-current balance. | The length ratio is dimensionless, and zero branch current equates the opposing voltages. Retained branch resistance, scale and cell convention. |
| Resistivity | Connected wire geometry with material properties and meter assumptions. | Ω·m multiplied by metres per square metre gives ohms. Doubling diameter quarters the resistance at fixed length. |

Pilot and Mechanics regression runs were cancelled by subsequent draft-branch updates under the existing concurrency settings. Waves candidate `6668b4cefffe7ab608e16f73352a18f2d32f8fce` triggered regression 48208442988; Optics candidate was `4a4b8053278666494bc55f039bdfa90bcb5c024d`. The Electricity and Magnetism candidate is `600760c24b38e2e3b1ddf8f503284332b8f469ef`. The growing full candidate requires final exact-revision verification and individual screenshot review. Next primary batch is 6A.1G.

## 6A.1G — Thermal physics implementation

| Lab | Existing claim and change | Independent check and model assumptions |
| --- | --- | --- |
| First law | Explained heat and work sign conventions by contrasting adiabatic volume changes and isochoric heat transfer. | Q and W have units of joules. An adiabatic expansion has positive work and negative internal energy change. At fixed volume boundary work vanishes. Retained the 0.2 mol monatomic model. S6-D01 readout discrepancy remains open and the text makes no claim that the exact-value input matches the plot. |
| Gas laws | Set out pressure, volume and temperature relationships and distinguished the ideal-gas calculation from animated particles. | Pa·m³ and nRT both yield joules. The fixed-volume and fixed-temperature limits recover the stated proportionalities. |
| RMS speed | Defined the RMS operation and distinguished it from the modal speed. | The ratio 3RT/M has units m²/s². The Maxwell speed peak is sqrt(2RT/M), below the displayed RMS characteristic speed. The particles are illustrative. |

## 6A.1H — Modern and nuclear physics implementation

| Lab | Existing claim and change | Independent check and model assumptions |
| --- | --- | --- |
| Line spectra | Typeset bound levels and positive photon energy, and explained series, dispersion and the model’s omission of line strengths. | Bound energies approach zero below it, and energy differences equal hf and hc/λ with common units. Shorter wavelengths correspond to larger energy gaps. |
| Photoelectric effect | Distinguished photon energy, arrival rate, electron kinetic energy and the retarding-current model. | At threshold the maximum energy tends to zero. At fixed intensity photon flux varies inversely with photon energy. A uniform axial energy distribution gives a linear retarding-current characteristic. Preserved calibration and representative geometry. |
| Nuclear decay | Presented both beta channels at nucleon level, described the weak interaction and distinguished gamma de-excitation. | Both beta channels conserve net electric charge and lepton number with the stated neutrino species. Beta plus requires an energetically allowed nuclear transition. Alpha changes mass number by four and atomic number by two. |
| PET scanning | Explained coincidence lines, photon energy and the ideal at-rest approximation. | Momentum conservation gives opposite photon directions at rest, and two photons share the 1.022 MeV rest energy. Retained discretised detectors and 160-line display. |
| Radioactive decay | Typeset the expected count and separated ensemble expectation from realised counts. | The exponent is dimensionless. At zero time and after one half-life the expectation is the initial count and half that count. |
| X-ray attenuation | Explained the exponential decrease and contrast between a single coefficient and a polychromatic spectrum. | Reciprocal-length coefficient times thickness is dimensionless. At zero thickness transmission is unity and decreases for positive attenuation. Retained normal incidence and omitted reflection. |

## 6A.1I — Astrophysics implementation

| Lab | Existing claim and change | Independent check and model assumptions |
| --- | --- | --- |
| Hubble law | Defined Hubble units, the low-redshift approximation and the displayed peculiar-velocity scatter. | Distance cancels the megaparsec denominator. With no peculiar velocity the model points follow the selected relation. The line is set by the input rather than estimated from measurements. |
| Stellar radius | Separated wavelength-peak scaling from the luminosity–area relation and explained graph normalisation and radius scale. | Wien's constant divided by temperature yields a length. Surface area times radiated flux yields watts. The fixed-temperature and fixed-luminosity limits follow directly. |

## 6A.1J — integration gate

All 43 catalogue entries have an implementation candidate. CI now enumerates the catalogue itself, checks the count and uniqueness, verifies native math geometry and keyboard toggles, and uploads full expanded captures per engine. Exact-revision CI, 387 individual screenshot reviews, expanded accessibility, benchmark reconciliation and production deployment remain open. The two pre-existing Stage 6A.0 observations remain unclosed.

The first full-catalogue local SEO run detected two contextual links inside the old explanation markup. Both exact anchors have been restored to the new sections. The new screenshot runner restricts all browser requests to the configured first-party test origin, including the catalogue visit, and disables service workers.

Additional references: [OpenStax University Physics Volume 2](https://openstax.org/books/university-physics-volume-2/pages/index) for thermodynamics and circuits, [OpenStax Photoelectric Effect](https://openstax.org/books/university-physics-volume-3/pages/6-2-photoelectric-effect) and [OpenStax Astronomy constants](https://openstax.org/books/astronomy/pages/e-some-useful-constants-for-astronomy).

The full-catalogue source candidate is `6cc2f7d9f1aee7c2f66cfdcd7f46dd4da5b23992`, with regression run 48209082023 in progress at the last check. The corrected SEO HTTP suite passed all 44 pages, 168 crawlable links and 13 negative fixtures. Direct scientific model assertions passed locally. Paired performance and stability workflows use certified SEO-6 production `cff32a8a4d5f26098f7438addba8db23e724f9c4` for this stage and retain the Stage 4 reference for historical branches. Added initial layout-shift sampling and ten measured expand/collapse cycles with settled DOM and Chromium memory metrics. These additions require exact-candidate artifact verification.

The local first-party-only Firefox run passed 129 viewport checks across all 43 labs and captured each expanded panel. Native-resolution inspection on this full content revision is complete for the five mobile captures listed below. The three previously reviewed Firefox pilot views still apply because the pilot section and its shared styles have identical bytes. Progress below supersedes this initial checkpoint. Remaining visual files require individual review.

| Captured file | SHA-256 | Inspection |
| --- | --- | --- |
| `firefox-390-ac-rlc.png` | `6c068d56e43d42eb5581852f1508ea2a9d8c06d8823c5bfd2df509916ecf16e7` | Complete, no clipping or missing content observed |
| `firefox-390-double-slit.png` | `dfc6ab3a7f045ea9a9a85141da7ac30b5cc35c15a2c71341466eefa4ddba6189` | Complete, no clipping or missing content observed |
| `firefox-390-line-spectra.png` | `7afa14902c5c4622d83b68e19405fd3e8b7bd78789de207ab656ab733bc52ea6` | Complete, no clipping or missing content observed |
| `firefox-390-nuclear-decay.png` | `90cdb6abcd5cec1849865dc31b5bb3388ea3135d48083dbd337a342e6c09b7d0` | Complete, no clipping or missing content observed |
| `firefox-390-standing-waves.png` | `458972ce153130a18c3e56500b89fa6dc0be82326e1947274fc42a7f7cacd7f8` | Complete, no clipping or missing content observed |

### Exact-candidate regression findings and visual checkpoint

Revision `ec49a5eb0b7e3e31e8b18ca7f92fc86a2576a641` launched regression 48209371406, paired performance 48209365363 and paired stability 48209365366. The regression reached and passed the SEO step on all engines. The new explanation check flagged mobile capacitor overflow on CI Firefox and a rendered-equation geometry check on Internal Resistance in Chromium and WebKit. The old check used a fixed ink-box height. The revised check enforces font size, visible geometry and horizontal containment independently, reports all layout failures, and retains evidence on failure. The capacitor equation now uses the defined time-constant symbol τ to shorten the exponent. The existing regression checks run before the new explanation check.

On the pre-correction content, all 43 Firefox desktop views, 11 tablet views (the approved pilot and the first ten other alphabetical lab names from AC RLC through Double Slit), and six mobile views (the approved pilot and the five entries above) were individually viewed. The three capacitor captures must be refreshed after the equation change, including the previously pending mobile view. Continue with the first unread unchanged Firefox tablet file, `firefox-768-driven-resonance.png`. Firefox exposed the three pilot expressions with math roles in its accessibility snapshot. Screen-reader behaviour and other engines remain pending.

### Firefox visual review complete

Content candidate `50c3f2b2420e4a952c4a9d64ecd0bd49b58425c7` passed the local Firefox recheck of Capacitor RC and Internal Resistance at all three viewport sizes. All 129 Firefox expanded-section views are individually inspected at native resolution. The updated evidence archive contains the 387-row inventory, per-image digests and the three revised capacitor captures. Chromium and WebKit individual inspection begins with their first available captured file. This checkpoint does not count candidate automated captures as inspected.

An independent source comparison found all 43 lab pages byte-identical outside their optional science explanations, with 58,590 additional raw HTML bytes across the catalogue. Direct production HTTP checks returned all 59 exact assets of certified SEO-6. Main still pointed to the SEO-7 ledger revision.

The post-SEO Motion Graphs benchmark fixture must start at 0.25× for both revisions, as confirmed by directly reading the initial Firefox control output on both worktrees. The expectation of 1× now applies only to the historical Stage 4 baseline. The correction changes the stability fixture and leaves served assets identical. Superseded runs for the response to the capacitor overflow were regression 48209766698, paired performance 48209761095 and paired stability 48209761110.

### First-person editorial revision — 2026-12-09 NZDT

At the user's direction, revised all 43 sections so the explanation uses the first-person plural for reasoning, calculation and observation. Kept direct statements of physics where they read naturally. Removed second-person address and direct instructions from the explanations. Source checks confirmed all 43 contain first-person plural language and no second-person pronouns or the audited direct imperatives. MathML, contextual links and all bytes outside the explanation bodies match the previous candidate. The earlier Firefox review is historical because prose reflow can affect the captures. New revision requires fresh visual evidence.

The first-person revision `14b0486cded56efce1d5afd21f69d341f0a190c4` passed Chromium regression, paired performance, and all nine paired stability jobs. Firefox and WebKit flagged overflow at 390 px on Doppler Effect and Standing Waves. The candidate uses compact symbols with definitions in prose for Doppler and places the endpoint descriptions outside the Standing Waves display equations. Existing layout assertions are retained. Rerun regression and benchmarks on the updated revision, and inspect the resulting captures before integration.

### Benchmark reconciliation and visual defect — revision 7a524f1

Independently verified all 13 artifact ZIP digests and CRCs, both exact revision identifiers in all ten benchmark reports, and all 387 PNG digests against the three capture inventories. The pair is certified post-SEO `cff32a8a4d5f26098f7438addba8db23e724f9c4` and candidate `7a524f130bc621f9e9cb3374b32e706d44fabb2c`. Recomputed all 1,332 transfer totals and the ordinary performance and stability summaries from the raw rows.

| Mean metric | Baseline | Candidate |
| --- | ---: | ---: |
| Cold load, ms | 31.205 | 31.208 |
| Cold readiness, ms | 72.836 | 73.103 |
| Cold transfer, bytes | 30,170 | 31,820 |
| Cold script, ms | 4.832 | 4.919 |
| Cold load layout shift | 0.0276 | 0.0270 |
| Warm load, ms | 17.423 | 17.275 |
| Warm transfer, bytes | 12,129 | 13,504 |
| Outlier workload load, ms | 33.371 | 33.375 |
| Outlier workload readiness, ms | 75.567 | 76.873 |

The cold, warm and outlier workloads contain 516, 516 and 300 observations, respectively. Transfer increases are 5.5% cold and 11.3% warm, with different cache conditions and no observed material load-time change. Across 564 animation windows, both revisions show a 16.7 ms median frame interval, zero intervals above 50 ms and zero recorded long tasks.

Nine stability reports contain 516 ordinary sessions, 172,800 control operations, 5,160 explanation expand/collapse pairs, 96 interaction follow-ups and 48 Chromium retention sessions. Median expansion and collapse each remained 33.3 ms in Chromium, 33.0 ms in Firefox and 32.0 ms in WebKit. Chromium post-toggle document and listener counts were unchanged. Median post-toggle heap increases were 66,076 and 66,984 bytes. The maximum DOM increase was 18 nodes on both revisions. Each targeted retention session kept one document, and median settled heap growth differences by shard ranged from −36,320 to +31,808 bytes. Firefox and WebKit do not expose the Chromium memory counters. The measurements support the performance of this revision under the workloads sampled.

Individual visual checkpoint for this revision: 23 of 387 inspected, 18 acceptable and five with ambiguous Chromium radical grouping. Inspected both Doppler Effect and Standing Waves at all nine engine/size combinations each, plus Chromium mobile AC RLC, RMS Speed, Pendulum, Motion Graphs and Driven Resonance. Both prior overflow fixes work in the captures. Chromium shows the radical for stacked-fraction radicands at numerator height in Standing Waves (all three sizes), RMS Speed (mobile) and Pendulum (mobile). The other three square-root panels were checked at Chromium mobile and did not show the ambiguity. The follow-up explicitly groups the ratio inside each affected radical, retaining the equations' meaning. Carry forward inspected files only where capture hashes match. Complete the remaining individual visual review and reconcile the new revision's benchmarks before integration.

### Exact-revision evidence for fac67d3

All 13 artifact ZIP SHA-256 digests and CRCs passed, and all 387 screenshot PNG hashes matched the CI inventories. The ten benchmark reports identify candidate `fac67d3515ab2b36bd40b4a5be65bb6d61ca50ca` and certified post-SEO baseline `cff32a8a4d5f26098f7438addba8db23e724f9c4`. Recomputed the 1,332 resource transfer totals, 86 cold per-lab/viewport summaries, 60 outlier distributions, 36 animation summaries, 12 warm-session totals and ordinary stability checkpoint summaries. Two FCP readings were unavailable (one cold candidate, one warm baseline); each affected mean uses 257 observations.

| Mean metric | Baseline | Candidate |
| --- | ---: | ---: |
| Cold load, ms | 34.378 | 35.664 |
| Cold readiness, ms | 80.830 | 82.838 |
| Cold transfer, bytes | 30,170 | 31,822 |
| Cold script, ms | 5.295 | 5.350 |
| Cold load layout shift | 0.0140 | 0.0212 |
| Warm load, ms | 18.636 | 18.905 |
| Warm transfer, bytes | 12,129 | 13,506 |
| Outlier workload load, ms | 35.742 | 35.780 |
| Outlier workload readiness, ms | 81.385 | 81.850 |

Across 564 animation windows both revisions had a 16.7 ms median, 16.8 ms maximum, zero frames over 50 ms and zero recorded long tasks. The nine stability reports contain 516 sessions, 172,800 control operations, 5,160 expand/collapse pairs, 96 interaction follow-ups and 48 targeted retention sessions. Median expansion and collapse remained 33.3 ms in Chromium, 33.0 ms in Firefox and 32.0 ms in WebKit. Chromium post-toggle median heap growth was 69,004 bytes on both revisions, with no change in document or listener counts and the same maximum of 18 extra DOM nodes. Targeted median heap-growth differences ranged from −2,276 to +284 bytes by shard. These are workload observations; the cold timing and layout-shift increases are reported explicitly.

Visual checkpoint **48/387 accepted** for this content revision, with 339 pending. Individually inspected all 27 fresh Pendulum, RMS Speed and Standing Waves captures and all nine Electric Field captures, covering all three engines and viewport sizes. The three square-root ratios are visually grouped as intended. Carried forward nine Doppler captures and the Chromium 390 px AC RLC, Motion Graphs and Driven Resonance captures by exact PNG digest. Exactly 120 captures per engine match the preceding candidate, but only the twelve previously inspected files listed here inherit a pass. No older Firefox review archive PNG matched the current capture by name and digest. Resume at `chromium-1440-ac-rlc.png` in engine, width-descending, alphabetical-lab order, skipping the 48 accepted files. Regression run 48228337293 contains the capture inventories. Visual certification and integration remain open.

### Visual checkpoint — Chromium desktop complete

For content revision `fac67d3515ab2b36bd40b4a5be65bb6d61ca50ca`, individually inspected the remaining 38 Chromium 1440 × 1000 captures from the regression inventory. All 43 Chromium desktop captures are accepted, counting five already accepted in the preceding checkpoint. Display equations and text are readable and complete. In Chromium the parentheses around stacked ratios in Acoustic Impedance, Double Slit and Refraction are shorter than the fractions, but their placement and the superscripts or function delimiters keep the grouping clear in the inspected desktop views.

Cumulative checkpoint **86/387 accepted, 301 pending**. Accepted files are every Chromium desktop capture; all nine engine/viewport combinations for each of Doppler, Electric Field, Pendulum, RMS Speed and Standing Waves; and Chromium mobile AC RLC, Driven Resonance and Motion Graphs. These sets overlap by five files. Resume at `chromium-768-ac-rlc.png`. Benchmark reconciliation for this content revision is complete. Visual certification remains open.

### Visual checkpoint — Chromium tablet in progress

Individually inspected 21 additional native-resolution Chromium 768 px captures from regression run 48228337293 for content revision `fac67d3515ab2b36bd40b4a5be65bb6d61ca50ca`: AC RLC, Acoustic Impedance, Bridge Rectifier, Capacitor RC, Circuit Builder, Collisions, Damping, Diffraction Grating, Double Slit, Driven Resonance, Energy, First Law, Forces, Gas Laws, Hubble Law, Induction, Interference, Internal Resistance, Lenses, Line Spectra and Moments. All 21 are accepted. The expanded explanations are complete and readable. The short parentheses around stacked ratios in Acoustic Impedance and Double Slit leave the intended grouping readable.

Cumulative checkpoint **107/387 accepted, 280 pending**. Continue with the first outstanding Chromium tablet capture in alphabetical lab order, skipping the previously accepted captures listed above. Visual certification remains open.

### Visual checkpoint — Chromium complete

Individually inspected and accepted the remaining 17 Chromium tablet and 35 Chromium mobile captures at native resolution for content revision `fac67d3515ab2b36bd40b4a5be65bb6d61ca50ca` (regression run 48228337293). All 129 Chromium captures now pass. Expanded panels, including mobile explanations taller than the viewport, are complete and readable. Short parentheses around the stacked ratios in Acoustic Impedance, Double Slit and Refraction remain readable at tablet and mobile widths.

Cumulative checkpoint **159/387 accepted, 228 pending**. Resume at Firefox desktop AC RLC and skip Doppler, Electric Field, Pendulum, RMS Speed and Standing Waves across each remaining engine and viewport because those files are already accepted. Visual certification remains open.

### Visual checkpoint — Firefox desktop in progress

Individually inspected and accepted 12 additional native-resolution Firefox desktop captures for the same revision: AC RLC, Acoustic Impedance, Bridge Rectifier, Capacitor RC, Circuit Builder, Collisions, Damping, Diffraction Grating, Double Slit, Driven Resonance, Energy and First Law. No clipping or missing content observed. In Driven Resonance, the period following the inline natural-frequency symbol wraps to the start of the next line. The symbol and punctuation are fully visible.

Cumulative checkpoint **171/387 accepted, 216 pending**. Resume at `firefox-1440-forces.png` in the existing review order.

### Visual checkpoint — Firefox desktop complete

Individually inspected and accepted the remaining 26 Firefox desktop screenshots at native resolution for content revision `fac67d3515ab2b36bd40b4a5be65bb6d61ca50ca` (regression run 48228337293). The reviewed range runs from Forces through X-ray Attenuation, skipping the already accepted labs. All 43 Firefox desktop captures are accepted. Equations, paragraph spacing and the end of each explanation were visible. Vector arrows in Momentum 2D, both beta-decay equations in Nuclear Decay, and the grouped fraction in Refraction were legible.

Cumulative checkpoint **197/387 accepted, 190 pending**. Resume at `firefox-768-ac-rlc.png` and skip the five laboratories already accepted across all engines and widths.

### Visual checkpoint — Firefox tablet complete

Individually inspected and accepted all 38 previously outstanding Firefox 768 px captures at native resolution for content revision `fac67d3515ab2b36bd40b4a5be65bb6d61ca50ca` (regression run 48228337293). With the five prior acceptances, all 43 Firefox tablet captures pass. The expanded panels show complete prose and legible equations. The AC RLC and Driven Resonance radicals, Double Slit and Refraction fraction grouping, Momentum 2D vector arrows and full Line Spectra explanation were visible.

Cumulative checkpoint **235/387 accepted, 152 pending**. Resume at `firefox-390-ac-rlc.png`, skipping the five laboratories previously accepted across all engines and widths.

### Visual checkpoint — Firefox complete

Individually inspected and accepted the 38 outstanding Firefox 390 px captures at native resolution for content revision `fac67d3515ab2b36bd40b4a5be65bb6d61ca50ca` (regression run 48228337293). All 129 Firefox screenshots now pass. The narrow panels retained complete text and equations, including the wide Capacitor RC and Collisions displays, the Driven Resonance radical, and the final paragraphs of Line Spectra and Photoelectric Effect. The reciprocal units in Gas Laws wrap after the slash, with both parts visible and readable.

Cumulative checkpoint **273/387 accepted, 114 pending**. Resume at `webkit-1440-ac-rlc.png`, skipping the five labs previously accepted across all engines and widths.

### Visual checkpoint — WebKit desktop inspected

Individually inspected the remaining 38 WebKit desktop screenshots at native resolution for content revision `fac67d3515ab2b36bd40b4a5be65bb6d61ca50ca` (regression run 48228337293). Accepted 37. The terminal punctuation after the inline natural-frequency symbol in Driven Resonance wraps to the next line, as on Firefox desktop.

Withheld acceptance for `webkit-1440-nuclear-decay.png`. The beta-minus equation displays the electron antineutrino without a visible overbar, making its symbol look like the electron neutrino in the beta-plus equation. The adjacent prose identifies the particles correctly. This is a mathematical presentation finding. Inspect the two remaining WebKit sizes for the same symptom and verify a correction before visual certification.

Cumulative checkpoint **311/387 individually inspected, 310 accepted, one flagged and 76 pending**. Resume at `webkit-768-ac-rlc.png`, skipping the five labs previously accepted across all engines and widths.

### Visual review complete — certification pending

Individually inspected the final 76 WebKit tablet and mobile screenshots at native resolution for content revision `fac67d3515ab2b36bd40b4a5be65bb6d61ca50ca` (regression run 48228337293). Accepted 74. The 768 px and 390 px Nuclear Decay captures reproduce the missing antineutrino overbar observed at 1440 px. The rest of the reviewed panels retained readable equation grouping and complete text, including the long mobile Line Spectra and Photoelectric Effect explanations.

**387/387 inspected, 384 accepted, three flagged, zero unreviewed.** Chromium and Firefox each have 129 accepted captures. WebKit has 126 accepted captures and three flagged Nuclear Decay captures (`webkit-1440-nuclear-decay.png`, `webkit-768-nuclear-decay.png`, `webkit-390-nuclear-decay.png`). The three captures represent one mathematical rendering defect. Visual certification remains open until a corrected revision is verified. Preserve earlier passes where replacement captures match by digest.

### Qualified pre-integration disposition

The project owner approved deferral of the WebKit Nuclear Decay overbar defect to the next stage. The roadmap records the open defect. The 387 individual visual outcomes remain 384 accepted and three flagged. Content revision `fac67d3515ab2b36bd40b4a5be65bb6d61ca50ca` is the basis for the completed browser and benchmark evidence. The candidate was compared against current main `775a5aa32eb923a93851ae2cc5ba8500b1d98617` and contained it in its ancestry. All changes since the tested content revision are audit and roadmap documentation. Production verification and formal closure follow integration.

### Production deployment verified — post-integration checks pending

PR #13 merged on 2026-12-09 NZDT at `743acf251c92a23982af51725e4b3161f08306d2`. The compare against the reviewed revision showed only audit and roadmap differences. Pages run 48238881832 completed successfully. Production verification run 48238882271 passed for this exact merge revision. Independently checked artifact 16254305524 against its published ZIP SHA-256 and reconciled all 59 HTTP 200 responses and SHA-256 asset matches in the report. Opened the live Electric Field explanation and confirmed the first-person prose and three rendered MathML equations.

Post-merge runs to reconcile before closure: regression 48238882235, paired performance 48238882352, and paired stability 48238882280. All were active at this checkpoint. The roadmap carries the user-approved WebKit Nuclear Decay notation deferral forward. Classroom evaluation has not commenced.

### Stage 6A.1 formally closed — 2026-12-09 NZDT

Certified production content revision: `743acf251c92a23982af51725e4b3161f08306d2`. All three post-merge browser regression jobs (48238882235), paired performance (48238882352) and all nine paired stability jobs (48238882280) passed. Pages deployment, 59 HTTP and asset-hash matches, and the live expanded pilot are recorded above. The visual review covers all 387 captures, with 384 accepted and three instances of the same explicitly deferred WebKit notation defect.

Verified SHA-256 and ZIP integrity for all ten post-merge benchmark archives and confirmed the baseline `cff32a8a4d5f26098f7438addba8db23e724f9c4` and production revision in each raw report. Recomputed all 1,332 sample transfer totals from resource rows. Mean cold transfer rose from 30,170 to 31,822 B and mean warm transfer from 12,129 to 13,506 B. Cold load was 33.14 to 32.90 ms, readiness 76.25 to 76.56 ms, script time 5.22 to 5.20 ms, and layout shift 0.0245 to 0.0256. Warm load was 17.98 to 17.80 ms and readiness 62.99 to 62.60 ms. Median sample p95 animation frame time was 16.70 ms for both revisions. Across 516 ordinary stability samples, recomputed expansion and collapse distributions from 5,160 cycles. Medians were unchanged at 33.3 ms on Chromium, 33 ms on Firefox and 32 ms on WebKit. Chromium median heap growth across the ordinary interaction rounds was 173,944 to 173,216 B with zero document or listener growth. Firefox and WebKit did not report those counters. The three ordinary reports and six targeted shards contain 144 follow-up samples.

Stage 6A.0 retains the WebKit notation defect and earlier first-law and bridge-rectifier findings. Before classroom trials, review laboratory card ordering across desktop and mobile. Start with Electric Field and Potential, where the charge-position diagram and the graphs should be adjacent and vertically stacked so we can connect changes in charge position directly to changes in the plots. Review the positioning of related controls, diagrams and graphs across the catalogue. This is a follow-up entry for Stage 6A.0. Classroom evaluation awaits authorisation.


### Stage 6A.0 deferred requirement — pedagogical visualisation and spatial coherence (revised 2026-12-09 NZDT)
User-authorized documentation only; supersedes the earlier Electric Field and Potential adjacency-only proposal. Do not commence 6A.0 until separately authorized. In electric-field.html, replace the separate charge-position diagram with two vertically stacked field-versus-position and potential-versus-position graphs, each showing both draggable charge markers directly on its horizontal spatial axis. Use one shared physical state: moving either charge on either graph synchronously updates its counterpart and both curves; preserve charge identities, signs, magnitudes, existing valid controls and aligned spatial ranges. Markers indicate source positions, not zero field/potential values; handle point-charge singularities and signed field conventions scientifically, without misleading interpolation. Verify touch, pointer, keyboard/exact controls, reset, resizing, cross-graph synchronization and independent numerical references. Review all 43 laboratories individually for intuitive scientific visualisations, direct manipulation, synchronized representations, meaningful spatial alignment, related card/control/readout grouping, redundant diagrams, cause-effect feedback, scrolling and responsive pedagogical coherence. Propose and justify changes per laboratory, not a universal layout; preserve optional explanations, SEO, anonymity and existing scientific safeguards. Record per-lab findings, actual visual evidence across Chromium/Firefox/WebKit and desktop/tablet/mobile, numerical validation and relevant performance/stability and production certification. Preserve all existing 6A.0 defects, including Nuclear Decay WebKit notation. No implementation or branch creation authorized by this entry.

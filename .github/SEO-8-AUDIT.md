# SEO-8 evidence-based keyword research and optimisation

Research checkpoint 2026-12-13 NZDT. Production baseline [`a65effa9ca797a397fa9abf747136d2a3d32c48e`](https://github.com/Open-Science-Learning/open-science-learning.github.io/commit/a65effa9ca797a397fa9abf747136d2a3d32c48e).

## Decision

The project owner approved P1 and P2 in a single pass, including catalogue aliases and heading semantics. The nine Keep entries retain their page-specific SEO copy. The inventory below preserves the original proposals for traceability. Integration requires authorisation after certification.

## Baseline and completion criteria

| Batch | Evidence and status |
| --- | --- |
| SEO-8A | Complete. Individually retrieved and examined 44 HTML pages from the pinned source revision. All 44 production requests returned HTTP 200 and matched the Git blob hashes. Catalogue links and the sitemap were reconciled against the inventory. See [source inventory and research observations](SEO-8-INVENTORY.json) for the complete heading hierarchy, introductory text, explanation extracts, literal internal anchors and destinations, structured data, controls, source hashes and distinct targeting inference. |
| SEO-8B | Complete to the qualitative evidence standard. Used a topic-specific web search for each page, expanded sparse results with focused searches, reviewed curriculum sources and retrieved 62 English autocomplete responses across seven market hints. The inventory records seeds, references, status and exact returned suggestions. |
| SEO-8C | Complete. The 44 recommendations below cover eight domains and the catalogue. Each includes an audience, intent, related and long-tail terms, evidence, qualitative confidence and overlap assessment. |
| SEO-8D | Complete. Page proposals are prioritised and provide copy or a scoped change. See the heading semantics option and metadata consistency requirements below. The project owner approved P1 and P2 together. |
| SEO-8E | Implemented together on `seo/seo-8-keyword-optimisation` from `a6b1d42acbb3593bcc2dd94134fe25cb9883f305`. See the implementation record below. |
| SEO-8F | Pending implementation and integration authorisation. Verify mapped copy, raw and rendered SEO data, canonicals, schema, crawlability, links and sitemap integrity across 44 pages. Run scientific and three-engine regression, relevant baseline comparisons, inspect native screenshots for visible changes and reconcile CI artifacts before requesting integration. Check Pages deployment and live bytes afterwards. |

Production verifier [48981632552](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/48981632552) passed. Paired performance and stability workflows [48981632316](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/48981632316) and [48981632353](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/48981632353) recorded success. This audit did not reconcile their benchmark artifacts. Regression [48981632308](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/48981632308) failed in Chromium, Firefox and WebKit. The retrieved logs for jobs 150655619989, 150655620242 and 150655620149 show the same targeted browser assertion on the eight homepage disclosure states. The second state was open where the expected state was closed. Record this as an existing baseline qualification. Identify the test state that caused it and reverify on the implementation baseline before certification.

## Research and confidence

- **Observed on-site** means exact deployed source or the cited production workflow. Source fields are kept apart from inferred targeting and proposed copy. Search Console data below are user-reported dashboard observations.
- **Observed terms** came from named competing resources, course or practical descriptions, and direct Google autocomplete responses. Competitor positioning here means visible titles, stated scope and described functionality. Search result order from a research tool gives no Google ranking evidence.
- **High confidence** means an exact fit to lab functionality with corroborating external wording, whether through a direct analogue, educational source or relevant autocomplete. **Medium confidence** means weaker independent corroboration of the exact phrasing, an adjacent resource or mixed search intent. Neither level measures demand or likely rankings. The long-tail prompts are editorial hypotheses grounded in the actual investigation. Some alternative forms may be useful within natural prose.
- **Autocomplete** used Google’s public suggestion endpoint with English and market hints NZ, AU, GB, US, IN, OM and AE. The NZ hint was used for all 44 tools. Three selected terms were then sampled under the other six hints. Fifty of 62 responses contained suggestions. The identical results across the six comparison hints are insufficient to establish regional usage differences. Separate Google related-search panels were unavailable in the retrieved search data. Related query indications in this audit come from observed autocomplete and external resource wording.
- **Quantitative demand and seasonality** remain unmeasured. No Keyword Planner data or usable Trends series was available. A Trends test returned HTTP 429, and Google documents that Trends is normalised and low-frequency queries can show as zero. No monthly volumes, difficulty, rankings, traffic or seasonal claims were estimated. See [FAQ about Google Trends data - Trends Help](https://support.google.com/trends/answer/4365533).
- Site differentiation refers to an actionable teaching task verified in OSL’s source. It does not imply that competitors lack the same feature. Public source URLs, seed queries and dates are in the inventory.

## Regional terminology

| Audience | Evidence and treatment |
| --- | --- |
| New Zealand | NZQA groups secondary work around mechanics, waves and electricity/electromagnetism. Use familiar terms such as potential difference and resultant force alongside voltage and net force where helpful. Keep NCEA alignment claims out of metadata without a separate standards match. [NCEA Physics - NZQA](https://www2.nzqa.govt.nz/ncea/subjects/select-subject/physics/) |
| Australia | The published senior-secondary structure uses linear motion and waves, and thermal, nuclear and electrical physics. These are useful descriptive groupings. The source is version 8.4 and local course adoption varies. [Structure of Physics | The Australian Curriculum (Version 8.4)](https://v8.australiancurriculum.edu.au/senior-secondary-curriculum/science/physics/structure-of-physics/) |
| India | The 2026–27 CBSE syllabus uses current electricity, ray optics, and electrostatic potential and capacitance. The inspected archived CBSE AC topic uses “LCR”, alongside the “RLC” usage on external simulations. Treat LCR as a related term, with regional class references kept outside global titles. [CLASS XII (2026-27)](https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart2/Physics_SecP2_2026-27.pdf#page=12) · [Chapter–7: Alternating Current](https://cbseacademic.nic.in/web_material/CurriculumMain25/SrSec/Physics_SrSec_2024-25.pdf#page=15) |
| Middle East | Oman’s ministry publishes an IGCSE plan and a Muscat school describes Cambridge IGCSE/AS and A Level use. UAE secondary routes are distinct. Use course-neutral wording and consider Cambridge vocabulary for relevant English-medium audiences. These sources give curriculum context in Oman and the UAE, with no regional search-volume or Qatar inference. [Senior School Curriculum | AGS Muscat](https://agsmuscat.edu.om/secondary-school) · [# الخطة الدراسية المقترحة لبرنامج IGCSE](https://home.moe.gov.om/file/main-tab/IGCSE.pdf#page=1) · [Frequently Asked Questions (FAQs)](https://www.moe.gov.ae/En/ImportantLinks/Documents/Files%202024%20-2025/Elective%20subjects%20guide%20in%20cycle%203%20%282024-2025%29.pdf#page=33) |
| United Kingdom | AQA uses practical language around resistance in a wire, current and potential difference. Keep “virtual investigation” where the model gives only part of a practical. [GCSE Physics Required practical activities Practicals](https://filestore.aqa.org.uk/resources/physics/AQA-8463-PRACTICALS.PDF#page=17) |
| United States | AP places thermodynamics, electric circuits, geometric optics, waves/sound/physical optics and modern physics within AP Physics 2. Use natural synonyms such as torque and voltage divider. Recognise “polarization” and “traveling wave” in monitoring and on-site search aliases while preserving published spelling. [AP® Physics 1: Algebra-Based Course and Exam Description](https://apcentral.collegeboard.org/media/pdf/ap-physics-1-course-and-exam-description.pdf#page=144) · [AP Physics 2: Algebra-Based Course – AP Central | College Board](https://apcentral.collegeboard.org/courses/ap-physics-2) |
| Cambridge and IB | Cambridge IGCSE stresses practical skills and the AS/A Level syllabus supports investigation terminology. The IB physics brief provides international subject and inquiry context. This is vocabulary evidence for “investigate”, “virtual lab” and “compare”. Course codes require a separate alignment review before publication. [Cambridge IGCSE Physics (0625)](https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-physics-0625/) · [Cambridge International AS&A Level 9702 Physics syllabus for examination in 2025, 2026 and 2027](https://www.cambridgeinternational.org/Images/664565-2025-2027-syllabus.pdf#page=1) · [International Baccalaureate](https://ibo.org/globalassets/new-structure/recognition/pdfs/dp_sciences_physics_subject-brief_jan_2022_e.pdf#page=1) |

## Implementation recommendations and effort

| Priority | Reason and implementation scope |
| --- | --- |
| P1 | Bring a distinct investigation into search-facing copy where the model directly supports it. Typically small title/description edits and corresponding social and schema text. The homepage headline and gas law intro need visual review. |
| P2 | Enrich an already accurate description with recognisable concepts that are currently buried or vague. Most edits are low-effort snippet changes. The X-ray half-value-layer paragraph requires a numerical wording check and native screenshots. |
| Keep | The present title and description already communicate the investigation. Preserve page-specific copy and continue monitoring. |
| Optional heading semantics | The homepage has an H1 and all 43 labs begin with an H3 and lack an H1. If approved, promote each existing lab title to the page’s semantic H1 and adjust subordinate headings where needed. Preserve typography and spacing, verify landmarks and heading navigation, and inspect responsive captures. This is an accessibility and document-structure improvement with moderate review effort. |

When changing a title or description, keep relevant Open Graph, Twitter and JSON-LD text consistent with the approved page copy. Keep existing schema types, identifiers, canonicals, crawl rules and license. Review the homepage heading change at three widths and keep the site name in its title. Retain the existing catalogue labels for navigation. If approved as a small extension of the homepage work, add normalised catalogue-search aliases only where evidence supports a genuine alternate term, initially polarisation/polarization, potential/voltage divider and travelling/traveling wave. Verify the existing filter, order, disclosure and keyboard behaviour.

Existing contextual links already connect the competing intents. Preserve those anchors except for the existing Decay/Half-Life, collision and thermodynamics links **if** an approved title change makes the current linked label materially ambiguous. Use topic-specific labels such as “1D Elastic and Inelastic Collisions”, “2D Momentum and Glancing Collisions”, “Nuclear Transformations: Alpha, Beta and Gamma” and “Radioactive Decay and Half-Life”. The content audit supports one short process investigation intro (Gas Laws) and one definition in the science explanation (X-Ray Attenuation). There is no evidence in this batch for a new blog, formula library or set of landing pages. Retain first-person plural explanatory style for any approved additions. Google can construct its own title links and snippets. [FAQ: Website Appearance in Google Search | Google Search Central  |  Support  |  Google for Developers](https://developers.google.com/search/help/site-appearance-faq?hl=en)

## Per-page audit and recommendation

The linked JSON holds the complete literal anchors and schema for each URL, including full source headings and source text extracts. The page notes below synthesise intent and proposed changes. For a heading that is absent, no replacement is assumed unless separately approved above.

## Catalogue

### Open Science Learning



**Canonical** [index.html](https://open-science-learning.github.io/) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/index.html)

**Current HTML title** Interactive Physics Simulations & Virtual Labs | Open Science Learning

**Current description** Explore 43 interactive physics laboratories covering mechanics, electricity, waves, optics, thermodynamics, nuclear physics and astrophysics.

**Current H1 and heading structure** Experiment. Observe. Understand.. H1 Experiment. Observe. Understand., H2 Interactive laboratory, SUMMARY Astrophysics2 tools⌄.

**Current positioning inferred from source** Interactive Physics Simulations & Virtual Labs. Secondary terminology inferred from metadata: interactive physics laboratories; topic catalogue; learning levels.

**Source strength and investigation scope** 43 browser labs, eight domains, and a topic and level filter support collection discovery.

**Search audience and intent** Secondary physics teachers, students and independent learners browsing for a lab. Catalogue discovery by topic and level

**Recommended primary** interactive physics simulations

**Secondary and related terminology** free virtual physics labs; secondary school physics simulations.

**Long-tail queries to monitor** “free interactive physics labs by topic and learning level” and “interactive physics simulations virtual lab”.

**Evidence and confidence** High. PhET and PhysicsHub position simulations as browsable collections. The Physics Classroom offers activities as well as interactives. The homepage can foreground the searchable catalogue and levels. Autocomplete sample: “physics simulations”; “physics simulations online”; “physics simulations website”; “physics simulations phet” [PhET | PhET Simulations](https://phet.colorado.edu/en/simulations/customize?subjects=physics) · [PhysicsHub – Interactive Physics Simulations Online](https://physicshub.github.io/) · [The Physics Classroom Website](https://www.physicsclassroom.com/Share/Interactive-Physics-Simulations)

**Overlap** All labs: collection discovery here, single investigation on lab pages.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. H1 → Free interactive physics simulations. Keep the current hero line as optional supporting copy only if it fits without duplication. Description → Explore 43 free interactive physics simulations and virtual labs across eight domains. Find a lab by topic or suggested learning level.



## Mechanics

### Collision laboratory



**Canonical** [collisions.html](https://open-science-learning.github.io/collisions.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/collisions.html)

**Current HTML title** Momentum & Collisions Simulation | Open Science Learning

**Current description** Explore collisions and investigate how mass and velocity affect momentum and kinetic energy in an interactive mechanics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Collision laboratory, SUMMARY Explain the science.

**Current positioning inferred from source** Momentum & Collisions Simulation. Secondary terminology inferred from metadata: mass and velocity; momentum and kinetic energy.

**Source strength and investigation scope** One-dimensional blocks and a sliding restitution setting support elastic and inelastic trials.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · How does restitution affect momentum and kinetic energy in a head-on collision?

**Recommended primary** 1D collision simulation

**Secondary and related terminology** elastic and inelastic collisions; conservation of momentum; coefficient of restitution.

**Long-tail queries to monitor** “how does restitution affect momentum and kinetic energy in a head-on collision?” and “1D collision simulation virtual lab”.

**Evidence and confidence** High. The Physics Classroom has distinct elastic and inelastic activity sheets. The Physics Lab uses elastic/inelastic momentum language. Autocomplete sample: “1d collision simulation”; “one dimensional collision formula” [Collision Simulation: Elastic and Inelastic Momentum Lab](https://thephysicslab.org/experiments/collisions/) · [ElasticCollisionsInteractive](https://www.physicsclassroom.com/getattachment/Physics-Interactives/Momentum-and-Collisions/Collision-Carts/Collision-Carts-Activity-2/ElasticCollisions.pdf?disposition=inline&ext=.pdf#page=1) · [InelasticCollisionsInteractive](https://www.physicsclassroom.com/getattachment/Physics-Interactives/Momentum-and-Collisions/Collision-Carts/Collision-Carts-Activity-1/InelasticCollisions.pdf?disposition=inline&ext=.pdf#page=1)

**Overlap** 2D Momentum isolates glancing collisions and vector components.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Title → 1D Collision Simulation: Elastic & Inelastic Collisions. Description → Compare momentum and kinetic energy before and after a one-dimensional collision. Vary mass, velocity and the coefficient of restitution.


### Energy conservation laboratory



**Canonical** [energy.html](https://open-science-learning.github.io/energy.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/energy.html)

**Current HTML title** Energy Conservation Simulation | Open Science Learning

**Current description** Investigate transformations between kinetic and potential energy and explore conservation of energy in an interactive mechanics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Energy conservation laboratory, SUMMARY Explain the science.

**Current positioning inferred from source** Energy Conservation Simulation. Secondary terminology inferred from metadata: kinetic and potential energy; conservation.

**Source strength and investigation scope** Height-fraction control and ideal bounce isolate mechanical energy exchange.

**Search audience and intent** Introductory secondary students and teachers; independent beginners. Run or assign an interactive investigation · How do kinetic and potential energy change as a ball falls and bounces?

**Recommended primary** mechanical energy conservation simulation

**Secondary and related terminology** kinetic energy; gravitational potential energy; energy transfer; elastic bounce.

**Long-tail queries to monitor** “how do kinetic and potential energy change as a ball falls and bounces?” and “mechanical energy conservation simulation virtual lab”.

**Evidence and confidence** High. PhET uses mechanical conservation, gravitational potential and kinetic energy. OSL’s ball-and-height model is a simpler distinct setting. Autocomplete sample: “conservation of mechanical energy simulation”; “conservation of mechanical energy simulation answers”; “conservation of mechanical energy phet simulation”; “what is conservation of mechanical energy” [Energy Skate Park | Thermal Energy • Energy • Conservation of Energy | PhET Simulations](https://phet.colorado.edu/tg/simulations/energy-skate-park)

**Overlap** Motion Graphs owns kinematic slopes and stops before impact.

**Disposition Keep** The existing wording already identifies the appropriate intent. Retain page-specific copy. The current title and description express conservation and energy transformations. Keep the distinction in explanations and links.


### Forces and acceleration



**Canonical** [forces.html](https://open-science-learning.github.io/forces.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/forces.html)

**Current HTML title** Forces & Newton’s Second Law Simulation | Open Science Learning

**Current description** Investigate how force and mass affect acceleration and explore Newton’s second law through interactive mechanics experiments.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Forces and acceleration, SUMMARY Explain the science.

**Current positioning inferred from source** Forces & Newton’s Second Law Simulation. Secondary terminology inferred from metadata: force; mass; acceleration; Newton’s second law.

**Source strength and investigation scope** Two opposing signed forces show balance and the direction of net acceleration; friction is absent.

**Search audience and intent** Introductory secondary students and teachers; independent beginners. Run or assign an interactive investigation · How does mass affect acceleration for the same net force?

**Recommended primary** Newton’s second law simulation

**Secondary and related terminology** net force; resultant force; acceleration; balanced forces.

**Long-tail queries to monitor** “how does mass affect acceleration for the same net force?” and “Newton’s second law simulation virtual lab”.

**Evidence and confidence** High. Tutra’s New Zealand resource uses forces and motion language, and SciFunLab uses Newton’s second law and net force. OSL isolates opposed applied forces without friction. Autocomplete sample: “newton's second law simulation”; “newton's second law simulation lab”; “newton's second law phet simulation”; “newton's second law experiment simulation” [Forces & Motion | Tutra](https://tutra.nz/labs/physics/physics-lab/) · [Newton's Second Law Simulator: F = ma, Force, Mass & Acceleration | SciFunLab](https://www.scifunlab.com/simulations/science/physics/newtons-second-law)

**Overlap** Moments uses turning effects, rather than linear acceleration.

**Disposition Keep** The existing wording already identifies the appropriate intent. Retain page-specific copy. The title already uses Newton’s second law. Retain and keep both “net” and “resultant” where natural.


### Moments of forces



**Canonical** [moments.html](https://open-science-learning.github.io/moments.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/moments.html)

**Current HTML title** Moments of Forces & Torque Simulation | Open Science Learning

**Current description** Explore moments of forces and investigate how force and distance from a pivot affect turning effects in a virtual mechanics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Moments of forces, SUMMARY Explain the science.

**Current positioning inferred from source** Moments of Forces & Torque Simulation. Secondary terminology inferred from metadata: turning effects; pivot distance; torque.

**Source strength and investigation scope** Adjustable pivot and multiple loads expose signed moments; drawn tilt is schematic.

**Search audience and intent** Introductory secondary students and teachers; independent beginners. Run or assign an interactive investigation · What weights and distances balance clockwise and anticlockwise moments?

**Recommended primary** moments of a force simulation

**Secondary and related terminology** principle of moments; torque; turning effect; lever arm; equilibrium.

**Long-tail queries to monitor** “what weights and distances balance clockwise and anticlockwise moments?” and “moments of a force simulation virtual lab”.

**Evidence and confidence** High. PhET uses torque, rotational equilibrium and lever arm. The sampled suggestions use moment of a force. The existing title already bridges both. Autocomplete sample: “moment of a force simulation”; “moment of force examples”; “what is a moment of force in physics” [Balancing Act | Torque • Rotational Equilibrium • Lever Arm | PhET Simulations](https://phet.colorado.edu/my/simulations/balancing-act)

**Overlap** Forces owns net linear force and acceleration.

**Disposition Keep** The existing wording already identifies the appropriate intent. Retain page-specific copy. Current title already includes moments and torque, preserving both regional terms.


### Two-dimensional momentum



**Canonical** [momentum-2d.html](https://open-science-learning.github.io/momentum-2d.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/momentum-2d.html)

**Current HTML title** Two-Dimensional Momentum Simulation | Open Science Learning

**Current description** Investigate momentum in two dimensions and explore vector components and conservation through interactive mechanics experiments.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Two-dimensional momentum, SUMMARY Explain the science.

**Current positioning inferred from source** Two-Dimensional Momentum Simulation. Secondary terminology inferred from metadata: vector components; conservation.

**Source strength and investigation scope** Simple angled impact isolates horizontal and vertical conservation for a stationary target.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · How do the vertical momenta cancel after a glancing elastic collision?

**Recommended primary** two-dimensional collision and momentum simulation

**Secondary and related terminology** 2D momentum conservation; elastic glancing collision; momentum vectors; x and y components.

**Long-tail queries to monitor** “how do the vertical momenta cancel after a glancing elastic collision?” and “two-dimensional collision and momentum simulation virtual lab”.

**Evidence and confidence** Medium. UQ and UNSW identify elastic or two-dimensional collisions. OSL’s useful feature is separate momentum components for a controllable glancing impact. Autocomplete sample: Empty suggestion list for this seed. [Conservation of momentum in elastic collisions](https://teaching.smp.uq.edu.au/scims/Calculus/Collisions.html) · [Collisions in two dimensions - from Physclips](https://www.animations.physics.unsw.edu.au/jw/momentum3.html)

**Overlap** 1D Collision owns adjustable restitution and inelastic impacts.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Explore a glancing elastic collision between two spheres. Change the impact angle and compare total momentum in the horizontal and vertical directions.


### Motion graphs



**Canonical** [motion-graphs.html](https://open-science-learning.github.io/motion-graphs.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/motion-graphs.html)

**Current HTML title** Motion Graphs: Vertical Ball Throw Simulation | Open Science Learning

**Current description** Explore height, velocity and acceleration graphs for a vertically thrown ball and connect graphical representations of motion.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Motion graphs: vertical ball throw, SUMMARY Explain the science.

**Current positioning inferred from source** Motion Graphs: Vertical Ball Throw Simulation. Secondary terminology inferred from metadata: vertical throw; height, velocity and acceleration graphs.

**Source strength and investigation scope** Aligned graph types and optional air resistance support slope and sign comparisons.

**Search audience and intent** Introductory secondary students and teachers; independent beginners. Run or assign an interactive investigation · Why is velocity zero but acceleration nonzero at the top of a vertical throw?

**Recommended primary** vertical motion graphs simulation

**Secondary and related terminology** vertical ball throw; free fall; height–time; velocity–time; acceleration–time.

**Long-tail queries to monitor** “why is velocity zero but acceleration nonzero at the top of a vertical throw?” and “vertical motion graphs simulation virtual lab”.

**Evidence and confidence** Medium. The Physics Lab names position, velocity and acceleration. OSL’s scenario is a vertical ball throw or drop, including optional drag. Autocomplete sample: Empty suggestion list for this seed. [Motion Graphs Simulator: Position, Velocity & Acceleration](https://thephysicslab.org/experiments/motion-graphs/) · [Motion Graphs Simulator: Distance-Time & Velocity-Time Graphs · SciSim](https://scisim.org/sims/physics/motion_graphs)

**Overlap** Projectile Motion owns angled trajectories and range; Energy owns ideal bounces.

**Disposition P2** The existing page covers the topic. The proposal adds useful specificity with lower incremental priority. Description → Compare height–time, velocity–time and acceleration–time graphs for a vertical throw or drop. Switch air resistance on to compare the motion.


### Projectile laboratory



**Canonical** [projectile-motion.html](https://open-science-learning.github.io/projectile-motion.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/projectile-motion.html)

**Current HTML title** Projectile Motion Simulation | Open Science Learning

**Current description** Investigate projectile trajectories and explore how launch conditions affect horizontal and vertical motion in an interactive mechanics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Projectile laboratory, SUMMARY Explain the science.

**Current positioning inferred from source** Projectile Motion Simulation. Secondary terminology inferred from metadata: trajectory; launch conditions; horizontal and vertical motion.

**Source strength and investigation scope** The same-height, no-drag setup isolates the effect of angle and speed.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · Why do complementary angles give the same range at equal launch speed?

**Recommended primary** projectile motion simulation

**Secondary and related terminology** launch angle and range; trajectory; flight time; horizontal and vertical motion.

**Long-tail queries to monitor** “why do complementary angles give the same range at equal launch speed?” and “projectile motion simulation virtual lab”.

**Evidence and confidence** High. The Science 360 foregrounds launch angle and measured range. Its drag-inclusive options contrast with OSL’s explicitly ideal trajectory. Autocomplete sample: “projectile motion simulation”; “projectile motion simulation phet”; “projectile motion simulation 3d”; “projectile motion simulation geogebra” [Projectile motion simulator: which launch angle gives the maximum range? • The Science 360](https://thescience360.com/simulations/projectile-motion/) · [PhET | PhET Simulations](https://phet.colorado.edu/en/simulations/customize?subjects=physics)

**Overlap** Motion Graphs owns vertical velocity slopes and optional drag.

**Disposition Keep** The existing wording already identifies the appropriate intent. Retain page-specific copy. The primary target is explicit. Keep the model assumptions in the current explanation.



## Waves

### Ultrasound: acoustic impedance



**Canonical** [acoustic-impedance.html](https://open-science-learning.github.io/acoustic-impedance.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/acoustic-impedance.html)

**Current HTML title** Acoustic Impedance & Ultrasound Simulation | Open Science Learning

**Current description** Investigate acoustic impedance and ultrasound reflection and transmission at material boundaries in an interactive physics simulation.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Ultrasound: acoustic impedance, SUMMARY Explain the science.

**Current positioning inferred from source** Acoustic Impedance & Ultrasound Simulation. Secondary terminology inferred from metadata: ultrasound reflection and transmission; material boundaries.

**Source strength and investigation scope** Tissue–air and tissue–bone presets show intensity reflection and transmission at one boundary.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · How does tissue–air impedance mismatch affect ultrasound reflection?

**Recommended primary** acoustic impedance ultrasound simulation

**Secondary and related terminology** ultrasound reflection and transmission; impedance mismatch; reflected intensity.

**Long-tail queries to monitor** “how does tissue–air impedance mismatch affect ultrasound reflection?” and “acoustic impedance ultrasound simulation virtual lab”.

**Evidence and confidence** Medium. The mysimulator.uk model pairs acoustic impedance mismatch with reflected and transmitted pulses; retain OSL’s intensity framing. Autocomplete sample: Empty suggestion list for this seed. [Acoustic Impedance (2D) | mysimulator.uk](https://www.mysimulator.uk/sound/2d-3d-acoustic-impedance/)

**Overlap** X-Ray Attenuation: bulk loss with thickness, as opposed to reflection at an interface.

**Disposition Keep** The existing wording already identifies the appropriate intent. Retain page-specific copy. Boundary and reflection intent is clear in the existing metadata. Retain.


### Damping of oscillations



**Canonical** [damping.html](https://open-science-learning.github.io/damping.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/damping.html)

**Current HTML title** Damped Oscillations Simulation | Open Science Learning

**Current description** Investigate how damping changes oscillatory motion and compare the behaviour of damped systems using interactive graphs.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Damping of oscillations, SUMMARY Explain the science.

**Current positioning inferred from source** Damped Oscillations Simulation. Secondary terminology inferred from metadata: damped systems; oscillatory motion; graphs.

**Source strength and investigation scope** Release from rest and compare named damping presets.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · Compare underdamped, critically damped and overdamped displacement graphs

**Recommended primary** damped oscillations simulation

**Secondary and related terminology** damped harmonic motion; critical damping; underdamped; overdamped.

**Long-tail queries to monitor** “compare underdamped, critically damped and overdamped displacement graphs” and “damped oscillations simulation virtual lab”.

**Evidence and confidence** High. The GeoGebra oscillator uses underdamped, critically damped and overdamped classifications; OSL offers three ready-to-compare presets. Autocomplete sample: “damped oscillations simulation”; “damped harmonic oscillator simulation”; “damped driven oscillator simulation”; “damped oscillation examples in real life” [Damped harmonic oscillator – GeoGebra](https://www.geogebra.org/m/cvveycvd)

**Overlap** Driven Oscillations is sustained forcing and steady-state response.

**Disposition P2** The existing page covers the topic. The proposal adds useful specificity with lower incremental priority. Description → Compare underdamped, critically damped and overdamped motion. Change the damping ratio and examine the displacement graph after release.


### Doppler effect



**Canonical** [doppler.html](https://open-science-learning.github.io/doppler.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/doppler.html)

**Current HTML title** Doppler Effect Simulation | Open Science Learning

**Current description** Investigate how relative motion affects observed frequency and wavefront spacing in an interactive Doppler effect laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Doppler effect, SUMMARY Explain the science.

**Current positioning inferred from source** Doppler Effect Simulation. Secondary terminology inferred from metadata: relative motion; observed frequency; wavefront spacing.

**Source strength and investigation scope** Source speed and common listener speed are separate, with listeners on opposite sides.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · Compare what listeners on either side of a moving sound source hear

**Recommended primary** Doppler effect sound simulation

**Secondary and related terminology** observed frequency; sound wavefronts; moving source; moving listener.

**Long-tail queries to monitor** “compare what listeners on either side of a moving sound source hear” and “Doppler effect sound simulation virtual lab”.

**Evidence and confidence** High. UNSW Physclips grounds sound-wavefront terminology; ExScim also serves the interactive Doppler intent. Autocomplete sample: “doppler effect sound simulation”; “what does the doppler effect sound like”; “doppler effect in real life”; “doppler effect sound example” [The Doppler Effect - Physclips waves and sound](https://animations.physics.unsw.edu.au/jw/doppler.htm) · [Doppler Effect Simulation — Interactive & Free | ExScim](https://exscim.com/simulations/doppler-effect)

**Overlap** Hubble uses nearby-galaxy redshift; this lab models sound in air.

**Disposition P2** The existing page covers the topic. The proposal adds useful specificity with lower incremental priority. Description → Change the speed of a sound source and its listeners. Compare wavefront spacing and the frequencies heard on either side of the source.


### Damping and resonance



**Canonical** [driven-resonance.html](https://open-science-learning.github.io/driven-resonance.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/driven-resonance.html)

**Current HTML title** Driven Oscillations & Resonance Simulation | Open Science Learning

**Current description** Investigate driven oscillations, damping and resonance by comparing the response of an oscillator to different driving conditions.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Damping and resonance, SUMMARY Explain the science.

**Current positioning inferred from source** Driven Oscillations & Resonance Simulation. Secondary terminology inferred from metadata: driving conditions; oscillator response; damping.

**Source strength and investigation scope** Normalised steady-state amplitude and lag separate driving from the free-decay model.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · How does damping change the peak of a driven oscillator’s response?

**Recommended primary** driven oscillations and resonance simulation

**Secondary and related terminology** driven harmonic oscillator; driving frequency; resonance curve; phase lag.

**Long-tail queries to monitor** “how does damping change the peak of a driven oscillator’s response?” and “driven oscillations and resonance simulation virtual lab”.

**Evidence and confidence** Medium. The aidoess oscillator resource centres an interactive resonance response. OSL explicitly distinguishes free decay and driven response through separate pages. Autocomplete sample: Empty suggestion list for this seed. [Resonance simulation — interactive & measured · aidoesscience](https://aidoesscience.com/worlds/resonance/)

**Overlap** Damping owns free motion; AC RLC owns electrical resonance; Standing Waves owns spatial modes.

**Disposition P2** The existing page covers the topic. The proposal adds useful specificity with lower incremental priority. Description → Vary the driving frequency and damping of a forced oscillator. Compare the resonance peak, steady-state amplitude and phase lag.


### Wave interference



**Canonical** [interference.html](https://open-science-learning.github.io/interference.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/interference.html)

**Current HTML title** Wave Interference Simulation | Open Science Learning

**Current description** Explore superposition and interference of waves and investigate how wave properties affect constructive and destructive interference.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Wave interference, SUMMARY Explain the science.

**Current positioning inferred from source** Wave Interference Simulation. Secondary terminology inferred from metadata: superposition; constructive and destructive interference.

**Source strength and investigation scope** Component and resultant displacement traces compare two equal-frequency waves without a two-source geometry.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · How do amplitude and phase difference affect the sum of two waves?

**Recommended primary** wave superposition and interference simulation

**Secondary and related terminology** constructive interference; destructive interference; phase difference; resultant displacement.

**Long-tail queries to monitor** “how do amplitude and phase difference affect the sum of two waves?” and “wave superposition and interference simulation virtual lab”.

**Evidence and confidence** Medium. The Physics Classroom uses the principle of superposition to construct the resultant. Walter Fendt is an adjacent two-source interference tool, with different geometry. Autocomplete sample: “wave pulse interference and superposition simulation”; “difference between interference and superposition of waves”; “wave interference examples”; “wave interference explained” [waves5C](https://www.physicsclassroom.com/getattachment/curriculum/waves/Interference-of-Waves/waves5.pdf?disposition=inline&ext=.pdf&lang=en-US#page=2) · [Interference of two circular or spherical waves](https://www.walter-fendt.de/html5/phen/interference_en.htm)

**Overlap** Double Slit is optical fringes; Standing Waves is spatial modes on a string.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Change the amplitude and phase difference of two waves. Compare their displacement traces with the resultant to see constructive and destructive interference.


### Pendulum laboratory



**Canonical** [pendulum.html](https://open-science-learning.github.io/pendulum.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/pendulum.html)

**Current HTML title** Simple Pendulum Simulation | Open Science Learning

**Current description** Investigate pendulum motion and explore how changing length affects the period through controlled experiments in a virtual physics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Pendulum laboratory, SUMMARY Explain the science.

**Current positioning inferred from source** Simple Pendulum Simulation. Secondary terminology inferred from metadata: pendulum motion; length; period.

**Source strength and investigation scope** Length and gravity controls support a clean comparison under the fixed-amplitude approximation.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · What happens to a pendulum’s period if its length is quadrupled?

**Recommended primary** simple pendulum simulation

**Secondary and related terminology** pendulum length; period; gravitational acceleration; small-angle approximation.

**Long-tail queries to monitor** “what happens to a pendulum’s period if its length is quadrupled?” and “simple pendulum simulation virtual lab”.

**Evidence and confidence** High. Shiwam’s explicitly relates pendulum length and period and E2 Innovations has an interactive pendulum lab. OSL allows both length and gravity tests. Autocomplete sample: “simple pendulum simulation”; “simple pendulum simulation phet”; “simple pendulum simulation online”; “simple pendulum simulation python” [Pendulum Lab](https://e2innovations.ai/labs/lab-pendulum-accessible.html) · [Simple Pendulum Simulation: Time Period T = 2π√(L/g) - Shiwam's Classes](https://shiwamsclass.com/lab/simple-pendulum-time-period/)

**Overlap** Damping owns free loss of amplitude; Energy owns gravitational and kinetic energy exchange.

**Disposition Keep** The existing wording already identifies the appropriate intent. Retain page-specific copy. Current title and description already match a length–period investigation.


### Standing waves



**Canonical** [standing-waves.html](https://open-science-learning.github.io/standing-waves.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/standing-waves.html)

**Current HTML title** Standing Waves & Harmonics Simulation | Open Science Learning

**Current description** Explore standing wave patterns, nodes, antinodes and harmonics and investigate how wave conditions affect resonant modes.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Standing waves, SUMMARY Explain the science.

**Current positioning inferred from source** Standing Waves & Harmonics Simulation. Secondary terminology inferred from metadata: nodes; antinodes; harmonics; resonant modes.

**Source strength and investigation scope** Selectable endpoints with tension and driving frequency connect boundaries to spatial modes.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · How do fixed and free ends change the harmonic frequencies on a string?

**Recommended primary** standing waves on a string simulation

**Secondary and related terminology** string harmonics; nodes and antinodes; fixed and free ends; tension.

**Long-tail queries to monitor** “how do fixed and free ends change the harmonic frequencies on a string?” and “standing waves on a string simulation virtual lab”.

**Evidence and confidence** High. Vienna’s SInES uses the string context, and Shiwam’s discusses different boundaries. OSL lets users change the boundary at each string end. Autocomplete sample: “standing waves on a string simulation”; “standing waves on a string animation”; “standing waves in real life” [SInES Tools: Standing Waves on a String](https://sinestools.univie.ac.at/strings.htm) · [Standing Waves in Strings and Pipes Simulation - Shiwam's Classes](https://shiwamsclass.com/lab/standing-waves-string-open-closed-pipe/)

**Overlap** Driven Oscillations owns frequency response of one oscillator; Wave Explorer is a travelling wave.

**Disposition P2** The existing page covers the topic. The proposal adds useful specificity with lower incremental priority. Description → Compare standing waves on a string with fixed or free ends. Change tension and driving frequency to explore harmonics, nodes and antinodes.


### Wave explorer



**Canonical** [wave-explorer.html](https://open-science-learning.github.io/wave-explorer.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/wave-explorer.html)

**Current HTML title** Interactive Wave Properties Simulation | Open Science Learning

**Current description** Explore wave motion and investigate relationships between wavelength, frequency and other wave properties in an interactive physics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Wave explorer, SUMMARY Explain the science.

**Current positioning inferred from source** Interactive Wave Properties Simulation. Secondary terminology inferred from metadata: wave motion; wavelength; frequency.

**Source strength and investigation scope** Controls isolate wave speed and frequency at fixed amplitude.

**Search audience and intent** Introductory secondary students and teachers; independent beginners. Run or assign an interactive investigation · How does doubling frequency affect wavelength at constant wave speed?

**Recommended primary** travelling wave simulation

**Secondary and related terminology** traveling wave; wave speed equation; wavelength; frequency; transverse waves.

**Long-tail queries to monitor** “how does doubling frequency affect wavelength at constant wave speed?” and “travelling wave simulation virtual lab”.

**Evidence and confidence** High. The Physics Lab offers a wave model around wavelength, frequency and speed. PhET lists Wave on a String. An autocomplete suggestion for standing waves is a reason to distinguish the travelling-wave intent. Autocomplete sample: “travelling wave simulation”; “standing wave simulation”; “standing wave simulation phet”; “standing wave simulation physics” [Wave Simulator: Wavelength, Frequency & Wave Speed](https://thephysicslab.org/experiments/wave-explorer/) · [PhET | PhET Simulations](https://phet.colorado.edu/en/simulations/customize?subjects=physics)

**Overlap** Standing Waves owns nodes and boundaries; Interference owns two-wave addition.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Title → Travelling Wave Simulation: Wavelength, Frequency & Speed. Description → Change the frequency and speed of a travelling wave. See how wavelength changes and investigate the relationship v = fλ.



## Optics

### Diffraction grating



**Canonical** [diffraction-grating.html](https://open-science-learning.github.io/diffraction-grating.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/diffraction-grating.html)

**Current HTML title** Diffraction Grating Simulation | Open Science Learning

**Current description** Explore diffraction grating patterns and investigate how wavelength and grating spacing affect the angles of diffraction.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Diffraction grating, SUMMARY Explain the science.

**Current positioning inferred from source** Diffraction Grating Simulation. Secondary terminology inferred from metadata: grating spacing; wavelength; diffraction angles.

**Source strength and investigation scope** Angular positions appear on both semicircular and unwrapped views; markers do not represent intensity.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · How does wavelength change diffraction order angles in a grating?

**Recommended primary** diffraction grating simulation

**Secondary and related terminology** grating equation; diffraction order; order angle; grating spacing.

**Long-tail queries to monitor** “how does wavelength change diffraction order angles in a grating?” and “diffraction grating simulation virtual lab”.

**Evidence and confidence** High. VisuPhy exposes diffraction order and grating spacing; OSL’s narrower normal-incidence model is suitable for introductory order comparisons. Autocomplete sample: “diffraction grating simulation”; “diffraction grating simulation phet”; “diffraction grating simulation online”; “diffraction grating experiment simulation” [Diffraction Grating Simulator](https://visuphy.org/DiffractionGrating/diffractiongrating.html)

**Overlap** Double Slit owns fringe spacing and finite slit width; Line Spectra owns atomic wavelengths.

**Disposition Keep** The existing wording already identifies the appropriate intent. Retain page-specific copy. Current metadata describes grating spacing and diffraction angles. Keep the scope at principal maximum positions.


### Double-slit interference



**Canonical** [double-slit.html](https://open-science-learning.github.io/double-slit.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/double-slit.html)

**Current HTML title** Double-Slit Interference Simulation | Open Science Learning

**Current description** Explore double-slit interference and investigate how wavelength and slit separation influence the resulting interference pattern.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Double-slit interference, SUMMARY Explain the science.

**Current positioning inferred from source** Double-Slit Interference Simulation. Secondary terminology inferred from metadata: wavelength; slit separation; interference pattern.

**Source strength and investigation scope** Independently adjustable slit width, spacing and screen distance link the fringes to the envelope.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · What happens to fringe spacing and the envelope when slit separation and width change?

**Recommended primary** Young’s double-slit interference simulation

**Secondary and related terminology** Young’s double-slit experiment; fringe spacing; diffraction envelope; slit width.

**Long-tail queries to monitor** “what happens to fringe spacing and the envelope when slit separation and width change?” and “Young’s double-slit interference simulation virtual lab”.

**Evidence and confidence** High. Umbra connects Young’s experiment with measuring fringe spacing. The GeoGebra example is adjacent single-slit evidence for the narrower envelope topic. Autocomplete sample: “young's double slit experiment simulation”; “young's double slit experiment animation”; “young's double slit experiment animation video”; “thomas young double slit experiment simulation” [Young’s Double Slit Simulator: Fringe Spacing](https://umbrasandbox.com/simulations/wave-mechanics/youngs-double-slit) · [Single Slit Diffraction Wave Interference – GeoGebra](https://www.geogebra.org/m/EqXXwvUM)

**Overlap** Wave Interference is displacement superposition; Grating is principal order angles.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Title → Young’s Double-Slit Interference Simulation. Description → Vary wavelength, slit width, slit separation and screen distance. Compare fringe spacing with the wider diffraction envelope.


### Lens laboratory



**Canonical** [lenses.html](https://open-science-learning.github.io/lenses.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/lenses.html)

**Current HTML title** Convex & Concave Lens Simulation | Open Science Learning

**Current description** Explore image formation with lenses and investigate how object distance and focal length affect image position and magnification.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Lens laboratory, SUMMARY Explain the science.

**Current positioning inferred from source** Convex & Concave Lens Simulation. Secondary terminology inferred from metadata: image position; object distance; focal length; magnification.

**Source strength and investigation scope** Ray diagram and zoom connect object position and focal length with the image.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · When does a convex lens form a real or virtual image?

**Recommended primary** converging and diverging lens simulation

**Secondary and related terminology** convex lens; concave lens; thin-lens ray diagram; real and virtual images.

**Long-tail queries to monitor** “when does a convex lens form a real or virtual image?” and “converging and diverging lens simulation virtual lab”.

**Evidence and confidence** High. The Open Source Physics resource uses thin converging/diverging lens and ray-diagram wording; Physica also positions ray diagrams explicitly. Autocomplete sample: “converging and diverging lens simulation”; “what are converging and diverging lens”; “difference between converging and diverging lens”; “examples of converging and diverging lenses” [Thin Converging Diverging Lens Ray Diagram Lens Simulation for Physics Learning - Open Educational Resources / Open Source Physics @ Singapore](https://webejs.iwant2study.org/sg.iwant2study.org/ospsg/index.php/interactive-resources/physics/04-waves/04-light/116-thinlenmodel05) · [Lens Ray Diagrams · Physica](https://physica.knovay.com/lens_simulator.html)

**Overlap** Refraction is bending at one boundary and total internal reflection.

**Disposition P2** The existing page covers the topic. The proposal adds useful specificity with lower incremental priority. Description → Use ray diagrams to compare converging (convex) and diverging (concave) lenses. Change focal length and object distance to see how the image forms.


### Polarisation



**Canonical** [polarization.html](https://open-science-learning.github.io/polarization.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/polarization.html)

**Current HTML title** Light Polarisation Simulation | Open Science Learning

**Current description** Explore polarisation of light and investigate how the relative orientation of polarising filters affects transmitted intensity.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Polarisation, SUMMARY Explain the science.

**Current positioning inferred from source** Light Polarisation Simulation. Secondary terminology inferred from metadata: polarising filters; orientation; transmitted intensity.

**Source strength and investigation scope** A movable middle filter and a three-filter preset support the counterintuitive case.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · Why does adding a third polariser between crossed polarisers let light through?

**Recommended primary** light polarisation and Malus’s law simulation

**Secondary and related terminology** polarization of light; polariser and analyzer; crossed polarisers; transmitted intensity.

**Long-tail queries to monitor** “why does adding a third polariser between crossed polarisers let light through?” and “light polarisation and Malus’s law simulation virtual lab”.

**Evidence and confidence** High. ExaminerPrep uses both polarisation and Malus’s law in an IB-focused simulation; the source model supports the narrower crossed-filter investigation. Autocomplete sample: “polarisation simulation”; “light polarisation simulation”; “phet simulation polarisation”; “polarisation by reflection simulation” [Polarisation and Malus's law: IB Physics Simulation (C.3) | ExaminerPrep](https://examinerprep.com/simulations/ib-physics/polarisation-and-maluss-law/)

**Overlap** Refraction owns ray bending at an interface.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Title → Light Polarisation & Malus’s Law Simulation. Description → Rotate crossed polarisers and test Malus’s law. Add a third filter and compare how the angles change transmitted intensity. Keep the site’s published spelling.


### Refraction laboratory



**Canonical** [refraction.html](https://open-science-learning.github.io/refraction.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/refraction.html)

**Current HTML title** Light Refraction & Snell’s Law Simulation | Open Science Learning

**Current description** Investigate how light bends at material boundaries and explore the relationship between refractive index and angles of incidence and refraction.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Refraction laboratory, SUMMARY Explain the science.

**Current positioning inferred from source** Light Refraction & Snell’s Law Simulation. Secondary terminology inferred from metadata: light bending; refractive index; incidence and refraction angles.

**Source strength and investigation scope** Adjustable medium indices and incidence explicitly produce the critical-angle transition.

**Search audience and intent** Introductory secondary students and teachers; independent beginners. Run or assign an interactive investigation · What happens when the angle of incidence exceeds the critical angle?

**Recommended primary** Snell’s law refraction simulation

**Secondary and related terminology** refractive index; critical angle; total internal reflection; light refraction.

**Long-tail queries to monitor** “what happens when the angle of incidence exceeds the critical angle?” and “Snell’s law refraction simulation virtual lab”.

**Evidence and confidence** Medium. Physlabo and MGCalculator explicitly connect Snell’s law to critical angle and total internal reflection, all supported by the OSL controls. Autocomplete sample: Empty suggestion list for this seed. [Snell’s Law & Total Internal Reflection Simulator | Physlabo](https://physlabo.com/en/physics/optics/refraction/snells-law-total-internal-reflection/) · [Snell’s Law Simulator – Refraction and Total Internal Reflection | MG Labs](https://labs.mgcalculator.com/experiments/refraction/)

**Overlap** Lenses owns image formation from refraction in a thin lens.

**Disposition P2** The existing page covers the topic. The proposal adds useful specificity with lower incremental priority. Description → Test Snell’s law as light crosses a boundary. Change the refractive indices and angle of incidence to find the critical angle for total internal reflection.



## Electricity

### AC circuits: capacitors and inductors



**Canonical** [ac-rlc.html](https://open-science-learning.github.io/ac-rlc.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/ac-rlc.html)

**Current HTML title** AC RLC Circuit Simulation | Open Science Learning

**Current description** Explore alternating current circuits, capacitive and inductive reactance, impedance and resonance in an interactive physics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 AC circuits: capacitors and inductors, SUMMARY Explain the science.

**Current positioning inferred from source** AC RLC Circuit Simulation. Secondary terminology inferred from metadata: alternating current; capacitive and inductive reactance; impedance; resonance.

**Source strength and investigation scope** Physical oscilloscope scales, phasors and selectable configurations support electrical phase comparisons.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · What happens to impedance and phase at resonance in a series RLC circuit?

**Recommended primary** AC RLC circuit simulation

**Secondary and related terminology** series RLC circuit; LCR circuit; reactance; impedance; electrical resonance.

**Long-tail queries to monitor** “what happens to impedance and phase at resonance in a series RLC circuit?” and “AC RLC circuit simulation virtual lab”.

**Evidence and confidence** Medium. ONIFO positions a series RLC simulation by impedance and resonance; CBSE uses the LCR order. Autocomplete sample: Empty suggestion list for this seed. [AC Series RLC Simulator Simulator & Interactive Lab | ONIFO](https://onifo.net/experiments/ac-rlc-circuit-simulator) · [Chapter–7: Alternating Current](https://cbseacademic.nic.in/web_material/CurriculumMain25/SrSec/Physics_SrSec_2024-25.pdf#page=15)

**Overlap** Driven Oscillations: mechanical amplitude response. RC: transient charge and discharge.

**Disposition P2** The existing page covers the topic. The proposal adds useful specificity with lower incremental priority. Description → Compare resistance, reactance, impedance and phase in an AC RLC circuit. Use the oscilloscope and phasors to explore electrical resonance.


### Bridge rectifier



**Canonical** [bridge-rectifier.html](https://open-science-learning.github.io/bridge-rectifier.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/bridge-rectifier.html)

**Current HTML title** Bridge Rectifier Circuit Simulation | Open Science Learning

**Current description** Explore how a diode bridge converts alternating current into rectified output and compare input and output waveforms.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Bridge rectifier, SUMMARY Explain the science.

**Current positioning inferred from source** Bridge Rectifier Circuit Simulation. Secondary terminology inferred from metadata: diode bridge; rectified output; input and output waveforms.

**Source strength and investigation scope** Step through the two conducting diode pairs alongside input and output; the available controls do not expose smoothing.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · Why does a full-wave bridge rectifier give two pulses per AC cycle?

**Recommended primary** full-wave bridge rectifier simulation

**Secondary and related terminology** diode bridge; AC to pulsating DC; rectified waveform; diode forward voltage.

**Long-tail queries to monitor** “why does a full-wave bridge rectifier give two pulses per AC cycle?” and “full-wave bridge rectifier simulation virtual lab”.

**Evidence and confidence** High. Mokxi and DCACLab surface full-wave output and smoothing, which are separate intents. Use the former and leave smoothing out of the snippet. Autocomplete sample: “full wave bridge rectifier simulation”; “full wave bridge rectifier simulink”; “full wave bridge rectifier matlab simulation”; “how does a full wave bridge rectifier work” [Rectifier Simulator: Full-Wave Bridge Online | Mokxi](https://mokxi.com/rectifier-simulator) · [Full-Wave Bridge Rectifier: Ripple and Smoothing Lab | DCACLab](https://pages.dcaclab.com/circuits/88227-full-wave-bridge-rectifier-ripple-and-smoothing-lab)

**Overlap** AC RLC measures phase and impedance. RC demonstrates charging a capacitor in a separate circuit.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Step through a full-wave diode bridge and compare the AC input and pulsating DC output. Follow the conducting diode pair on each half-cycle.


### Capacitor charging and discharging



**Canonical** [capacitor-rc.html](https://open-science-learning.github.io/capacitor-rc.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/capacitor-rc.html)

**Current HTML title** RC Circuit: Capacitor Charging Simulation | Open Science Learning

**Current description** Investigate capacitor charging and discharging, resistance, capacitance and the RC time constant using an interactive circuit laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Capacitor charging and discharging, SUMMARY Explain the science.

**Current positioning inferred from source** RC Circuit: Capacitor Charging Simulation. Secondary terminology inferred from metadata: capacitance; charging and discharging; RC time constant.

**Source strength and investigation scope** Switch between charging and discharging and compare recorded transients.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · How does changing resistance or capacitance affect an RC charging curve?

**Recommended primary** capacitor charging and discharging simulation

**Secondary and related terminology** RC circuit; RC time constant; capacitor voltage and current; exponential response.

**Long-tail queries to monitor** “how does changing resistance or capacitance affect an RC charging curve?” and “capacitor charging and discharging simulation virtual lab”.

**Evidence and confidence** High. Both cited simulators explicitly pair charging and discharging with RC behaviour. Autocomplete sample: “capacitor charging and discharging simulation”; “what is charging and discharging of capacitor”; “capacitor charging and discharging equations”; “how does a capacitor charge and discharge” [RC charging and discharging simulator | Ohm & Token](https://www.ohmandtoken.com/lab/rc-charging) · [Capacitor Charging & Discharging Simulator - circuitlabs.net](https://circuitlabs.net/labs/capacitor-charging-discharging-simulator/)

**Overlap** AC RLC is sinusoidal steady state. Bridge Rectifier is diode switching.

**Disposition P2** The existing page covers the topic. The proposal adds useful specificity with lower incremental priority. Title → RC Circuit: Capacitor Charging & Discharging Simulation. Keep the current description, which already covers both.


### Circuit builder



**Canonical** [circuit-builder.html](https://open-science-learning.github.io/circuit-builder.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/circuit-builder.html)

**Current HTML title** Interactive Electric Circuit Builder | Open Science Learning

**Current description** Build and investigate electric circuits in a virtual physics laboratory and explore relationships between current, voltage and resistance.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Circuit builder, SUMMARY Explain the science.

**Current positioning inferred from source** Interactive Electric Circuit Builder. Secondary terminology inferred from metadata: current; voltage; resistance.

**Source strength and investigation scope** Includes switchable wiring tools, meters and starting examples for both topologies.

**Search audience and intent** Introductory secondary students and teachers; independent beginners. Run or assign an interactive investigation · Build series and parallel DC circuits and compare meter readings

**Recommended primary** DC circuit builder virtual lab

**Secondary and related terminology** series and parallel circuits; build an electric circuit; ammeter; voltmeter.

**Long-tail queries to monitor** “build series and parallel DC circuits and compare meter readings” and “DC circuit builder virtual lab virtual lab”.

**Evidence and confidence** High. PhET names the DC virtual lab and teaches series and parallel circuits, circuit construction and meters. Autocomplete sample: “dc circuit construction kit virtual lab” [Circuit Construction Kit: DC - Virtual Lab | Ohm's Law • Kirchoff's Law • Series Circuit | PhET Simulations](https://phet.colorado.edu/en/simulations/circuit-construction-kit-dc-virtual-lab/about?locale=en)

**Overlap** Ohm’s Law isolates a single fixed resistor; this page lets learners wire a network.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Build and compare series and parallel DC circuits. Wire components and use an ammeter and voltmeter to measure current and potential difference.


### Electric field and potential



**Canonical** [electric-field.html](https://open-science-learning.github.io/electric-field.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/electric-field.html)

**Current HTML title** Electric Field & Potential Simulation | Open Science Learning

**Current description** Explore electric fields and electric potential in an interactive electrostatics laboratory and investigate the relationships between them.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Electric field and potential, SUMMARY Explain the science, H4 Electric potential, H4 Electric field.

**Current positioning inferred from source** Electric Field & Potential Simulation. Secondary terminology inferred from metadata: electric field; electric potential; electrostatics.

**Source strength and investigation scope** Separate signed field and scalar potential curves with co-located charge positions and a probe.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · Why can the potential be zero where the electric field is nonzero?

**Recommended primary** electric field and potential simulation

**Secondary and related terminology** two point charges; electrostatic superposition; E and V graphs; electric dipole.

**Long-tail queries to monitor** “why can the potential be zero where the electric field is nonzero?” and “electric field and potential simulation virtual lab”.

**Evidence and confidence** High. MIT TEAL covers point-charge field layouts and a PhET teaching activity pairs electric field with electric potential; OSL gives both along one axis. Autocomplete sample: “electric field and potential simulation”; “what is electric field and electric potential”; “what is electric field potential” [Electric field, electric potential and Coulomb's law | PhET Simulations](https://phet.colorado.edu/en/activities/7626) · [TEAL E&M E Field Configurations](https://web.mit.edu/8.02t/www/TEALsim/visualizations/electrostatics/ElectricFieldConfigurations/pcharges/pcharges.htm)

**Overlap** Capacitor RC addresses circuit voltage over time, with no point-charge calculation.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Move two point charges along an axis and compare electric field and electric potential graphs. Find where the field or potential cancels.


### Electromagnetic induction



**Canonical** [induction.html](https://open-science-learning.github.io/induction.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/induction.html)

**Current HTML title** Electromagnetic Induction Simulation | Open Science Learning

**Current description** Explore electromagnetic induction and investigate how changing magnetic flux affects induced electromotive force in a virtual laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Electromagnetic induction, SUMMARY Explain the science.

**Current positioning inferred from source** Electromagnetic Induction Simulation. Secondary terminology inferred from metadata: magnetic flux; induced electromotive force.

**Source strength and investigation scope** A moving magnet records a signed voltage trace, including zero at peak flux.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · What happens to induced EMF when a magnet moves through a coil?

**Recommended primary** electromagnetic induction simulation

**Secondary and related terminology** Faraday’s law; Lenz’s law; magnetic flux; coil; induced EMF.

**Long-tail queries to monitor** “what happens to induced EMF when a magnet moves through a coil?” and “electromagnetic induction simulation virtual lab”.

**Evidence and confidence** High. Physlabo uses magnet through a coil; AllVisualizer explicitly links Faraday and Lenz to flux and EMF. Autocomplete sample: “electromagnetic induction simulation”; “electromagnetic induction simulation phet”; “electromagnetic induction simulation software”; “electromagnetic induction simulation lab” [Electromagnetic Induction: a Magnet and a Coil — Simulator | Physlabo](https://physlabo.com/en/physics/electricity/magnetism/magnet-through-coil/) · [Faraday's Law and Lenz's Law Simulator: Flux and EMF](https://allvisualizer.com/physics-visualizer/simulations/faraday-induction)

**Overlap** Magnetic Force investigates a current in a field rather than a change in flux.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Move a magnet through a coil and compare magnetic flux with induced EMF. Change the coil turns or magnet speed to investigate Faraday’s law.


### Internal resistance



**Canonical** [internal-resistance.html](https://open-science-learning.github.io/internal-resistance.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/internal-resistance.html)

**Current HTML title** Internal Resistance of a Cell Simulation | Open Science Learning

**Current description** Investigate how internal resistance and external load affect terminal voltage and current in an interactive circuit laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Internal resistance, SUMMARY Explain the science.

**Current positioning inferred from source** Internal Resistance of a Cell Simulation. Secondary terminology inferred from metadata: external load; terminal voltage; current.

**Source strength and investigation scope** Straight-line loaded-source graph makes slope and intercept interpretable.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · How do the slope and intercept of a terminal-voltage graph give internal resistance and EMF?

**Recommended primary** cell EMF and internal resistance simulation

**Secondary and related terminology** terminal potential difference; terminal voltage; load current; lost volts.

**Long-tail queries to monitor** “how do the slope and intercept of a terminal-voltage graph give internal resistance and EMF?” and “cell EMF and internal resistance simulation virtual lab”.

**Evidence and confidence** Medium. Open STEM Lab ties cell EMF and internal resistance to a terminal-voltage/load-current graph, matching the slope-and-intercept task. Autocomplete sample: Empty suggestion list for this seed. [Cell EMF & Internal Resistance Experiment & Simulation | Open STEM Lab](https://openstemlab.org/physics/internal-resistance/)

**Overlap** Ohm’s Law is a fixed passive resistor; Potentiometer measures EMF at null.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Vary the load on a cell and plot terminal voltage against current. Use the graph’s slope and intercept to find internal resistance and EMF.


### Force on a current-carrying wire



**Canonical** [magnetic-force.html](https://open-science-learning.github.io/magnetic-force.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/magnetic-force.html)

**Current HTML title** Magnetic Force on a Current-Carrying Wire | Open Science Learning

**Current description** Investigate how current and magnetic field affect the force on a current-carrying wire in an interactive physics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Force on a current-carrying wire, SUMMARY Explain the science.

**Current positioning inferred from source** Magnetic Force on a Current-Carrying Wire. Secondary terminology inferred from metadata: current; magnetic field; force on a wire.

**Source strength and investigation scope** The tared balance, current reversal and angle input demonstrate force magnitude and reaction.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · How does the angle of a current-carrying wire affect the force in a magnetic field?

**Recommended primary** force on a current-carrying wire simulation

**Secondary and related terminology** magnetic force on a wire; motor effect; BIL sin θ; magnetic force balance.

**Long-tail queries to monitor** “how does the angle of a current-carrying wire affect the force in a magnetic field?” and “force on a current-carrying wire simulation virtual lab”.

**Evidence and confidence** High. Shiwam’s focuses on wire force; the hand-rule simulation is adjacent directional evidence. OSL additionally connects it to a balance reading. Autocomplete sample: “force on a current carrying wire simulation”; “force on a current carrying conductor simulation”; “magnetic force on a current carrying wire simulation”; “force on a current carrying conductor in a magnetic field simulation” [Force on a Current-Carrying Wire Simulation, Class 10 - Shiwam's Classes](https://shiwamsclass.com/lab/force-on-a-current-carrying-wire/) · [Fleming's Hand Rules & the Grip Rule Simulation](https://physicssimulation.org/simulations/hand-rules)

**Overlap** Induction focuses on induced EMF in a coil.

**Disposition P2** The existing page covers the topic. The proposal adds useful specificity with lower incremental priority. Description → Vary current, field strength and wire angle to investigate the motor effect. Use a tared balance to compare the force on the magnetic assembly.


### Ohm’s law



**Canonical** [ohms-law.html](https://open-science-learning.github.io/ohms-law.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/ohms-law.html)

**Current HTML title** Ohm’s Law Simulation | Open Science Learning

**Current description** Investigate the relationship between voltage, current and resistance and explore Ohm’s law using an interactive circuit laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Ohm’s law, SUMMARY Explain the science.

**Current positioning inferred from source** Ohm’s Law Simulation. Secondary terminology inferred from metadata: voltage; current; resistance.

**Source strength and investigation scope** A single ideal resistor isolates proportionality and resistance changes; early Search Console page impressions have no attributable query.

**Search audience and intent** Introductory secondary students and teachers; independent beginners. Run or assign an interactive investigation · How does changing voltage affect current through a fixed resistor?

**Recommended primary** Ohm’s law simulation

**Secondary and related terminology** current and voltage; potential difference; fixed resistor; virtual investigation.

**Long-tail queries to monitor** “how does changing voltage affect current through a fixed resistor?” and “Ohm’s law simulation virtual lab”.

**Evidence and confidence** High. PhET describes varying voltage or resistance independently. Open STEM Lab uses “experiment” and supplies an I–V graph. OSL displays current on an ammeter, so the graph phrase belongs to the competitor observation. Autocomplete sample: “ohm law simulation”; “ohm's law simulation practice”; “ohm's law simulation phet”; “ohm's law simulation online” [Ohm’s law Experiment & Simulation | Open STEM Lab](https://www.openstemlab.org/physics/ohms-law/) · [Ohm's Law | Circuits • Current • Voltage | PhET Simulations](https://phet.colorado.edu/qu/simulations/ohms-law) · [GCSE Physics Required practical activities Practicals](https://filestore.aqa.org.uk/resources/physics/AQA-8463-PRACTICALS.PDF#page=17)

**Overlap** Circuit Builder owns wiring; Resistivity owns wire geometry; Internal Resistance owns a loaded source.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Change the voltage across an ideal resistor and read the current on the ammeter. Predict what happens when you change resistance or double the voltage.


### Potential divider



**Canonical** [potential-divider.html](https://open-science-learning.github.io/potential-divider.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/potential-divider.html)

**Current HTML title** Potential Divider Circuit Simulation | Open Science Learning

**Current description** Investigate how resistor values affect output voltage in a potential divider circuit using an interactive electronics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Potential divider, SUMMARY Explain the science.

**Current positioning inferred from source** Potential Divider Circuit Simulation. Secondary terminology inferred from metadata: resistor values; output voltage.

**Source strength and investigation scope** Switchable sensors in either arm compare circuit placement with effectively unloaded output.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · How does putting a thermistor or LDR in the upper or lower arm change the output voltage?

**Recommended primary** potential divider circuit simulation

**Secondary and related terminology** voltage divider; LDR; thermistor; sensor circuit; output voltage.

**Long-tail queries to monitor** “how does putting a thermistor or LDR in the upper or lower arm change the output voltage?” and “potential divider circuit simulation virtual lab”.

**Evidence and confidence** High. Falstad labels the worked circuit “voltage divider”. The autocomplete sample returns both voltage divider and potential divider for the same seeded family. Autocomplete sample: “potential divider”; “potential divider formula”; “potential divider circuit”; “potential divider igcse” [Voltage Divider](https://falstad.com/circuit-java/e-voltdivide.html) · [Circuit Simulator Applet](https://falstad.com/circuit/)

**Overlap** Potentiometer owns an EMF null measurement, not resistor-divider sensor output.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Configure a potential divider (voltage divider) with resistors, an LDR or a thermistor. Compare how sensor position changes the output voltage.


### Potentiometer and null point



**Canonical** [potentiometer.html](https://open-science-learning.github.io/potentiometer.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/potentiometer.html)

**Current HTML title** Potentiometer & Null Point Simulation | Open Science Learning

**Current description** Explore the potentiometer principle and investigate how a null point can be used to compare potential differences in a virtual circuit.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Potentiometer and null point, SUMMARY Explain the science.

**Current positioning inferred from source** Potentiometer & Null Point Simulation. Secondary terminology inferred from metadata: null point; potential differences.

**Source strength and investigation scope** Moving contact and centre-zero galvanometer show a null and sign reversal; only one test cell is exposed at a time.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · How do we determine a cell’s EMF using the balance length of a potentiometer?

**Recommended primary** potentiometer null point simulation

**Secondary and related terminology** slide-wire potentiometer; balance length; cell EMF; galvanometer.

**Long-tail queries to monitor** “how do we determine a cell’s EMF using the balance length of a potentiometer?” and “potentiometer null point simulation virtual lab”.

**Evidence and confidence** Medium. Open STEM Lab and DCC use EMF comparison language. For OSL, “find a cell’s EMF” fits the single test cell and moveable contact. Autocomplete sample: Empty suggestion list for this seed. [Potentiometer EMF Comparison Experiment & Simulation | Open STEM Lab](https://www.openstemlab.org/physics/potentiometer-emf-comparison/) · [Potentiometer: Comparing Two EMFs — Simulation Lab | DCC Open](https://dikshaclasses.com/lab.php?sim=potentiometer-emf)

**Overlap** Potential Divider owns sensor output. Internal Resistance uses terminal voltage under load.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Move the contact along a slide-wire potentiometer. Find the galvanometer’s null point and use the balance length to determine a cell’s EMF.


### Resistance and resistivity



**Canonical** [resistivity.html](https://open-science-learning.github.io/resistivity.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/resistivity.html)

**Current HTML title** Electrical Resistance & Resistivity Simulation | Open Science Learning

**Current description** Investigate how material resistivity and conductor dimensions affect electrical resistance in an interactive physics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Resistance and resistivity, SUMMARY Explain the science.

**Current positioning inferred from source** Electrical Resistance & Resistivity Simulation. Secondary terminology inferred from metadata: material resistivity; conductor dimensions.

**Source strength and investigation scope** Wire material, length and cross-sectional area vary independently.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · How do wire length and cross-sectional area affect electrical resistance?

**Recommended primary** wire resistance and resistivity simulation

**Secondary and related terminology** resistance in a wire; wire length; cross-sectional area; R=ρL/A.

**Long-tail queries to monitor** “how do wire length and cross-sectional area affect electrical resistance?” and “wire resistance and resistivity simulation virtual lab”.

**Evidence and confidence** High. The PhET teacher guide names length, area and resistivity; AQA treats wire length as a practical variable. OSL also varies material and area. Autocomplete sample: “resistance in a wire”; “resistance in a wire formula”; “resistance in a wire required practical”; “resistance in a wire phet” [resistance-in-a-wire-html5-guide.pages](https://clixplatform.tiss.ac.in/softwares/DOER/PhET/files/teachers-guide/resistance-in-a-wire-html-guide.pdf#page=1) · [GCSE Physics Required practical activities Practicals](https://filestore.aqa.org.uk/resources/physics/AQA-8463-PRACTICALS.PDF#page=17)

**Overlap** Ohm’s Law varies voltage for a selected resistor; Potential Divider uses components in series.

**Disposition P2** The existing page covers the topic. The proposal adds useful specificity with lower incremental priority. Description → Compare resistance in wires of different materials, lengths and cross-sectional areas. See how each variable affects resistance.



## Thermodynamics

### First law of thermodynamics



**Canonical** [first-law.html](https://open-science-learning.github.io/first-law.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/first-law.html)

**Current HTML title** First Law of Thermodynamics Simulation | Open Science Learning

**Current description** Explore heat transfer, work and changes in internal energy using an interactive laboratory on the first law of thermodynamics.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 First law of thermodynamics, SUMMARY Explain the science.

**Current positioning inferred from source** First Law of Thermodynamics Simulation. Secondary terminology inferred from metadata: heat transfer; work; changes in internal energy.

**Source strength and investigation scope** Four named processes and a P–V path support heat and work comparisons with the existing sign convention.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · Compare heat, work and internal energy for isothermal and adiabatic changes on a P–V diagram

**Recommended primary** first law of thermodynamics simulation

**Secondary and related terminology** thermodynamic processes; pressure–volume diagram; internal energy; work done on gas.

**Long-tail queries to monitor** “compare heat, work and internal energy for isothermal and adiabatic changes on a P–V diagram” and “first law of thermodynamics simulation virtual lab”.

**Evidence and confidence** High. Physica offers a first-law model; College Board names thermodynamics as an AP Physics 2 unit. OSL’s four processes and work-sign convention justify specificity. Autocomplete sample: “first law of thermodynamics simulation”; “first law of thermodynamics phet simulation”; “first law of thermodynamics simple”; “first law of thermodynamics” [First Law of Thermodynamics · Physica](https://physica.knovay.com/first_law_simulator.html) · [AP Physics 2: Algebra-Based Course – AP Central | College Board](https://apcentral.collegeboard.org/courses/ap-physics-2)

**Overlap** Gas Laws owns equilibrium relations; Molecular RMS Speed owns molecular speed distribution.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Use a pressure–volume diagram to compare heat, work and internal energy in isothermal, isobaric, isochoric and adiabatic processes.


### Gas law laboratory



**Canonical** [gas-laws.html](https://open-science-learning.github.io/gas-laws.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/gas-laws.html)

**Current HTML title** Ideal Gas Laws Simulation | Open Science Learning

**Current description** Explore relationships between gas pressure, volume and temperature through controlled comparisons in an interactive physics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Gas law laboratory, SUMMARY Explain the science.

**Current positioning inferred from source** Ideal Gas Laws Simulation. Secondary terminology inferred from metadata: gas pressure; volume; temperature.

**Source strength and investigation scope** Piston and particle view connect the calculated pressure to controlled changes; avoid promising per-law graphs.

**Search audience and intent** Introductory secondary students and teachers; independent beginners. Run or assign an interactive investigation · How does pressure change with volume at fixed temperature in a gas piston?

**Recommended primary** ideal gas laws simulation

**Secondary and related terminology** Boyle’s law; Charles’s law; pressure law; pressure–volume–temperature.

**Long-tail queries to monitor** “how does pressure change with volume at fixed temperature in a gas piston?” and “ideal gas laws simulation virtual lab”.

**Evidence and confidence** High. Shiwam’s demonstrates named laws with a piston. Purdue documents the fixed-condition terminology. PhET supplies the P/V/T simulation vocabulary. Autocomplete sample: “gas laws simulation”; “gas laws simulation lab answer key”; “gas laws simulation lab”; “gas laws simulation answer key” [Boyle Charles Gay-Lussac Law Simulation, Class 11 - Shiwam's Classes](https://shiwamsclass.com/lab/boyle-law-charles-law-gay-lussac-law-simulation/) · [Gas Laws](https://chemed.chem.purdue.edu/genchem/topicreview/bp/ch4/gaslaws3.html) · [Gas Properties | PV Work • Hukum Gas Ideal • Difusi | PhET Simulations](https://phet.colorado.edu/in/simulations/gas-properties)

**Overlap** First Law tests energetic processes; RMS Speed tests speed distributions.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Intro → We use the piston to investigate Boyle’s law at fixed temperature and compare pressure at fixed volume as we change temperature. We can also find states at the same pressure to investigate Charles’s law. Description → Move a piston and vary temperature to investigate Boyle’s law and the pressure–temperature relationship in a fixed amount of gas. Keep PV=nRT and the existing challenge.


### Molecular RMS speed



**Canonical** [rms-speed.html](https://open-science-learning.github.io/rms-speed.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/rms-speed.html)

**Current HTML title** Molecular RMS Speed Simulation | Open Science Learning

**Current description** Explore molecular motion and investigate how temperature and molecular mass affect root mean square speed in an interactive gas laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Molecular RMS speed, SUMMARY Explain the science.

**Current positioning inferred from source** Molecular RMS Speed Simulation. Secondary terminology inferred from metadata: temperature; molecular mass; root mean square speed.

**Source strength and investigation scope** One curve compares the most probable and RMS speeds while the particle display is illustrative.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · How do temperature and molar mass change RMS and most probable molecular speed?

**Recommended primary** Maxwell–Boltzmann speed distribution simulation

**Secondary and related terminology** molecular RMS speed; root-mean-square speed; most probable speed; molar mass.

**Long-tail queries to monitor** “how do temperature and molar mass change RMS and most probable molecular speed?” and “Maxwell–Boltzmann speed distribution simulation virtual lab”.

**Evidence and confidence** High. PhET Gas Properties uses Maxwell–Boltzmann distribution terminology. OSL can make the most-probable versus RMS comparison explicit. Autocomplete sample: “maxwell boltzmann simulation”; “maxwell boltzmann distribution simulation”; “maxwell boltzmann curve simulation”; “maxwell-boltzmann distribution curve simulation” [Gas Properties | PV Work • Hukum Gas Ideal • Difusi | PhET Simulations](https://phet.colorado.edu/in/simulations/gas-properties) · [Lecture 17: Solid–Liquid Interfaces](https://www.ctcms.nist.gov/~cecamp/NIST05-afina.pdf#page=9)

**Overlap** Ideal Gas Laws owns bulk states; AC RLC uses electrical RMS.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Title → Maxwell–Boltzmann Distribution & Molecular RMS Speed Simulation. Description → Change gas temperature and molar mass. Compare the most probable and root-mean-square molecular speeds on a Maxwell–Boltzmann distribution.



## Quantum physics

### Atomic emission and absorption spectra



**Canonical** [line-spectra.html](https://open-science-learning.github.io/line-spectra.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/line-spectra.html)

**Current HTML title** Atomic Emission & Absorption Spectra Simulation | Open Science Learning

**Current description** Explore atomic emission and absorption spectra and investigate the relationship between spectral lines and atomic energy transitions.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Atomic emission and absorption spectra, H4 Experimental setup, H4 Detected visible spectrum, H4 All selected wavelengths (UV, visible and IR), H4 Hydrogen energy levels, H4 Select transitions, H4 Measured photon properties, SUMMARY Explain the science.

**Current positioning inferred from source** Atomic Emission & Absorption Spectra Simulation. Secondary terminology inferred from metadata: spectral lines; atomic energy transitions.

**Source strength and investigation scope** Custom transitions and series presets tie discrete energy levels to visible, UV and IR wavelengths.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · How do electron transitions produce hydrogen’s emission and absorption lines?

**Recommended primary** hydrogen emission and absorption spectra simulation

**Secondary and related terminology** hydrogen line spectrum; atomic energy levels; Balmer, Lyman and Paschen series.

**Long-tail queries to monitor** “how do electron transitions produce hydrogen’s emission and absorption lines?” and “hydrogen emission and absorption spectra simulation virtual lab”.

**Evidence and confidence** Medium. PhET connects hydrogen energy levels to spectrometer data. OSL’s named series and selected wavelengths are the precise fit. Autocomplete sample: Empty suggestion list for this seed. [Models of the Hydrogen Atom | Quantum Mechanics • Atomic Structure • Bohr Model | PhET Simulations](https://phet.colorado.edu/en/simulations/models-of-the-hydrogen-atom?locale=en)

**Overlap** Stellar Radius is a continuous blackbody spectrum; Photoelectric is electron ejection; Grating is order geometry.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Title → Hydrogen Emission & Absorption Spectra Simulation. Description → Select transitions between hydrogen energy levels and compare emission and absorption wavelengths. Explore the Balmer, Lyman and Paschen series.


### Photoelectric effect



**Canonical** [photoelectric.html](https://open-science-learning.github.io/photoelectric.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/photoelectric.html)

**Current HTML title** Photoelectric Effect Simulation | Open Science Learning

**Current description** Investigate how light frequency and intensity affect photoelectron emission and explore the photoelectric effect using experimental graphs.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Photoelectric effect laboratory, H3 Experimental graphs, SUMMARY Explain the science.

**Current positioning inferred from source** Photoelectric Effect Simulation. Secondary terminology inferred from metadata: light frequency and intensity; photoelectron emission; graphs.

**Source strength and investigation scope** Interactive metal, intensity and frequency controls plus measurement plots support comparison.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · How does frequency change stopping potential above the threshold frequency?

**Recommended primary** photoelectric effect simulation

**Secondary and related terminology** stopping potential; threshold frequency; work function; photoelectric current.

**Long-tail queries to monitor** “how does frequency change stopping potential above the threshold frequency?” and “photoelectric effect simulation virtual lab”.

**Evidence and confidence** High. PhET names the photoelectric effect and AZRS positions threshold frequency prominently; OSL has adjustable metal and recorded stopping-voltage measurements. Autocomplete sample: “photoelectric effect simulation”; “photoelectric effect simulation phet”; “photoelectric effect simulation online”; “photoelectric effect simulation virtual lab” [Photoelectric Effect Simulator - Threshold Frequency | AZRS Corp](https://www.azrscorp.com/quickfix/simulations/photoelectric-effect/) · [PhET | PhET Simulations](https://phet.colorado.edu/en/simulations/customize?subjects=physics)

**Overlap** Atomic Spectra owns transitions between bound energy levels.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Change light frequency, intensity and metal to investigate the photoelectric effect. Use the graphs to explore threshold frequency and stopping potential.



## Nuclear physics

### Alpha, beta and gamma decay



**Canonical** [nuclear-decay.html](https://open-science-learning.github.io/nuclear-decay.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/nuclear-decay.html)

**Current HTML title** Alpha, Beta & Gamma Decay Simulation | Open Science Learning

**Current description** Explore alpha, beta and gamma decay and investigate how nuclear transformations differ in an interactive nuclear physics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Alpha, beta and gamma decay, SUMMARY Explain the science.

**Current positioning inferred from source** Alpha, Beta & Gamma Decay Simulation. Secondary terminology inferred from metadata: alpha, beta and gamma decay; nuclear transformations.

**Source strength and investigation scope** Trigger individual transformations and inspect the schematic nuclear composition and equations.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · How do alpha, beta-minus, beta-plus and gamma decay change the nucleus?

**Recommended primary** alpha beta gamma decay simulation

**Secondary and related terminology** nuclear transformations; nuclear decay equations; beta minus; beta plus; daughter nucleus.

**Long-tail queries to monitor** “how do alpha, beta-minus, beta-plus and gamma decay change the nucleus?” and “alpha beta gamma decay simulation virtual lab”.

**Evidence and confidence** High. VariableVista foregrounds individual decay events and nuclear equations; the DOE material supplies terminology for nuclear transformations. Autocomplete sample: “alpha beta gamma decay simulation”; “alpha beta gamma radiation simulation”; “alpha beta gamma radiation animation”; “alpha beta gamma decay examples” [Nuclear Decay Lab | VariableVista](https://variablevista.com/models/nuclear-decay-lab/) · [DOE-HDBK-1122-99; Radiological Control Technician Training](https://www.energy.gov/documents/doe-hdbk-1122-99studyguidemodule106pdf#page=13)

**Overlap** Radioactive Decay owns statistical half-life; PET develops coincident photons after beta-plus decay.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Trigger alpha, beta-minus, beta-plus or gamma decay and compare changes to the nucleus. Follow the emitted particles and nuclear transformations.


### PET scanning laboratory



**Canonical** [pet-scanning.html](https://open-science-learning.github.io/pet-scanning.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/pet-scanning.html)

**Current HTML title** PET Scanning Physics Simulation | Open Science Learning

**Current description** Explore the physics of positron emission tomography, annihilation photons and coincidence detection in an interactive medical physics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 PET scanning laboratory, SUMMARY Explain the science.

**Current positioning inferred from source** PET Scanning Physics Simulation. Secondary terminology inferred from metadata: positron emission tomography; annihilation photons; coincidence.

**Source strength and investigation scope** Learners move a hotspot, fire a single coincidence or accumulate lines of response in a 2D model.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · How do coincident 511 keV photons locate a PET tracer hotspot?

**Recommended primary** positron emission tomography physics simulation

**Secondary and related terminology** PET scan physics; annihilation photons; coincidence detection; line of response.

**Long-tail queries to monitor** “how do coincident 511 keV photons locate a PET tracer hotspot?” and “positron emission tomography physics simulation virtual lab”.

**Evidence and confidence** Medium. The browser PET example and University of Michigan notes corroborate coincidence detection and lines of response. Clinical scan preparation is outside the educational intent. Autocomplete sample: Empty suggestion list for this seed. [PET Scanner: Coincidence Detection | mysimulator.uk](https://www.mysimulator.uk/medtech/pet-scanner-coincidence-detection-line-of-response-reconstruction-lab/) · [Biomedical Physics with Applications to Disease (BPAD)](https://socr.umich.edu/BPAD1/BPAD1_notes/BPAD1_Chap06_NuclearMedicine_PET_SPECT.html)

**Overlap** Nuclear Decay owns transformations; X-Ray Attenuation owns transmission.

**Disposition P1** The existing page covers the topic. The proposed wording surfaces a supported investigation or corrects the relative emphasis. Description → Explore positron emission tomography (PET). Detect coincident 511 keV photons and use lines of response to locate a simulated tracer hotspot.


### Radioactive decay and half-life



**Canonical** [radioactive-decay.html](https://open-science-learning.github.io/radioactive-decay.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/radioactive-decay.html)

**Current HTML title** Radioactive Decay & Half-Life Simulation | Open Science Learning

**Current description** Explore radioactive decay, random nuclear events and half-life by observing changes in the number of undecayed nuclei over time.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Radioactive decay and half-life, SUMMARY Explain the science.

**Current positioning inferred from source** Radioactive Decay & Half-Life Simulation. Secondary terminology inferred from metadata: random nuclear events; half-life; undecayed nuclei.

**Source strength and investigation scope** Start new finite samples and compare their statistical variation with the expected curve.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · Why do repeated half-life simulations with the same settings give different results?

**Recommended primary** radioactive decay and half-life simulation

**Secondary and related terminology** exponential decay curve; stochastic nuclear decay; undecayed nuclei; ideal count.

**Long-tail queries to monitor** “why do repeated half-life simulations with the same settings give different results?” and “radioactive decay and half-life simulation virtual lab”.

**Evidence and confidence** High. DCC names the half-life experiment. VariableVista combines decay transformations and half-life, illustrating the overlap avoided by OSL’s two distinct pages. Autocomplete sample: “radioactive decay half life simulation”; “what is half life radioactive decay” [Law of Radioactive Decay and Half-Life — Simulation Lab | DCC Open](https://dikshaclasses.com/lab.php?sim=radioactive-decay) · [Nuclear Decay Lab | VariableVista](https://variablevista.com/models/nuclear-decay-lab/)

**Overlap** Nuclear Decay owns individual alpha, beta and gamma transformations; X-Ray uses thickness instead of time.

**Disposition P2** The existing page covers the topic. The proposal adds useful specificity with lower incremental priority. Description → Run repeated radioactive decay trials and compare the number of undecayed nuclei with the expected half-life curve. Change the sample size or half-life.


### X-ray attenuation



**Canonical** [xray.html](https://open-science-learning.github.io/xray.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/xray.html)

**Current HTML title** X-Ray Attenuation Simulation | Open Science Learning

**Current description** Investigate how material thickness and attenuation coefficient affect X-ray transmission in an interactive medical physics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 X-ray attenuation, SUMMARY Explain the science.

**Current positioning inferred from source** X-Ray Attenuation Simulation. Secondary terminology inferred from metadata: material thickness; attenuation coefficient; X-ray transmission.

**Source strength and investigation scope** Vary one attenuation coefficient and absorber thickness in a simple normal-incidence model.

**Search audience and intent** Secondary students and teachers; independent learners with introductory physics. Run or assign an interactive investigation · What thickness reduces X-ray intensity by half for a given attenuation coefficient?

**Recommended primary** X-ray attenuation simulation

**Secondary and related terminology** linear attenuation coefficient; exponential attenuation; transmitted intensity; half-value layer.

**Long-tail queries to monitor** “what thickness reduces X-ray intensity by half for a given attenuation coefficient?” and “X-ray attenuation simulation virtual lab”.

**Evidence and confidence** Medium. Cyril Voyant explicitly pairs attenuation with half-value layer and a worked transmission relation. VideoPhysics positions a related through-layers simulation. Autocomplete sample: “x ray absorption simulation”; “what is x ray attenuation”; “x ray attenuation meaning”; “define attenuation in radiology” [Attenuation and half-value layer: interactive simulator](https://www.cyrilvoyant.com/tools/attenuation-half-value-layer/) · [X-ray Attenuation Through Layers Simulator - Interactive Physics Tool | VideoPhysics](https://videophysics.com/xray-attenuation-layers)

**Overlap** Acoustic Impedance owns boundary mismatch; Radioactive Decay owns half-life over elapsed time.

**Disposition P2** The existing page covers the topic. The proposal adds useful specificity with lower incremental priority. Explain the science addition → We call the thickness that halves the transmitted intensity the half-value layer. In this model it equals ln(2) divided by the linear attenuation coefficient. Keep the existing model assumptions and description.



## Astrophysics

### Hubble’s law



**Canonical** [hubble-law.html](https://open-science-learning.github.io/hubble-law.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/hubble-law.html)

**Current HTML title** Hubble’s Law & Redshift Simulation | Open Science Learning

**Current description** Investigate the relationship between galaxy distance and recession velocity, explore redshift and compare measurements with Hubble’s law.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Hubble’s law, SUMMARY Explain the science.

**Current positioning inferred from source** Hubble’s Law & Redshift Simulation. Secondary terminology inferred from metadata: galaxy distance; recession velocity; redshift.

**Source strength and investigation scope** Measurements include adjustable peculiar-velocity scatter and the assumed Hubble line.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · How does peculiar velocity affect the slope and scatter of a Hubble diagram?

**Recommended primary** Hubble’s law and redshift simulation

**Secondary and related terminology** Hubble–Lemaître law; Hubble constant; galaxy recession velocity; distance–velocity graph.

**Long-tail queries to monitor** “how does peculiar velocity affect the slope and scatter of a Hubble diagram?” and “Hubble’s law and redshift simulation virtual lab”.

**Evidence and confidence** Medium. The University of Washington lab translates spectral redshift into recession velocity; OSL lets the learner vary the peculiar-velocity spread in a model. Autocomplete sample: Empty suggestion list for this seed. [The Hubble Law: Measurements of Velocities and Distances](https://depts.washington.edu/astroed/HubbleLaw/measurements.html)

**Overlap** Doppler is sound; Line Spectra provides rest wavelengths as a related skill.

**Disposition Keep** The existing wording already identifies the appropriate intent. Retain page-specific copy. Existing metadata already names distance, recession velocity and redshift. Keep the nearby-universe qualification in the body.


### Stellar radius: Wien and Stefan–Boltzmann laws



**Canonical** [stellar-radius.html](https://open-science-learning.github.io/stellar-radius.html) · [Pinned HTML](https://github.com/Open-Science-Learning/open-science-learning.github.io/blob/a65effa9ca797a397fa9abf747136d2a3d32c48e/stellar-radius.html)

**Current HTML title** Stellar Radius & Blackbody Radiation Simulation | Open Science Learning

**Current description** Investigate stellar radius, temperature and luminosity using Wien’s law and the Stefan–Boltzmann law in an interactive astrophysics laboratory.

**Current H1 and heading structure** Absent in raw HTML; first heading is H3. H3 Stellar radius: Wien and Stefan–Boltzmann laws, SUMMARY Explain the science.

**Current positioning inferred from source** Stellar Radius & Blackbody Radiation Simulation. Secondary terminology inferred from metadata: temperature; luminosity; Wien’s law; Stefan–Boltzmann law.

**Source strength and investigation scope** Calculated radius is compared with the Sun while the normalised spectrum shows peak shift.

**Search audience and intent** Senior-secondary students and teachers; independent learners with prerequisite physics. Run or assign an interactive investigation · How do we estimate a star’s radius from its temperature and luminosity?

**Recommended primary** stellar radius and blackbody radiation simulation

**Secondary and related terminology** Wien’s displacement law; Stefan–Boltzmann law; stellar luminosity; temperature.

**Long-tail queries to monitor** “how do we estimate a star’s radius from its temperature and luminosity?” and “stellar radius and blackbody radiation simulation virtual lab”.

**Evidence and confidence** Medium. Nebraska’s blackbody lab relates curve and temperature. OSL adds luminosity to calculate a stellar radius and compare it with the Sun. Autocomplete sample: Empty suggestion list for this seed. [Blackbody Curves & UBV Filters - NAAP](https://astro.unl.edu/naap/blackbody/blackbody.html)

**Overlap** Atomic Spectra owns discrete emission and absorption lines.

**Disposition Keep** The existing wording already identifies the appropriate intent. Retain page-specific copy. The title identifies the radius task and the description already names both laws.



## Search monitoring and next eligible task

- **13 December 2026 NZDT dashboard checkpoint, supplied by the site owner.** Google and Bing ownership verified. Bing previously processed the sitemap and discovered 44 URLs. Google’s first performance export showed four impressions and zero clicks, with the homepage and Ohm’s Law represented and useful queries unavailable. Page indexing displayed zero, while individual URL Inspection confirmed indexing for inspected URLs. The Google Sitemaps entry said “Couldn't fetch”, last read 9 December, zero discovered pages. Sitemap URL Inspection said “URL is on Google”, with successful Googlebot smartphone fetch on 10 December at 7:32:55 pm NZDT, crawl and indexing permitted, and the inspected URL selected as canonical. The existing sitemap was resubmitted 13 December, replacing the entry. This snapshot supplies separate dashboard observations and no count of 44 indexed pages.
- **Public corroboration.** The sitemap returned HTTP 200 on the audited production revision, with 44 unique page locations and an exact pinned Git blob match. Continue treating the Google processing discrepancy as external monitoring. Keep the existing sitemap in place.
- **Weekly during initial indexing.** Capture Google Sitemaps, aggregate Page indexing, individually inspected URLs and Bing sitemap and index observations. Keep date read, next processing or error details, indexed and excluded totals and inspection samples distinct. Check direct serving only when a concrete change or incident warrants it.
- **Monthly as data becomes adequate.** In Search Console and Bing Webmaster Tools, compare equal completed date ranges by search surface and geography. Export impressions, clicks, CTR, average position, landing page and query. Join reported query/page rows to this mapping. Track unmapped queries and overlapping URLs, leaving suppressed data unavailable. Cloudflare Web Analytics supplies supplementary landing-page and geography context and available referrer information. Treat organic attribution and query metrics as search-console measures. Keep account data out of the public repo.
- **Implementation record.** Approved website copy is implemented on the candidate branch. The audit’s successful HTTP and source comparisons are baseline evidence only. They are independent of implementation certification and subsequent organic search outcomes.
- **Next eligible task.** Obtain integration authorisation for the certified website payload, reverify current ancestry and complete post-integration production checks. Main Stage 6 classroom evaluation remains outside this workstream.

## SEO-8E implementation record

P1 and P2 were implemented together, including the homepage headline, the Gas Laws introduction and the X-Ray half-value-layer explanation. The Gas Laws introduction retains a direction to drag the piston left or right. Updated HTML, Open Graph, Twitter and JSON-LD values are aligned. Contextual anchors were made more specific for the two collision intents and the two decay intents. Catalogue search matches the approved spelling and terminology aliases without changing the tile labels or existing grouping. All 43 laboratory titles are native H1 headings and the affected subordinate headings use H2. Existing laboratory heading styles and feedback form labels carry forward.

The pre-existing homepage regression failure came from an assertion that expected the page's initial disclosure state after pressing Enter on the second summary. With all groups initially closed, Enter should open just that group. The revised test checks the initial state, the opened group and closing it with Enter a second time. The site keeps its approved collapsed default.

The persistent raw description inventory now checks the approved descriptions. The browser suites check all three pairs of search aliases with combined level filters and a native H1 in the main content. Canonicals, sitemap, crawl rules, model calculations and lab controls were preserved. Candidate verification and production integration are tracked under SEO-8F.

### Candidate verification checkpoint

The dedicated project account pushed the executable candidate `5ad5da360ac586152c90bfd1f7574274f4f7c71a` to [draft PR #18](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/18). Local raw checks validated 44 unique titles and descriptions, 44 canonicals, robots, sitemap, 168 crawlable edges and 43 labs at depth one. Raw HTML comparison confirmed seven title changes, 33 description changes and exact script preservation on the 43 laboratory pages. Chromium, Firefox and WebKit each passed rendered metadata and navigation, 89 accessibility checks and 1,031 browser science assertions. The computed laboratory title styles matched the production baseline at 1280, 768 and 390 pixels in all three engines. The three copy changes were inspected in 27 captures across those sizes and engines.

The initial [three-engine CI run 48988050991](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/48988050991) progressed past the fixed homepage checks and failed in the historical Stage 4E test at the First Law pressure-axis combobox. Its locator expected an obsolete label. After selecting the current named combobox, the test also needed to reflect the actual Tab sequence through Transfer heat and Reset. The test-only follow-up keeps the keyboard order, selection change and focus visibility assertions.

The final regression and benchmark reconciliation are recorded below. Integration and production verification require separate authorisation.

## SEO-8F pre-integration certification — 13 December 2026 NZDT

The certified website and tests are from candidate `0a6ae325fdfd5b7aae2f099ec103a1aa084c2c90`, paired with production baseline `a6b1d42acbb3593bcc2dd94134fe25cb9883f305`. The baseline archive matches the 44 previously verified production HTML files. The [regression run](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/48989990309) passed in Chromium, Firefox and WebKit with successful SEO, responsive, accessibility, science and anonymity checks. Job logs and screenshot manifests name CI merge `a36857626dd0b46d8869986112f8d6a4289ea56c`. GitHub’s comparison confirmed that merge and the candidate have identical trees.

### Artifact reconciliation

I retrieved all 54 GitHub archives and matched ZIP byte lengths, advertised SHA-256 hashes and entry counts against job logs. ZIP CRC checks and PNG structural verification passed for 1,948 images. Twelve JSON manifests matched the tested merge, browser and available evidence. All 633 manifest-declared image hashes matched, including 387 science-explanation screenshots spanning 43 labs and three widths in each of three browsers. The Chromium Stage 4E archive contains one documented additional touch capture. I reviewed the changed homepage, Gas Laws and X-ray copy in 27 CI captures and checked 63 visible link-label instances across 54 more captures. Six ambiguous OCR readings were resolved by inspecting the corresponding images.

### Paired benchmarks

The local Chromium performance comparison measured 516 cold, 516 warm and 300 outlier observations. The resource-transfer sums reconciled in all 1,332 observations. Median per-lab load changed +0.25% on desktop and +3.97% on mobile. Across the 564 animation windows the frame interval median was 16.7 ms on each revision. The baseline and candidate had 5 and 8 frame intervals above 50 ms and 9 and 7 long tasks, respectively. The report measures `5ad5da360ac586152c90bfd1f7574274f4f7c71a`, which matches the certified candidate’s website bytes. Raw report SHA-256 `6961b06679ec8a1c11b95ca7d34037af5de46c16615e9e5b35273a886976e75b`.

All nine local paired stability shards passed. I reconciled 516 ordinary sessions, 173,556 control operations, 96 targeted interaction sessions and 48 Chromium retention sessions. The per-page comparisons match the raw checkpoints. Both revisions had 13 as the maximum additional listener count and 18 as the maximum additional node count in retention runs. All Chromium retention checkpoints recorded one document. Aggregate median settled heap was 2,446,202 bytes on the baseline and 2,446,306 bytes on the candidate. The RMS Speed shard had a larger measured heap increase from its lower initial reading, with settled medians of 2,555,894 and 2,556,120 bytes respectively. Firefox and WebKit do not expose the Chromium heap, document and listener counters in this harness.

| Engine | Baseline mean control round | Candidate mean control round | Median expand and collapse time on both revisions |
| --- | ---: | ---: | ---: |
| Chromium 158.0.8127.0 | 128.409 ms | 128.774 ms | 33.3 ms |
| Firefox 159.0 | 175.714 ms | 180.988 ms | 33.0 ms |
| WebKit 27.2 | 185.612 ms | 192.367 ms | 33.0 ms |

These timing measurements describe parallel runs on one local host. The evidence package contains all nine stability reports, performance data and reconciliation inventories. Package SHA-256 `d4906192a24970f2af9771e9367ea65eef8f57530ebe6ade986f9b81438914a0`.

Pre-integration evidence is complete. [PR #18](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/18) awaits integration authorisation. Production deployment and its post-integration checks remain pending.

### SEO-8 integration and production verification

Integration was authorised and [PR #18](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/18) merged into `main` as `c17242ea261336c51153e115c7280fd135e738f6`. The [GitHub Pages deployment](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/48996387202) and [production verification](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/48996388714) succeeded. The pull request records 59 exact live HTTP byte matches and Chromium checks across all 44 rendered pages. Post-merge regression and paired performance and stability workflows also succeeded. SEO-8 integration and production verification are complete.

# Visual Inspection Protocol

This protocol standardises screenshot capture, artifact tracking, and human/reviewer inspection across **Stage 14**, **Stage 15**, and deferred **Stage 12**.

## 1. Screenshot Lifecycle States (Separate from Evidence Tiers)

Screenshot workflow states describe **artifact handling**, not verification strength. Track all four states separately and never report a later state until it actually happens:

1. **Generated:** The automated workflow or script executed and wrote the image file(s).
2. **Available:** The image file(s) or CI artifact were successfully uploaded and are retrievable for viewing.
3. **Inspected:** A reviewer actually opened and visually examined each image against the inspection criteria below.
4. **Findings recorded:** Specific visual passes, defects, or qualifications observed during inspection were logged in the stage audit ledger.

Generating or uploading screenshots never counts as inspecting them. Once inspected, the resulting observation is recorded with verification dimension `E4-VISUAL`.

## 2. Mandatory Viewport Matrix

Assess every modified laboratory at all three standard viewports:

| Viewport | Width | Primary Inspection Focus |
| --- | --- | --- |
| **Desktop** | `1440 px` | Primary visual hierarchy, graph-to-apparatus relationship, control proximity, label spacing, no clipped/crowded cards |
| **Tablet** | `768 px` | Intermediate wrapping, touch-target usability, camera/canvas proportions, side-by-side vs. stacked transitions |
| **Mobile** | `390 px` | Stacking order, zero horizontal overflow, readable labels/numerical values, unobstructed controls, touch usability |

## 3. Meaningful Interaction States (Not Initial Load Only)

Inspect the states that actually exercise the laboratory's teaching purpose:
- Default / initial load state.
- At least one non-default parameter state showing a clear physical change.
- Extreme valid input state(s) (minimum, maximum, zero/null limit, or clipping boundary where applicable).
- Mode/configuration comparisons (e.g., AC vs. DC, ideal vs. real diode, real vs. virtual image, motor vs. generator, C-only / L-only / R-L-C).
- Dynamic/changing state (e.g., active current flow, midpoint/dead point, stretched wave crests) to verify readouts and visual cues stay aligned.
- Fallback/2D state where a laboratory offers both 3D and 2D views.

## 4. Additional Matrix for 3D Laboratories

For every 3D laboratory, inspect:
- **Default view** (landing orientation).
- **Top view** (where applicable).
- **Side or end-on inspection view** (and any dedicated inspection view such as brush/commutator contact).
- **Representative intermediate camera orientations** (non-axis angles where depth sorting and overlap bugs surface).
- **Extreme but valid camera orientations** (pitch bounds, opposite/rear yaw angles).
- **High-overlap states** where labels, force arrows, direction indicators, leads, or apparatus compete for space.
- **Moving/changing states** (rotating coil, moving magnet, changing field strength, expanding separation) confirming annotations remain legible and physically attached.

## 5. What to Check in Every Inspected Screenshot
- Apparatus, graphs, and numerical readouts agree visually.
- Zero text truncation, clipping, or overlapping labels/arrows.
- High-contrast text over backgrounds (no low-contrast values over dark/complex geometry).
- Consistent colour palette and colour-vision accessibility (colour never carries meaning alone).
- Stable card/container sizing between states.
- Clear visual distinction between real physical elements and virtual/schematic guides.
- Meaningful desktop and mobile stacking order (controls stay visually connected to what they change).

## 6. Screenshot Inspection Log Template

| Lab | Viewport | State / Camera Angle | Filename / Artifact ID | Generated | Available | Inspected | Findings Recorded | Key Observation / Ledger Finding ID |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `<lab.html>` | `1440 px` | Default | `<name.png>` / `<id>` | Yes/No | Yes/No | Yes/No | Yes/No | |

# Control-Justification Audit Checklist

Every laboratory reviewed under Stage 14, Stage 15, or deferred Stage 12 must audit each learner-facing control (sliders, dropdowns, toggles, radio groups, tabs, and action buttons).

Controls that do not contribute meaningfully to the learning objective should be refined or removed rather than carried forward by inertia.

## Six Mandatory Audit Questions (Per Control)

For every control, record:
1. **Physical quantity or condition:** What physical quantity, circuit state, optical element, or viewing condition does it represent?
2. **Intended learner discovery:** What specific relationship or concept is the learner expected to discover by changing it?
3. **Meaningful & distinguishable effect:** Does changing this control produce a clear, distinguishable visual and/or numerical effect?
4. **Simpler alternative:** Can the same learning objective be achieved more clearly without this control?
5. **Default & range appropriateness:** Are the default value, step size, min/max bounds, and units physically valid and pedagogically useful?
6. **Desktop & mobile clarity:** Is the label, unit, placement, and interaction target clear at both `1440 px` and `390 px`?

## Audit Table Template

| Control ID & Label | Type | 1. Physical Quantity / Condition | 2. Intended Discovery | 3. Distinguishable Effect | 4. Simpler Alternative? | 5. Default & Range OK? | 6. Desktop / Mobile Clarity | Disposition (`Keep` / `Refine` / `Remove`) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `#example-id` (`Label`) | `range` / `select` / `checkbox` / `button` | | | | | | | |

## Disposition Criteria
- **Keep:** Directly supports a core learning objective, produces a clear effect, has appropriate bounds/labels, and cannot be removed without weakening understanding.
- **Refine:** Pedagogically justified, but label, units, precision, range, default, placement, or visual linkage needs improvement.
- **Remove:** Redundant, behaves identically to another option, introduces unnecessary complexity, or obscures the central concept.

## Test-Contract Migration Note Template (Required for Any `Remove` or Breaking `Refine`)

Whenever a control is removed, renamed, or changed in a way that alters existing test expectations, document it immediately below the audit table:

| Removed / Changed Control | Existing Test File(s) & Assertion(s) | Action (`Retired` / `Migrated`) | Replacement Check & Rationale |
| --- | --- | --- | --- |
| `#example-id` | `tests/...` | | |

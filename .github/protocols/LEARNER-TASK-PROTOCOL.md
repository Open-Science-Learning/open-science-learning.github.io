# Learner-Task Evaluation Protocol

Automated checks can prove that a slider updates a DOM value. This protocol evaluates whether a learner can actually use the laboratory to investigate a meaningful physical relationship and reach the right scientific conclusion.

## 1. Required Task Count
Define **2 to 4 concrete learner tasks** per laboratory before implementation review (more for major conceptual redesigns such as `hubble-law.html`).

## 2. Standard Task Categories
Select tasks covering relevant categories from:
1. **Predict before changing:** Ask the learner to predict the outcome before toggling a mode or moving a control, then verify the lab clearly confirms or challenges that prediction.
2. **Controlled variable investigation:** Change one variable while holding others constant; confirm the effect is isolated and observable.
3. **Observe and explain:** Identify a physical phenomenon in the visualisation and link it accurately to the displayed explanation.
4. **Graph-to-concept interpretation:** Read a relationship, slope, cutoff, phase difference, or envelope directly from a graph and match it to the apparatus/animation.
5. **Configuration comparison:** Compare two distinct configurations (e.g., ideal vs. real diode, slip rings vs. split-ring commutator, AC vs. steady-state DC, C-only vs. R-L-C).
6. **Model vs. reality boundary:** Explain how the simplified pedagogical model differs from a real physical system.

## 3. Learner-Task Evaluation Table Template

| Task ID | Category | Learner Prompt (What the Learner Does) | Expected Physical Observation & Conclusion | Interface Support (`Pass` / `Partial` / `Fail`) | Scientific Interpretation Accurate? | Evidence (`E1`-`E6`) | Notes / Linked Finding |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `LT-1` | Predict / Compare / etc. | | | | Yes / No | | |

## 4. Evaluation Questions
For each task, verify:
- Can the learner tell where to look on both desktop (`1440 px`) and mobile (`390 px`)?
- Does the change happen visibly without requiring hunting through off-screen cards?
- Do numerical values, graphs, arrows, and animations tell one consistent story?
- Could a typical learner misread the visual or wording and form the wrong mental model?
- Is the task verifiable using the current controls without adding unnecessary complexity?

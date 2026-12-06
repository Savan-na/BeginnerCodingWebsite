# Decision: align homepage demos and rotate current screenshots

Status: requested by the product owner on 7 December 2026. This refines the homepage presentation in the [product specification](../../Product_Specification_v1.0.md), [decision 0011](0011-quick-practice-and-homepage.md), and [decision 0018](0018-student-test-quick-practice-refinements.md). It does not change learning answers, evidence or completion.

- Each demo's right-hand heading starts at the top of its left-hand visual. A one-line gap separates it from a more concrete explanation. The explanation remains within the visual's height at the tested desktop width; narrow layouts stack the visual above the text.
- “12 Ways to think” is one heading with one typeface and size.
- The Quick Start picture cycles through current screenshots of the first three distinct Quick Practice questions. It changes only while visible and stays on the first frame when reduced motion is requested. The entire Quick Start box remains a single link.
- Basics, Combined and Advanced pictures are recaptured from the current pages. The capture script waits for the Combined editor before saving, so a loading placeholder cannot become the homepage image.
- These pictures are illustrations. They do not run code, create learning evidence or imply that every question is shown in the carousel.

Verification: check screenshot files against the current page, title alignment and paragraph bounds, image loading, timed rotation and reduced-motion stillness, links, keyboard navigation and production build.

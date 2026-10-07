# M1.2: frozen Loops and builtin-average content

Authority: the root [product specification](../../Product_Specification_v1.0.md), particularly Sections 8–15, 18–23 and AC-08–18 / AC-30, the [approved policy](../decisions/0001-v01-implementation-policy.md), and the product owner's explicit M1.2 approval. The frozen [curriculum map](../v0.1-curriculum-map.md) and [content inventory](../v0.1-content-inventory.md) supply IDs and authored contracts. This is implementation documentation, not a replacement specification.

## Content composition

`content/m12-curriculum.ts` composes the M1.1 registry with the eight frozen Loop skills, four additional patterns, four additional contexts and two transfer relationships. Version 2 identifies this content composition; it does not migrate historic evidence. `content/curriculum.ts` and its M1.1 validation view remain unchanged. The full composition contains 17 canonical skills, two compatibility records, six patterns, eight contexts, nine workspaces, twenty micros and three transfer declarations.

`content/families/workspaces.ts` declaratively authors six fixed-script contracts, graphs, phrase mappings, compact presentations, five Hint categories, planning defaults and assessment profiles. Stable IDs derive from each frozen problem ID and semantic role. It contains no successive answer-line queue. Average SUM and COUNT have independent prerequisites; one distinct stored division is one atomic assignment, followed by output. The average presentation exposes those branches without duplicating the storage assignment into an extra code action.

`content/interactions/loops.ts` contains exactly the eight frozen micros. The existing typed micro schema, pure evaluator and inspection renderer are reused. Real bounded worker execution supports the authored trace fixtures. The manipulation fixture permits only stops 2, 3 and 4. The inspection route is a content harness, not a session planner, timed mode or eligibility override.

## Recognition boundary

`analyseCollections` runs outside React/Monaco and consumes a real Tree-sitter syntax snapshot. It dispatches only exact known problem/content versions under `loop-structural-v1` or `builtin-average-structural-v1`. The existing addition and multiplication recognisers retain their earlier paths.

Supported forms are one ordinary non-empty literal numeric list, ordinary scalar assignments, one direct collection `for`, `pass` as a shell placeholder, one required body print or an accumulator update, and final stored-result output. Accumulation accepts `total += item`, `total = total + item` and the commuted addition. Initialisation is once-only zero before the loop; collection and initialisation may swap safely. Resetting or replacing the total does not establish accumulation. Builtin aggregation cannot establish explicit loop construction.

The boundary family supports an indexed zero-start `range(len(collection))` or `range(len(collection) + 1)`, including explicit zero as the first range argument, with one body `print(collection[index])`. Average supports named `sum(collection)` and `len(collection)`, named total divided by named count, distinct stored quotient and output of that quotient. SUM and COUNT may swap. Learner names, Unicode identifiers and harmless parentheses are preserved. Required builtin names must be unshadowed.

Unsupported valid Python—aliases needing further provenance, comprehensions, imports, conditions, functions, while/nested/multiple loops and unfamiliar expressions—returns uncertainty, remains editable and can still Run. Incomplete syntax retains earlier supported ranges but blocks further semantic selection until constrained recovery or authored help. Structural evidence does not execute code or assert fixed-data output correctness.

## One-operation editing

`planCollectionEdit` extends the existing pure planner dispatch. The selector, planner, application boundary and learner flow retain their typed proposal/edit contracts and source/version/runtime correlation. A successful candidate advances exactly one graph step after an in-memory reparse and recognition. Prior completed supported evidence must remain, and every byte outside the chosen source region is preserved. Monaco application remains in the approved guarded adapter, not this planner.

Insertion follows dependency source ranges. A loop shell is one valid header plus an indented `pass`; it establishes the header only, never the required body. A body insertion replaces only the sole `pass` token and preserves its whitespace prefix and comment. A learner-authored body is not replaced on a guess. Output follows the complete loop or stored average. Shared statement lines, mixed line endings and ambiguous placement fall back to authored help. Uniform spaces/tabs and LF/CRLF are preserved; the planner does not reformat a file.

Learner-established names are reused from exact source ranges, including their original Unicode spelling. New names use authored defaults with deterministic `_2`, `_3`, … collision suffixes. Occupancy checks use Python-compatible NFKC normalisation across syntax identifiers; no existing name is renamed.

Constrained incomplete headers and named average division can propose an acceptance-required repair. Missing iterable/value/provenance is ambiguous and produces help. General NameError typo correction is not implemented. L3 assistance is a repair of the authored supported boundary, not an automatic reconstruction of an arbitrary deleted indexed program. Unsupported L3 partial rewrites receive help.

## Boundary diagnosis and consent

The one authored rule `off_by_one_boundary` is separate from the existing technical error registry. Its predicate `indexed-length-plus-one-v1` requires all of:

- Exact current problem, content, source and recognition policy correlation, with no recognition issues or syntax errors.
- A proved literal integer collection, zero-start range with excluded length-plus-one stop, and a sole matching indexed print body.
- Latest matching failed execution with standard `IndexError: list index out of range`, the actual body error line, and stdout containing exactly all valid collection items in order.
- For trace-mode evidence, an actual exception event at that body line with the captured index equal to collection length.

Normal Run has no captured locals. In that mode, the complete supported structure, exact valid-output prefix and actual error location prove the next invalid index; the diagnosis does not claim to have captured a normal-Run variable value. Unknown subscripts, extra body actions, different bounds, stale execution or IndexError alone cannot trigger it.

The UI separately reparses current source for the pedagogical paragraph. The existing technical Python error and explanation remain intact. Every editor revision, including restoring text through Undo, invalidates runtime authority through the existing assessment snapshot. L3 passes runtime evidence to Next Step only when that snapshot is current, so matching old text does not revive a repair. Runtime/model epochs also protect preview acceptance.

The one repair replaces only the stop expression with `len` of the actual learner collection name. It requires explicit preview acceptance, preserves the rest of the loop and source, records the existing code exposure, and uses the existing exact Undo transaction. A fresh Run is required after editing or Undo.

## Assessment, replay and continuity

Functional assessment remains exact stdout equality on the authored fixed non-empty dataset, with the final newline and all expected ordered lines. No trimming, numeric coercion or extra-output filtering is added. A copied correct output can pass functionally while failing concept. These fixed-script contracts do not claim generalisation to arbitrary input datasets or empty collections.

Concept assessment independently requires the current coherent supported authored graph. Loop shell alone fails the body objective; builtin `sum` cannot prove accumulator structure; hard-coded average output and direct quotient output cannot prove distinct stored average. Wrong literal data may preserve concept structure while failing functional output. Unsupported valid forms remain uncertain. Assistance history does not alter either verdict for identical current evidence.

The existing dedicated-worker Run/Stop and bounded actual trace replay are unchanged. Repeated line events expose current items and accumulator pre-update values. The existing Previous/Next/Play/Pause controls inspect recorded events; they are not a live debugger. Trace capture does not establish functional Run success, modify source or record code-revealing assistance.

All six routes reuse the existing problem identity, attempt lifecycle, IndexedDB continuity and assistance policy. New assessment policy tags are admitted explicitly in current and historical validation. Source/history restore only to matching problem/content versions; analysis is recomputed and a fresh Run is required. Raw trace, plans, consent and undo capability remain transient. No schema redesign, historic evidence migration, mastery update, cloud persistence or session assembly is introduced.

Transfer declarations pair marks accumulation with café sales, and marks average with temperature average. Their context IDs, quantity meanings and prompts differ while the appropriate computational pattern is shared. They do not calculate transfer success or change scaffold eligibility. Those learner-evidence policies remain for M2.

## Verification boundary

Dedicated tests use the real Python Wasm grammar for recognition, one-step advancement, alternative names, collision handling, comments, indentation, CRLF, repairs and stale guards. Frozen metadata/prompt tests compare the authored content directly against the approved inventory. Content validation checks graphs, mapping references, canonical skills, patterns, contexts, transfer relationships, profiles, micro contracts and the boundary-rule predicate/references.

Production Chromium tests use real Monaco and dedicated-worker Pyodide, inspect actual worker results and trace events, test immutable Hint reveals, all six fixed contracts, separate verdicts, atomic editing, repair consent, exact Undo, Stop/restart, local restore/isolation and all eight micro renderers. Existing tests remain unchanged. The review report records completed totals and limits; local browser verification is not deployed-browser, cross-browser, assistive-technology or novice-study evidence.

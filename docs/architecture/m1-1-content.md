# M1.1 content foundation and arithmetic workspaces

Date: 7 October 2026 (Australia/Brisbane).

Authority: [canonical specification](../../Product_Specification_v1.0.md), Sections 6–13, 15, 18, 21–23; [approved policy](../decisions/0001-v01-implementation-policy.md); frozen [curriculum map](../v0.1-curriculum-map.md) and [content inventory](../v0.1-content-inventory.md). Relevant gates are AC-02, AC-07–19, AC-25, AC-27–29 within this batch's boundaries. This is not full V0.1 release acceptance.

The product owner authorised exactly three implementation batches: M1.1 foundation/variables, M1.2 loops/averages, M1.3 full bundle audit. This later approval governs sequencing; the frozen definition documents are not rewritten. M1.2 and M1.3 are not implemented here.

## Declarative content boundary

`content/curriculum.ts` publishes a version-1, schema-1 **partial** registry: two topics, nine canonical skills, two historical compatibility records, two patterns, four contexts and one transfer declaration. Historical `define_numeric_variables` and `display_variable` remain distinct recorded IDs, specialised toward `create_assignment` and `print_result`. No evidence is renamed, copied or credited automatically. The original catalog remains unchanged.

`content/schema/curriculum.ts` checks unique IDs, references, skill cycles, compatibility declarations, problem graphs and transfer relationships. `content/schema/micro.ts` defines strict versioned records for the six approved interaction forms. `content/m1-bundle.ts` composes these checks with existing problem and learner-presentation validation. Routes validate before presenting authored content. Session pool sufficiency and the later content are deliberately outside this partial publication.

The two new workspace records in `content/variables/multiplication-workspaces.ts` expand explicit authored definitions into declarative mappings, four semantic actions, five Hints, Anatomy, compact logic/pseudocode, execution contract and planning/assessment profiles. They contain no reference-program queue. V1's problem, profiles, presentation, catalog and policy tags remain unchanged.

## Arithmetic analysis and editor boundary

`workspace-profiles.ts` selects exact problem/version profiles. V1 retains `addition-structural-v1`, `addition-planning-v1` and `addition-assessment-v1`. The new workspaces use `multiplication-structural-v1`, `multiplication-planning-v1` and `multiplication-assessment-v1`. Profile validation verifies exact authoring fields and the matching step/objective/output contract; unknown profiles cannot acquire a guessed assessment.

Tree-sitter recognition retains the existing supported straight-line subset and ordered source evidence. The authored binary operator is now selected per workspace. Supported names, Unicode identifiers, comments, harmless input reversal, parentheses and semicolon layouts retain the same conservative recognition rules. Unknown aliases, tuple assignment and larger unsupported constructs remain uncertain rather than being overwritten or declared invalid Python.

The selector keeps syntax → matching runtime blocker → graph priority. The planner inserts or completes only one verified action using existing identifiers, authored numeric defaults and a distinct collision-safe result name. New defaults are `unit_price`, `quantity`, `subtotal` or `speed`, `time`, `distance`; an incompatible default binding receives the existing deterministic `_2`, `_3`, … suffix policy. Runtime NameError recovery still offers help rather than guessing a typo. Constrained expression completion requires explicit consent.

Existing in-memory reparse/recognition validation, freshness guards, guarded Monaco application, exact Undo and append-only assistance remain in place. Direct print is preserved when adding missing storage. Functional success does not supply missing semantic evidence. No loop recognition or new editor transaction mechanism is added.

## Runtime, assessment and continuity

Both routes reuse the dedicated Pyodide worker, real Stop/recreation, bounded runtime/output/trace, actual Step Through replay and teaching-error surface. Their fixed-script targets are exactly `12\n` and `24\n`, with 5,000 ms execution bounds. Functional comparison does not trim, normalise numbers/newlines or ignore extra output. It uses only current normal-Run evidence. Concept evidence independently requires two named inputs, multiplication, a distinct stored result and output of that result. Different fixed values can therefore fail functional assessment while demonstrating the concept.

Assessment snapshots and descriptive historical findings accept the new policy tag without changing old tags or IndexedDB schema. Source, revision, attempt/problem/content and runtime correlation remain mandatory. Edits and Undo require a fresh Run; reload restores source and assistance, never runtime authority. Findings must match the assessment policy of their own problem/version. Records and assistance remain isolated by problem. Attempt classification is the unchanged assistance policy, separate from functional/concept verdicts and learner mastery.

## Micros and shopping annotation

Twelve authored records provide prompt, action, feedback, primary/secondary skills, dimension, prerequisites, pattern/context, placement, Pulse eligibility and bounded fixture where relevant. Pure `evaluateMicro` assesses either exact categorical fields, explicitly marked numeric values or prerequisite-constrained card order. Numeric micro answers accept equivalent finite decimal spelling and surrounding whitespace; this does not relax workspace stdout comparison. The fixture composer substitutes only authored bounded numeric choices, never arbitrary input code.

`MicroInspector` renders all six forms in an untimed inspection route. Sequence uses keyboard buttons; other forms use labelled fields. Manipulation and Bug Hunt require actual current-fixture execution before checking reasoning. Fixtures use the real worker and actual trace/error output. There is no Session planner, prerequisite eligibility enforcement, micro-event persistence, score, mastery promotion or timed Pulse here. Authored metadata prepares later composition; an inspection response is not automatically learner evidence.

Only V2 adds optional phrase-role annotation. A pure helper checks exact authored role links and returns linked authored reasoning nodes; the UI supports reverse mapping. It generates no Python, changes no learner source and claims no additional assessed dimension. Annotation state is transient.

## Transfer and scope

Shopping → travel is a declared `combine_store_display` relationship between `shopping_units` and `travel_distance`: price/quantity/subtotal changes to speed/time/distance. Matching pattern and distinct context are validated. It is not a learner transfer award or automatic recommendation. Direct route entry keeps the safe Guided presentation; prior-orientation eligibility and reduced cues belong to later approved policy work.

No Loops or average workspace, Session UI/planner, mastery, scaffold adaptation, cloud/Supabase, new curriculum topic, Conditions, Functions, Focus Mode or LLM functionality is added. Local production Chromium checks are not deployment verification, novice research or full accessibility certification.

# Approved M2.1 scope clarification

Date: 7 October 2026. Source: product-owner M1.3 approval and M2.1 implementation instruction.

The new instruction explicitly enables Practice Timer on **all three Code Arrange activities**. This supersedes the earlier M2.1 plan's restriction to the seven legacy-eligible short micros. The original flags, content IDs, versions, workspace behaviour and prior evidence remain unchanged. New Lab presentation profiles declare their own timing eligibility; no countdown is authorized.

Finish task freezes time and preserves arrangement/result without requiring correctness. Python Stop only terminates execution and does not finish the activity; replay Pause does not pause practice time. Supplied syntax does not establish independent syntax recall. All session/mastery/cloud/mascot/Focus Mode exclusions remain.

Local continuity uses prefixed `lab:<contentId>:presentation1` keys in the existing product IndexedDB store and the existing transaction/compare-and-swap pattern, storing one bounded latest arrangement/timing snapshot per content/presentation version. No movement history, raw trace or workspace-source mutation. Restore resumes an unfinished timer from saved elapsed time (not time away from the activity); finished time stays frozen. Raw execution must be freshly captured after reload. This is local-only, not cloud sync. Incompatible records/conflicts fail honestly instead of overwriting blindly. The existing product-wide local deletion clears Lab records too. The legacy workspace export does not interpret Lab records and honestly counts them as omitted unsupported records; a dedicated Lab export is not included in M2.1.

The additive `stdoutCaptureVersion: 1` extension exists only for trace results. Each event's `stdoutCodePointEnd` records the length of actual captured stdout at that event; normal Run, output caps, event order and pre-line locals are unchanged. Old traces lacking this extension remain valid and cannot be presented as intermediate stdout evidence. No worker protocol redesign or live debugger.

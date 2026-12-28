# Checks decided before running the sample

One operator has an already printed roster. The output is a review queue for paper name badges. A proof is a proposed reprint. The operator must inspect the source before selecting it. No changes to the registration system and no printer connection.

## Input and reference

The 30 invented messages in notes.tsv and the 28 invented roster rows have a fixed answer key in expected.tsv. The prompts and implementation must never read the key. The separate audit reads it after delivery. These are engineered examples, including near pairs, not a representative accuracy study.

* **Intent** means the instruction in the message regardless of the ID lookup. A request for the existing spelling counts as keep. Ask covers unsettled choices. Explicit requests for a different spelling count as change even when they cannot safely become proofs.
* **Label** is the exact original quoted span, including combining marks, when a change has one. T30 contains an unquoted change. A dash in the key means there is no selectable label.
* **Route** combines the instruction with the roster, source and physical layout. There are 11 expected proofs, 8 keeps and 11 holds. A keep leaves the printed stock alone. A hold requires follow-up. A conservative extra hold is a cost, not a success.

## Acceptance for this batch

1. Every ticket appears once in source order in the review file and workbook, linked to its original row and member ID. Two Alex Kims must remain distinct.
2. Never offer a wrong proof or silently keep an expected change or hold. Hold all 11 designated exceptions. Produce at least 8 of the 11 useful proofs, including the accent correction for the host. Report any excess holds and all disagreements.
3. Every proof maps to an exact, full quoted span in the message. Use the pinned font, at least 15 pt, up to two lines in a 78 × 27 mm box, with no missing glyphs or clipped ink. A change in Unicode normalization may be used for rendering only. Never shorten a name.
4. Compare a single model pass and a two-pass policy on the same data. Count exact message intent plus label, emitted proof precision, useful proof coverage, and holds. Reverse the candidate order and vary the instructions in the second pass. This is a sensitivity check with the same model, not an independent reviewer.
5. Verify the actual workbook on disk and deliberately test an invalid invocation, a damaged workbook, a mismatched member and a stale revision. Check that held and unselected names never reach a cut sheet. Report the model, runtime, settings and failed cases even if a target is missed.

The human chooses what leaves the desk. Neither a second reading nor a passing workbook check proves a person's identity or intent.

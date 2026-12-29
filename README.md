# Badgeproof

**Two badges say Alex Kim. Only one person asked for an accent.**

An event volunteer has a stack of paper inserts and a queue of last-minute messages. Badgeproof puts each correction beside its original wording, checks the actual letter shapes and produces a cut sheet of just the proofs the volunteer selects. Nothing is sent to a printer or written back to registration.

[Watch the 2:12 walkthrough](https://raw.githubusercontent.com/phantom755/badgeproof/main/walkthrough/Badgeproof.mp4) · [Chapters, text descriptions and replay code](walkthrough/README.md)

[Download the project ZIP](https://github.com/phantom755/badgeproof/archive/refs/heads/main.zip) and open **sample/review.html** locally. No install, account, server or model is needed to inspect this run. The event and people are fictional. The screenshots use a browser with a dark theme.

![The host’s badge, the original note and the two Spark readings](sample/proof.jpg)

## Try it in a minute

1. Search for **Alex**. T01 and T02 have the same original name. B101 is the host, who wants **Álex Kim**. The speaker B102 wants **Alex Kim** unchanged. Only the host has an insert available.
2. Open **Inspect model replies**. The local model points to option B first, then A when the options reverse. Both point to the same characters in [the note](notes.tsv#L2). The name comes straight from that span.
3. Check the note and ID before clicking **Add to sheet**. Clear search and open T15. Its long name fits at 30 pt across two lines. Select it too. Open **Sheet**, choose position 4, and compare with [the exact cut sheet](sample/cut.svg). The first three positions stay empty. Use actual size and check the 50 mm reference if printing on A4. The test covered digital dimensions only.
4. T19 has separate instructions for the brochure and the badge. The two readings disagree. T14 needs two glyphs the typeface lacks. Neither has an export control. **Save holds** downloads a separate follow-up list. Selections live only in this tab until reload or close.

### One correction from message to cut sheet

![T01 gives B on the original order and A on the reversed order](sample/readings.jpg)

The first reply took 8,594 ms including cold-start work on this run. The second took 191 ms. The code maps letters back to spans before comparing. A match between two letters alone means nothing.

![The run card with local hardware, Harness commit, workbook digest and negative controls](sample/checks.jpg)

The [skill receipts](sample/delivery.json) list each Harness operation, authorized files, input and output hashes and executor hashes. The local host strips absolute paths. The bad option and the truncated workbook are deliberate negative controls checked in memory.

![Two checked proofs in positions four and five on A4](sample/sheet.jpg)

The example contains only T01 and T15, with the name outlines embedded in SVG. The two inserts are 90 × 58 mm each. A separate reproduction of the selected sheet matched the browser preview byte for byte.

![T19 is on hold because the second reading picked the brochure name](sample/conflict.jpg)

T19 is a real miss. The note explicitly says **Jin Sun-Wu** for the badge. The second reading picked the brochure credit. The volunteer gets a hold and the complete message.

## What ran

[HER Hack-Astron #10](https://github.com/XHToken/spark-ace-harness/issues/7) · Open track · Individual entry.

Badgeproof v1.0.0 is a small Node host using the [SparkACEHarness core at c0a82c0](https://github.com/XHToken/spark-ace-harness/tree/c0a82c0daec68be692b8feb52cf0c1d5a4240a30). It calls the engine and pinned modules directly. It does not start the workbench or run an unrestricted agent shell.

| Stage | Responsibility | Record |
| --- | --- | --- |
| Intake | SparkACEHarness opens a conversation workspace, copies two TSVs and runs the built-in edge-tables inspector through StructuredSkillExecutor. The host joins only on member ID and tracks note multiplicity. | [Input notes](notes.tsv) · [roster](roster.tsv) |
| Read | The Harness edge model gateway applies sampling and relays local streaming chat to llama.cpp. Spark-X2.6 selects an action and a letter in each of two readings. The second changes the opening instruction and reverses quote order. | [Prompt and response format](reading.mjs) · [all 60 replies](sample/trace.json) |
| Check | The Harness loopback tool bridge validates the JSON against an enum schema. The host checks actual quote bounds, revision, competing messages, conflicting IDs, conditional wording, agreement, glyphs and ink bounds. A permitted letter can still be outside a particular note. | [Policy](policy.mjs) · [layout](layout.mjs) · [row decisions](sample/queue.json) |
| Deliver | The Harness executes edge-tables.excel over two TSVs with fixed SQL, checks the file on disk and runs edge-workbook.query. Both sheets are reopened through edge-tables.inspect and every field is compared. The host renders the desk from those same rows. | [Workbook](sample/review.xlsx) · [desk](sample/review.html) · [Harness calls](ace.mjs) |
| Select | An operator checks names and chooses which proofs reach an SVG. The included sample choices are a demonstration. | [Selection test](example.mjs) · [tests](test.mjs) |

The model can only propose an action and a letter. It has no shell, printer control, SQL generation or file-selection role. The two passes use the same weights and are correlated.

## Results and limits

[Pre-run criteria](CHECKS.md) · [answer key](expected.tsv) · [audit](audit.mjs) · [first run](pilot.json) · [main score](sample/score.json) · [follow-up score](challenge/score.json).

| Measure | Development set | Fresh cases with prompt frozen |
| --- | ---: | ---: |
| Messages | 30 | 14 |
| Exact raw intent and option on pass 1 / pass 2 | 19 / 21 | 5 / 7 |
| Direct first-pass name changes, before checks | 16 | 4 |
| Of those, changes that should be held | 6 | 1 |
| Correct proofs / proofs offered | 9 / 9 | 3 / 3 |
| Correct proofs / desired corrections | 9 / 11 | 3 / 6 |
| Correct unchanged names | 6 | 3 |
| Required holds actually held | 11 / 11 | 4 / 4 |
| Extra holds for a person | 4 | 4 |
| Correct routes including exact proof text | 26 / 30 | 10 / 14 |

A raw match requires the reference action and the correct quoted string or dash. The semantic score additionally treats a selection identical to the current name as keep, and checks keep options against the roster. The direct baseline counts a first reading that selects a different existing span. It bypasses all downstream checks. The full policy held T05, T12, T14, T17, T23 and T24, six first-pass suggestions that would have been inappropriate. It also lost a useful first-pass suggestion at T19.

The pilot on the same 30 examples produced just four useful proofs. The original second instruction was “You are double-checking a name tag order. Ignore superseded choices, examples of errors and names for other items. Compare the FINAL badge instruction to the already printed name.” It returned keep 25 times. The revised second instruction asks for the new spelling explicitly. It was selected after inspecting the pilot. Server logging and health readiness checks were also refined. No speed comparison to the pilot is intended.

The [second full run](sample/repeat.json) returned the same 60 raw strings and [identical queue and TSV digests](sample/repeat-delivery.json). The desk was re-rendered after the first run to preserve print colors in a dark browser. Workbook metadata and run times vary. A 14-message [follow-up](challenge/notes.tsv) was written after freezing the prompt. T201 picked D despite there being one option. T202 and T212 both came back keep despite an edit request. Together with T214 these produced four extra holds. Precision on small invented fixtures is no guarantee of future performance.

This is a triage aid for a Latin-type badge template. It expects reliable member IDs, one short English message per ticket and complete proposed names in double or curly double quotes. It cannot authenticate senders, prove intent, resolve every negation, handle every script or guarantee printer calibration. Conditional phrases can trigger extra holds. An operator should also spot-check keeps. A useful next test would pair a larger multilingual typeface with participant-approved line breaks, then check physical output on real stock.

## Verify and reproduce

See [RUN.md](RUN.md) for commands, exact revisions, timing boundaries and input format. Two checks need no downloads beyond the repository and an installed Node and Python.

```sh
node audit.mjs sample
python verify_workbook.py sample
```

### Would another graphics card change the print list?

The Arc B580 and Radeon RX 7900 XTX produced **87 identical replies out of 88** on the two fixtures and made **all 44 routing decisions the same way**. For T208, one device stopped at an uncertain selection. The other reached the font check and found two missing characters. Neither offered a badge. Each device repeated its own result on a fresh launch of the 14-message set. The [two-device check](portability/README.md) includes the raw replies and the exact reason shown to the operator. Run `node portability/compare.mjs` with no downloads.

## Contributors and sources

[phantom755 on GitHub](https://github.com/phantom755) · [Hugging Face](https://huggingface.co/phantom755) is the sole human entrant, who chose to enter and authorized the hardware, download and publication. OpenAI Codex designed and implemented the workflow, authored the synthetic fixtures and reference answers, ran the local experiments and tests, exercised the UI, and prepared the screenshots, documentation and submission. Local Spark made the recorded choices. No other model decided the rows at runtime.

The event, names, requests and desk artwork are invented for this project. The unmodified [Atkinson Hyperlegible Bold font](https://github.com/google/fonts/blob/5e5a3e04a1af8effa6e5708e4e963a49faff93ab/ofl/atkinsonhyperlegible/AtkinsonHyperlegible-Bold.ttf) is © 2020 Braille Institute of America, Inc., distributed with its [SIL Open Font License](OFL.txt). [Fontkit](https://github.com/foliojs/fontkit) and [llama.cpp](https://github.com/ggml-org/llama.cpp) use MIT licenses. SparkACEHarness and [Spark-X2.6-1.7B-GGUF](https://huggingface.co/XHToken/Spark-X2.6-1.7B-GGUF) use Apache-2.0. Model weights, runtimes and dependency trees are separate downloads.

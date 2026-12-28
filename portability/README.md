# One answer changed. Would a different badge reach the printer?

**No.** On the same 44 synthetic messages there were 87 identical raw replies out of 88, and **44 identical routing decisions**. Both runs offered the same 12 proofs, including layout and original spelling. Each left eight extra cases for a person. The one differing reply changed what that person would need to check.

## T208 · Can we print 李薇?

The [input](../challenge/notes.tsv#L9) asks for a change to “李薇”. Both tests used the same order of messages and the same two prompts per message. A is the only available name. A dash means no selection.

| Separate hardware runs of the 14-message follow-up | First reading | Second reading | Desk decision |
| --- | --- | --- | --- |
| [Intel Arc B580](../challenge/trace.json) · [repeat](arc-14-repeat-trace.json) | Change, no selection | Change, A | Hold. Ask which exact name to use. |
| [Radeon RX 7900 XTX](radeon-14-trace.json) · [repeat](radeon-14-repeat-trace.json) | Change, A | Change, A | Hold. The selected font lacks U+674E and U+8587. |

On the Arc, the first reading failed the text check. On the Radeon, both readings pointed to the same two characters, so the desk proceeded to the layout check. Font coverage then stopped the proof. The [Arc queue](../challenge/queue.json) and [Radeon queue](radeon-14-queue.json) show the different reasons. The operator should keep the requested spelling, use a suitable typeface in a separate workflow and verify the result with the attendee. A replacement character or a forced transliteration would be a mistake.

Each device reproduced its own 28 replies on a fresh launch. This observation triggered the repeats. It does not identify the cause of the variation. A fixed seed and greedy decoding did not make replies interchangeable on this setup.

## Check the comparison offline

From the project root with Node 24.11+ run `node portability/compare.mjs`. It reads the saved traces and checks the input, trace, font and queue hashes against the run records, then compares replies by ticket and pass. It checks every field in each queue entry. Only T208’s readings and explanation may differ. No install or model is needed for this check.

| Input | Device | Launches | Raw replies per launch | Proof / Keep / Hold | Correct decisions |
| --- | --- | ---: | ---: | ---: | ---: |
| 30 development messages | Arc B580 | 2 | 60 | 9 / 6 / 15 | 26 / 30 |
| Same 30 | Radeon RX 7900 XTX | 1 | 60 | 9 / 6 / 15 | 26 / 30 |
| 14 later messages | Arc B580 | 2 | 28 | 3 / 3 / 8 | 10 / 14 |
| Same 14 | Radeon RX 7900 XTX | 2 | 28 | 3 / 3 / 8 | 10 / 14 |

Identical queue files are stored once. For example, the queue digest in [the Radeon 30-message record](radeon-30-delivery.json) points to [the original file](../sample/queue.json). The original runs remain unchanged. The added runs used a clean extraction of the published project, with the pinned model and Harness in [RUN.md](../RUN.md). Only one adapter ran at a time. The Vulkan device changed between the two configurations. No speed ranking is intended. The desk was tested digitally, with no physical printing.

To inspect the different decision in the actual user interface, prepare SparkACEHarness as in [RUN.md](../RUN.md) and replay the Radeon follow-up. The first command needs a new output folder. Open its review.html and search for T208.

```sh
node run.mjs challenge local/replay-radeon portability/radeon-14-trace.json
node audit.mjs local/replay-radeon challenge/expected.tsv
python verify_workbook.py local/replay-radeon
```

For live measurements on a second machine, follow the local inference steps in RUN.md and choose your own device from the runtime list. Compare ticket IDs, exact names and actions before comparing timing. No guarantee extends beyond these messages and configurations.

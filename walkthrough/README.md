# Which Alex needs the accent?

[Watch or download the film](https://raw.githubusercontent.com/phantom755/badgeproof/main/walkthrough/Badgeproof.mp4) · [English text descriptions](Badgeproof.vtt) · [Open the project guide](../README.md)

Two people called Alex Kim, one request for a new badge. Follow a fictional message through a local Spark run to a checked replacement insert. The film lasts **2 minutes 12 seconds** and works with the sound off. It includes 15 chapters, an original instrumental score, on-screen explanations and a selectable English text track. Download the MP4 if your browser shows a file page.

| Start | What to check |
| --- | --- |
| 00:07 | The [requests](../sample/notes.tsv) and [member IDs](../sample/roster.tsv) distinguish the host from the speaker. |
| 00:16 | Switch the order of the two names. The [recorded model output](../sample/trace.json) for T01 changes from B to A, pointing to the same characters. |
| 00:33 | SparkACEHarness writes [review.xlsx](../sample/review.xlsx). Compare the [delivery receipts](../sample/delivery.json) with the workbook. |
| 00:50 | Inspect the host and long-name examples, then compare them with the [actual A4 export](../sample/cut.svg). Only T01 and T15 are present. No paper was printed. |
| 01:19 | Open [T19](../sample/conflict.jpg). Both replies chose B, which referred to different names. The volunteer gets a hold. |
| 01:28 | The answer keys give 26 matches on the first 30 examples and 10 on the next 14. Eight extra holds cost a person time. All 12 offered proofs used the expected name. |
| 01:40 | Compare [both devices](../portability/README.md). They agreed on all 44 actions. One reply changed the reason for a hold. |

## What is shown

The film is an illustrated replay of the saved runs. The review screens are actual browser captures at 1366 × 890, shown at their original size with callouts. The badges at the opening, the excerpt of the Queue sheet and the hardware comparison are drawn for the film. The cut sheet is rendered from the exported SVG. The T19 screenshot corrects an earlier capture that showed its inbox row with T01 still open. This presentation update leaves the source messages, model traces, decision rules, workbook and output files unchanged.

**phantom755** is the individual entrant. **OpenAI Codex** built the workflow, produced the synthetic cases, ran the examples, wrote the explanations and generated the video and original score with code. Local Spark-X2.6-1.7B supplied the recorded choices. The results are specific to these synthetic examples.

## Verify the included movie

Use Node.js 24.11 or newer, npm, FFmpeg with libx264 and AAC, and ffprobe. Run these commands from the walkthrough folder in the complete project. The first command downloads pinned dependencies. Rendering and verification then run locally without downloading a model.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node verify.mjs .
```

The check reads the saved evidence, verifies the chapter times, titles and text track, decodes video and audio, checks loudness and compares 31 frames with new renders. The included file was produced on Windows using Node 26.14 and FFmpeg 9.1. System fallback fonts can affect the result. Install a font supporting U+674E and U+8587 for the comparison at 01:52. The film shows these characters even though the badge font lacks them.

To check the underlying local inference and workbook, run the following from the project root.

```sh
node audit.mjs sample
python verify_workbook.py sample
node portability/compare.mjs
```

For a new render, use a fresh output directory. Run from the walkthrough folder.

```sh
node render.mjs my-render
node verify.mjs my-render
```

The renderer also saves a poster, a chapter overview, a silent intermediate movie and a raw stereo mix. The file size and encoding may vary between systems. The distributed MP4 has SHA-256 `13635bec5620ad8c941b23e42c2ab54a9e29ac823518c30ac80bf73d0ff9328d`.

## Credits

The film uses the project's [Atkinson Hyperlegible font](../OFL.txt) for badge names. DM Sans, Fraunces and IBM Plex Mono come from pinned [Fontsource](https://fontsource.org/) packages under the SIL Open Font License. Canvas and resvg-js render the original graphics and the cut sheet. FFmpeg encodes the video, descriptions and soundtrack. All music and effects are synthesized in `sound.mjs`. No audio samples, third-party footage or real attendee records were used.

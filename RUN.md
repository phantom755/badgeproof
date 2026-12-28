# Reproduce Badgeproof

## Inspect without installing the model

Open the downloaded sample/review.html directly. It contains the notes, decisions and SVG outlines, with no network calls. The XLSX is a separate, filterable record. To check the supplied evidence from the repository root, use Node 24.11+ and Python 3.10+.

```sh
node audit.mjs sample
python verify_workbook.py sample
node audit.mjs challenge challenge/expected.tsv
python verify_workbook.py challenge
```

The Node checker verifies the ticket map, model selections, displayed data, workbook checks, receipts and file digests against each answer key. The Python checker uses only zipfile and XML to compare every workbook cell against the two intermediate TSVs, including the headers. On the 30-ticket run the two totals are 279 and 310. The 14-ticket run has 135 and 150.

For the layout, routing, UI rebuild and sheet tests, install the locked JavaScript dependencies. The test suite enumerates all 512 subsets of the nine proofs at all eight offsets, with the nonproof entries deliberately included in each selection.

```sh
npm ci --ignore-scripts
npm test
node example.mjs sample check.svg
```

The last command requires a fresh filename. It reproduces the sheet selected in the walkthrough. Its SHA-256 is `e8c0c9cf734a1e3ad443a1add889723024f01d809e20564e9bb18b15011c5340`.

## Prepare the pinned Harness once

The following commands use PowerShell in a new working directory. A Git client, Node 24.11+ and pnpm 11 are prerequisites. This uses the built-in Harness skill runtime and an external local llama.cpp server. Only the core workspace is needed. The application never installs weights. Keep several GB available for the runtime, Python packages and weights.

```powershell
git clone https://github.com/phantom755/badgeproof.git
git clone https://github.com/XHToken/spark-ace-harness.git harness
git -C harness checkout --detach c0a82c0daec68be692b8feb52cf0c1d5a4240a30
Set-Location harness
pnpm --filter @sparkaceharness/core install --frozen-lockfile --ignore-scripts
node scripts/fetch-uv.mjs
Set-Location ../badgeproof
npm ci --ignore-scripts
node prepare.mjs
```

This is the engine integration path. The Harness requires its own pinned uv and managed Python even if another Python is installed. This run used uv 0.11.19, CPython 3.13.13 and the Harness requirements.lock. For a different location set `BP_HARNESS` to the checkout and `BP_DATA` to a dedicated Harness state directory, using the same value during preparation and execution. Use a fresh directory because the host updates model settings. The supplied test uses only built-in skills.

**Replay with no GPU or weights.** After preparation, feed the actual saved replies to the Harness tool validator and rerun the real skills and delivery checks. The input hashes and ticket order must match. The output identifies itself as a replay. The host never loads expected.tsv.

```powershell
node run.mjs . local/replay sample/trace.json
node audit.mjs local/replay
python verify_workbook.py local/replay
```

The raw pilot is in pilot.json. Replaying it instead produces four proofs under the same routing rules, below the eight-proof target. Every run requires a new output folder. local/ is ignored by Git.

## Repeat local inference

First look for a compatible cached GGUF. The exact official [Spark-X2.6-1.7B-GGUF Q4_K_M file](https://huggingface.co/XHToken/Spark-X2.6-1.7B-GGUF/blob/547ea7e236a6021ff027eab8e393f1bc38b6de81/Spark-X2.6-1.7B-Q4_K_M.gguf) is 1,768,720,512 bytes. Get the device owner's approval before a first download. This run used a fresh download from that revision with permission. The launcher checks SHA-256 before opening the file.

| Component | Tested value |
| --- | --- |
| Host | Badgeproof 1.0.0 on Node v26.14.0, pnpm 11.25.0, Windows 11 Pro x64 build 26300 |
| Local engine | [llama.cpp b13759 Windows Vulkan x64](https://github.com/ggml-org/llama.cpp/releases/tag/b13759), build fb64e154a |
| Device | Intel Arc B580 12 GB, Vulkan1 on this machine. Only that device was selected. |
| Runtime archive SHA-256 | `fd87831806e9cfb0287c46d0d923fd31fc040abbc57b0e3c72177a800963d8b8` |
| Model SHA-256 | `7abd9859c10924be3c583945456fa9b25d0569484876105a7b7376f7938fffb7` |
| Inference | 4096 context, one slot, 4 CPU threads, 99 requested GPU layers, 96 output tokens, temperature 0, top-k 1, top-p 1, presence penalty 0, seed 755, thinking off |
| Transport | Both the model gateway and structured tool bridge use 127.0.0.1. Temporary keys never go in the trace. The server uses offline mode. The PC stayed connected to the network. |

Extract the verified archive into the sibling llama folder. Place the verified model in the parent directory or point `BP_GGUF` to an existing copy. Set `BP_LLAMA` for an alternate binary location. Do not copy a GPU index without checking it on the target machine.

```powershell
../llama/llama-server.exe --list-devices
$env:BP_DEVICE = 'Vulkan1'   # replace with the chosen local device
node run.mjs . local/first
node audit.mjs local/first
python verify_workbook.py local/first
node run.mjs challenge local/fresh
node audit.mjs local/fresh challenge/expected.tsv
```

Omit BP_DEVICE to select CPU. Other hardware, backends or build versions may produce different choices. A model run launches its own server and closes it on completion. The host records runtime flags, build, device, memory allocation if reported, settings and per-response usage in trace.json. A second independent launch on the same device is in sample/repeat.json. ZIP metadata can change workbook bytes between launches.

The main run took 61.58 s including Harness startup, model hash and load, both passes, rendering, workbook creation and verification. Of that, 17.90 s was inside the 60 chat requests, measured from request construction to the final streamed bytes, before tool validation. The first was 8,594 ms. The nearest-rank median including that request was 154 ms, p95 was 185 ms. The second entire run was 59.02 s. Preparation and first downloads are excluded. This is one machine and one development fixture.

## Use a new local batch

Make a folder containing two UTF-8 tab-separated tables. Copy the fixture headers exactly. Write plain single-line fields, use curly double quotes around full alternatives and quote TSV fields correctly if using straight double quotes. Use 1–500 data rows per table, a maximum of 2 MB per file, a unique ticket per message and one roster record per ID.

* **roster.tsv** contains member (B followed by 3–10 digits), revision (r followed by digits), printed (up to 100 characters) and role (a short Latin role such as Host).
* **notes.tsv** contains ticket (T followed by 1–12 digits), member, revision the person saw and message (up to 700 characters). Missing IDs, duplicate messages for one member, conflicting ID references and revision mismatches require follow-up.

Run `node run.mjs path/to/input local/new-batch`. The sample audit is specific to the synthetic exercise. For a new batch inspect the output records against the actual roster, verify the workbook and review each proposed name before export. Treat every output folder and the dedicated state directory as private. The HTML and workbook contain the messages. Only synthetic data is published here.

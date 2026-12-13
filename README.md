# Applied AI Lab

[Open the six studies](https://chabelbossa.github.io/applied-ai-lab/)

I’m Chabel Bossa, a software engineer in Benin. I use small, reproducible experiments to investigate speech recognition, local inference and the decisions a scheduler makes under load.

| Study | Try this | Evidence |
|---|---|---|
| [VoiceBench Local](https://chabelbossa.github.io/applied-ai-lab/#voicebench) | Reverse the configuration order. Does the same engine win? | [Release](https://github.com/chabelbossa/voicebench-local/releases/tag/v0.1.0) · [160 timings](https://github.com/chabelbossa/voicebench-local/blob/v0.1.0/src/voicebench/example.json) |
| [LinguaFair](https://chabelbossa.github.io/applied-ai-lab/#linguafair) | Shorten job B2, then raise the service requirement. | [Six-job solver and 18 quota results](core.js) |
| [WebGPU Inference Lab](https://chabelbossa.github.io/applied-ai-lab/#webgpu) | Switch between active and resident weights at 180 MB. | [Report and measurements](https://github.com/chabelbossa/gpt2-webgpu/blob/main/docs/precision-study/README.md) |
| [SpeechGuard](https://chabelbossa.github.io/applied-ai-lab/#speechguard) | Try a negation and a number written in words. | [Illustrative name and digit checks](core.js) |
| [Offline Kinyarwanda Voice AI](https://chabelbossa.github.io/applied-ai-lab/#offline-voice) | Compare 32 and 64 tokens on the same two recordings. | [Application, video and benchmark](https://github.com/chabelbossa/digital-umuganda-edge-voice-ai) |
| [Spatial ASR](https://chabelbossa.github.io/applied-ai-lab/#spatial-asr) | Change regions and examine the tie in region C. | [Aggregate site scores](core.js) · [Calculation checks](test.cjs) |

## Run locally

Open `index.html` in a recent browser. All six examples work without a server or model weights. For a local HTTP preview, use `python3 -m http.server 8000 --bind 127.0.0.1` from this folder. Run `node --test test.cjs` with Node.js 22 or newer to check the calculations. No package installation is required.

The browser runs the small scheduler and fictional transcript checks. It recomputes latency statistics and microphone selection from numerical observations. The 1,000-arrival schedule, GPU measurements and voice application timings are recorded results. The full integer solver and listening workflow are separate from this public demonstration. The work includes AI-assisted coding, analysis and writing.

## Data and credit

- VoiceBench uses the [v0.1.0 protocol](https://github.com/chabelbossa/voicebench-local/tree/v0.1.0). The site stores the warm durations rounded to microseconds. The repeated Kinyarwanda clips measure runtime behavior on one machine.
- LinguaFair uses simulated arrivals with measured [Qwen3-1.7B Q8](https://huggingface.co/Qwen/Qwen3-1.7B-GGUF) service times on [Belebele](https://huggingface.co/datasets/facebook/belebele) questions. Every language has 200 arrivals in the illustrated workload.
- The WebGPU experiments extend [Amrit Rai’s GPT-2 implementation](https://github.com/retrogtx/gpt2-webgpu). The example uses the rounded entries in the report, with a fixed quality threshold. Its weight budget excludes activations and caches.
- SpeechGuard uses fictional sentences on this page. The pilot counts describe a selected development sample from [Google FLEURS](https://huggingface.co/datasets/google/fleurs). They measure flag frequency. Independent human judgments are still needed to estimate accuracy.
- Offline Voice compares the same two uploads under the same 4-bit Metal configuration. Timings are browser wall time in seconds.
- The spatial pilot filtered [Google FLEURS](https://huggingface.co/datasets/google/fleurs) Swahili development speech with measured impulse responses from [Koyama et al., MeshRIR S1-M3969](https://zenodo.org/records/10852693). Both sources are available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The demo uses aggregate word edit counts after convolution and recognition. It contains no recordings.

[Portfolio](https://www.chester-dev.com/) · [GitHub](https://github.com/chabelbossa)

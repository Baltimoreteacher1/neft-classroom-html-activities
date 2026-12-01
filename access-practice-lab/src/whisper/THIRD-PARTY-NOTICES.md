# Local transcription notices and provenance

The optional local transcription feature is off until a learner chooses **Download and transcribe on this device**. That action loads the application’s lazy Transformers.js chunk, a same-origin ONNX Runtime WebAssembly pair, and the pinned model files from Hugging Face. Audio is decoded into an in-memory `Float32Array` and passed directly to ONNX Runtime Web; neither audio nor generated text is sent to a service or persisted by this feature.

## Components

| Component | Exact version / source | License / notice |
| --- | --- | --- |
| `@huggingface/transformers` | npm `4.3.2` | Apache-2.0; full text in `licenses/TRANSFORMERS-APACHE-2.0.txt` |
| `onnxruntime-web` | npm `1.31.0-dev.20260914-8d85527a0` (the exact Transformers.js dependency) | MIT; full text in `licenses/ONNXRUNTIME-MIT.txt` |
| ONNX Runtime Web SIMD WASM + module loader | copied from the exact `onnxruntime-web` package above | MIT; same notice as ONNX Runtime Web |
| Whisper Tiny ONNX model | `onnx-community/whisper-tiny`, repository commit `ff4177021cc41f7db950912b73ea4fdf7d01d8e7`; `dtype: q8` | License metadata needs interpretation; see below. Source-repository MIT text in `licenses/WHISPER-MIT.txt`; Apache-2.0 text in `licenses/APACHE-2.0.txt` |

## Model provenance and license caveat

The selected ONNX repository’s pinned model card identifies `openai/whisper-tiny` as its base model and shows the Transformers.js format, but does not carry a `LICENSE` file or a license field at the pinned commit. The [base model card](https://huggingface.co/openai/whisper-tiny) labels the base model Apache-2.0, while [OpenAI’s Whisper source repository](https://github.com/openai/whisper) describes code and model weights as MIT licensed and includes the MIT text. The ONNX conversion repository itself does not resolve that discrepancy. This implementation includes both notices and records both claims; it does not infer that the converter’s published files have a single unambiguous license. The model card and selected revision are linked in the product notice and tests.

## Exact notices

- Transformers.js: Apache License 2.0, included at `licenses/TRANSFORMERS-APACHE-2.0.txt`.
- ONNX Runtime Web: MIT License, copyright Microsoft Corporation, included at `licenses/ONNXRUNTIME-MIT.txt`.
- Whisper upstream: MIT License, copyright 2022 OpenAI, included at `licenses/WHISPER-MIT.txt`.
- Apache-2.0 model-card claim: full Apache-2.0 text included at `licenses/APACHE-2.0.txt`.

The measured first-use transfer is approximately **59 MB** (about 56 MiB) on the production artifact: 43.9 MB of model/config/tokenizer responses from the pinned Hugging Face snapshot, a 0.62 MB lazy worker bundle, and 14.3 MB WASM plus its module loader from this site. Browser cache state and HTTP compression can change the wire total. The model downloads only after the learner’s action; this feature does not write the editable transcript or audio to persistent storage.

The production worker is emitted deterministically to `vendor/whisper/whisper-worker.js` by `npm run build:access-whisper`, which is part of the standard `npm run build`. The pinned `onnxruntime-web` version selects its external-WASM package export so the large WASM binary is not embedded in the worker bundle. A Chromium smoke test against `dist/` confirms that the worker initializes from the built static route and fetches the ONNX WASM from the same origin.

# Vendored MediaPipe object detector (Home Word Hunt)

Used only by `/access-practice-lab/word-hunt` (`src/word-hunt/camera.js`), and loaded only after the learner taps
"Start camera". Everything is served from this folder. Nothing is fetched from a CDN, and no frame, image or label
leaves the device.

## Sources

| Item                                                                                              | Version                                  | Source                                                                                                                                                                                                                                       | License                           |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `@mediapipe/tasks-vision` (`vision_bundle.mjs`, `wasm/vision_wasm_internal.{js,wasm}`, `LICENSE`) | 1.4.0 (npm `latest`, fetched 2026-12-16) | `npm pack @mediapipe/tasks-vision@1.4.0`, tarball `https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-1.4.0.tgz`, integrity `sha512-XWynWyK9Zv9b7EjFt9gIRLe9GYUubpi0r7y8Tsr/4uoharaPxG1SpntU8l0XT47QenylzuvXnjQBzgnuAamc/g==` | Apache-2.0 (`LICENSE`)            |
| EfficientDet-Lite0 object detector, int8 (`models/efficientdet_lite0.tflite`)                     | model version 1                          | `https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite`                                                                                                                        | Apache-2.0 (MediaPipe model card) |

Only the files the page loads were copied: the non-module WASM loader (`FilesetResolver.forVisionTasks()` asks for
`vision_wasm_internal.*`). The `*_module_internal.*` WASM variant (another 15 MB), the `.cjs`/`.js` bundles, source maps,
type definitions and the 1.4 MB `NOTICE` file from the package were left out.

## Local patch: usage logging removed

`vision_bundle.mjs` 1.4.0 sends usage statistics to `https://odml.pa.googleapis.com/v1/log` (a POST every 60 seconds
and when a task closes). The lab's privacy rule allows no request beyond these static files, so the copy here is
patched in three places, in the logger class only:

1. `this.h=setInterval(()=>{this.flush()},6e4)}` → `this.h=void 0}` (no timer)
2. `flush(t,e){if(this.error)` → `flush(t,e){this.i=[];t?.();return;if(this.error)` (flush drops the queue and returns)
3. `url:"https://odml.pa.googleapis.com/v1/log"` → `url:"about:blank"`

Upstream sha256 of the unpatched file: `17897aaa970254b67480e15e574a07eefff881b837e64e686e0b09ccd1db80e6`.
`tools/word-hunt.test.mjs` fails if the bundle contains the logging host again. Re-apply the patch after any upgrade
and confirm with a network log that no request leaves the origin.

## Files (sha256 checked by `tools/word-hunt.test.mjs`)

| File                               | Bytes    | sha256                                                             |
| ---------------------------------- | -------- | ------------------------------------------------------------------ |
| `vision_bundle.mjs`                | 156361   | `363c955ef6943c9fd886fef8ff47c0f24d93fc04caad6f14af4ddb7ba52e58d0` |
| `LICENSE`                          | 12331    | `8707eef0533987efc5b155d64761eeb6e20793f50b9bd1a68dad1cf4719d0ed8` |
| `wasm/vision_wasm_internal.js`     | 336883   | `6923fb81cd329cc178bf6431810b075a5318ed82d4727ed0c14b99b4657159bb` |
| `wasm/vision_wasm_internal.wasm`   | 14754812 | `f576c8eb51efd419e700b13c5802cfb9df1d150e1ada442a73eb1194bb2683e3` |
| `models/efficientdet_lite0.tflite` | 4602795  | `0720bf247bd76e6594ea28fa9c6f7c5242be774818997dbbeffc4da460c723bb` |

Total: about 19.9 MB, all fetched lazily on the first "Start camera" tap. Each file is under the 25 MiB Cloudflare
Pages per-file limit.

## Deployment note

The site's `Permissions-Policy` sends `camera=()` (root `_headers` and `functions/_lib/lp-front.js`). While it does,
browsers block the camera on this page, and the Word Hunt says so and offers the picture hunt, which has the same
words. To turn the camera hunt on, `/access-practice-lab/word-hunt` needs `camera=(self)`, the way
`functions/_lib/security/csp.js` (`withCameraSelf`) already does for the Home Echo scanner.

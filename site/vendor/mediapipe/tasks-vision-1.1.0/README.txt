MediaPipe Tasks Vision 1.1.0 (npm package @mediapipe/tasks-vision@1.1.0), Apache License 2.0, (c) Google LLC.
Copied unchanged from the npm package so the camera drills do not depend on an outside CDN:
  vision_bundle.mjs, wasm/vision_wasm_internal.{js,wasm}, wasm/vision_wasm_nosimd_internal.{js,wasm}
(The *_module_internal files are only used when the library is loaded as a module worker, which the drills do not do.)
The pose model itself (pose_landmarker_lite.task) is NOT copied here: it is loaded from Google's model server.
License text: https://www.apache.org/licenses/LICENSE-2.0
To update: npm pack @mediapipe/tasks-vision@<version>, copy the same files into a new folder, and change MP_VER in the drill.

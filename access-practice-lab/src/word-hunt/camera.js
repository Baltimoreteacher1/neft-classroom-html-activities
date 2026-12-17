// Home Word Hunt · camera and on-device object detector.
//
// Nothing loads until the learner taps "Start camera": then the vendored MediaPipe Tasks Vision bundle, its WASM and
// the EfficientDet-Lite0 model come from /access-practice-lab/vendor/mediapipe/ (same origin, no CDN). Frames go from
// the <video> element straight into the detector in this tab. No frame, image or label is stored or sent anywhere.
// Detection runs about 4 times a second to keep Chromebooks cool. stop() ends every track and frees the detector.
import { BASE } from "../util.js";

const VENDOR = `${BASE}/vendor/mediapipe`;
/** The vendored MediaPipe bundle is loaded at run time from its own URL, never bundled (see RUNTIME_URL_IMPORTS). */
const VISION_BUNDLE = `${VENDOR}/vision_bundle.mjs`;
const FRAME_MS = 250;

let detector = null;
let detectorPromise = null;
let delegateUsed = "";

/** Why the camera cannot be offered here, or "" when it can be tried. */
export function cameraBlocker() {
  if (typeof navigator === "undefined" || typeof window === "undefined") return "unsupported";
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return "unsupported";
  const policy = document.permissionsPolicy || document.featurePolicy;
  try {
    if (policy?.allowsFeature && !policy.allowsFeature("camera")) return "policy";
  } catch {}
  return "";
}

const RELOAD_KEY = "accessPracticeLab:v1:word-hunt:camera-reload";

/**
 * The server allows the camera only on the Word Hunt page (functions/access-practice-lab/[[path]].js), and a
 * Permissions-Policy belongs to the document that was loaded. A learner who arrives here by in-app navigation still
 * has the previous page's policy, so the first tap reloads this page once to pick up the camera permission.
 */
export function canReloadForCamera() {
  try {
    return /\/word-hunt(?:\/|$)/i.test(location.pathname) && sessionStorage.getItem(RELOAD_KEY) !== location.pathname;
  } catch {
    return false;
  }
}

export function reloadForCamera() {
  try {
    sessionStorage.setItem(RELOAD_KEY, location.pathname);
  } catch {}
  location.reload();
}

async function createDetector(allowlist) {
  const { FilesetResolver, ObjectDetector } = await import(VISION_BUNDLE);
  const fileset = await FilesetResolver.forVisionTasks(`${VENDOR}/wasm`);
  const options = (delegate) => ({
    baseOptions: { modelAssetPath: `${VENDOR}/models/efficientdet_lite0.tflite`, delegate },
    runningMode: "VIDEO",
    maxResults: 5,
    scoreThreshold: 0.5,
    categoryAllowlist: allowlist,
  });
  try {
    detector = await ObjectDetector.createFromOptions(fileset, options("GPU"));
    delegateUsed = "GPU";
  } catch {
    detector = await ObjectDetector.createFromOptions(fileset, options("CPU"));
    delegateUsed = "CPU";
  }
  return detector;
}

/** Load the detector once per page visit (the allowlist is the authored vocabulary's COCO labels). */
export function loadDetector(allowlist) {
  if (detector) return Promise.resolve(detector);
  if (!detectorPromise)
    detectorPromise = createDetector(allowlist).catch((error) => {
      detectorPromise = null;
      throw error;
    });
  return detectorPromise;
}

export const detectorDelegate = () => delegateUsed;

/**
 * One camera session bound to a <video>. `onFrame(detections)` is called about 4 times a second.
 * Returns { stop } ; stop() is safe to call more than once.
 */
export async function startCamera(video, { allowlist, onFrame, onStatus }) {
  let stopped = false;
  let timer = 0;
  let stream = null;
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    if (stream) for (const track of stream.getTracks()) track.stop();
    stream = null;
    if (video) {
      try {
        video.pause();
      } catch {}
      video.srcObject = null;
    }
  };
  onStatus?.("asking");
  stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: "environment" }, width: { ideal: 640 }, height: { ideal: 480 } },
  });
  if (stopped) {
    stop();
    return { stop };
  }
  video.srcObject = stream;
  await video.play().catch(() => {});
  onStatus?.("loading");
  const det = await loadDetector(allowlist);
  if (stopped) return { stop };
  onStatus?.("running");
  let last = -1;
  const tick = () => {
    if (stopped) return;
    if (video.readyState >= 2 && video.currentTime !== last) {
      last = video.currentTime;
      try {
        const result = det.detectForVideo(video, performance.now());
        onFrame(result?.detections || []);
      } catch {}
    }
    timer = setTimeout(tick, FRAME_MS);
  };
  tick();
  return { stop };
}

/** Free the detector's memory (WASM heap and GPU context) when the learner leaves the page. */
export function releaseDetector() {
  const d = detector;
  detector = null;
  detectorPromise = null;
  try {
    d?.close();
  } catch {}
}

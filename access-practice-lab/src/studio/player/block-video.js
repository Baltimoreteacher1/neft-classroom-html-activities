import { mountQuestion } from "./question.js";
import { h, rt } from "./util.js";

/** A native, same-site video with explicitly answered, time-synchronized checkpoints. */
export function videoBlock(b, ctx) {
  const root = h("section", { class: "sp-video", "aria-label": b.title || ctx.t("video") });
  if (b.title) root.append(rt("h3", "sp-video-title", b.title));
  const video = h("video", { controls: true, preload: "metadata", playsinline: true, "aria-label": b.title || ctx.t("video") });
  let gate = null;
  if (b.src) {
    if (b.poster) video.poster = b.poster;
    const ext = /\.([a-z0-9]+)$/i.exec(b.src)?.[1]?.toLowerCase();
    video.append(h("source", { src: b.src, type: ext === "webm" ? "video/webm" : ext === "ogv" ? "video/ogg" : "video/mp4" }));
    if (b.captions) video.append(h("track", { kind: "captions", src: b.captions, srclang: b.captionsLang, label: ctx.t(b.captionsLang === "es" ? "captionsEs" : "captions"), default: true }));
    root.append(video);
  } else root.append(h("p", { class: "sp-note-small", role: "note" }, ctx.t("videoMissing")));

  const checkpoint = h("div", { class: "sp-video-checkpoint", "aria-live": "polite" });
  const transcript = h("details", { class: "sp-video-transcript" }, h("summary", null, ctx.t("transcript")));
  for (const p of String(b.transcript || "").split(/\n\s*\n/).filter(Boolean)) transcript.append(rt("p", "", p));
  root.append(checkpoint, transcript);

  const unresolved = () => b.checkpoints.find((cue) => !ctx.session.responseComplete(cue.question.id));
  function hold(cue) {
    if (gate || !cue) return;
    gate = cue;
    video.pause();
    if (Math.abs(video.currentTime - cue.at) > 0.12) video.currentTime = cue.at;
    checkpoint.replaceChildren();
    const q = cue.question;
    mountQuestion(checkpoint, q, ctx, {
      index: b.checkpoints.indexOf(cue),
      total: b.checkpoints.length,
      last: true,
      nextLabel: ctx.msg("resumeVideo"),
      initialResponse: ctx.session.response(q.id),
      onResponse: (value) => ctx.session.recordResponse(q.id, value),
      onDone: () => ctx.session.completeResponse(q.id),
      onNext: () => {
        gate = null;
        checkpoint.replaceChildren();
        video.play().catch(() => {});
        video.focus();
      },
    });
  }
  const checkTime = () => {
    const cue = unresolved();
    if (cue && video.currentTime >= cue.at) hold(cue);
  };
  if (b.src) {
    video.addEventListener("timeupdate", checkTime);
    video.addEventListener("seeking", () => {
      if (gate) {
        video.pause();
        if (Math.abs(video.currentTime - gate.at) > 0.12) video.currentTime = gate.at;
      } else checkTime();
    });
    video.addEventListener("play", () => { if (gate) video.pause(); });
  }
  return root;
}

// Lesson and unit titles in /data/curriculum-manifest.json are {en, es}. Classic-script pages read them
// through here so an object is never concatenated into text a person reads.
globalThis.manifestTitle = function manifestTitle(title, lang) {
  if (title && typeof title === "object") return title[lang] || title.en || "";
  return String(title || "");
};

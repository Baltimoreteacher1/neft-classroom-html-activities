// Catch-all for paths with no Function of their own: the static file answers, and a missing picture, audio file or
// download is read from R2 (_lib/r2-media.js).
import { withR2Media } from "./_lib/r2-media.js";

export async function onRequest(context) {
  return withR2Media(context, await context.next());
}

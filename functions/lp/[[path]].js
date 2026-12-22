// The Language Page front layer on thelanguagepage.com; every other host passes through untouched (functions/_lib/lp-front.js).
import { onRequest as front } from "../_lib/lp-front.js";
import { withR2Media } from "../_lib/r2-media.js";

export async function onRequest(context) {
  return withR2Media(context, await front(context));
}

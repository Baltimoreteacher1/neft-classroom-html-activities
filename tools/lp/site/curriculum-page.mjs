// Body of /strategies/curriculum/ (Bring my curriculum). A static shell: pages/curriculum.js fills it on the device.
import { html } from "./util.mjs";

export function curriculumBody(T) {
  return html`<div class="wrap ss-wrap">
${T("ss.cur.intro", "p", 'class="at-lede ss-intro"')}
<div class="ss-app ss-app-full cur-app" data-ss-app="curriculum"><p class="muted" data-ss-loading>${T("ss.loading")}</p></div>
<noscript><p class="note">${T("ss.noscript")}</p></noscript>
<p class="ss-privacy no-print">${T("ss.privacy.line")} <a href="/strategies/evidence/#privacy">${T("ss.privacy.more")}</a></p>
</div>`;
}

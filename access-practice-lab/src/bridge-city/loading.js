// Bridge City loading state (flag memorable_polish): a small drawn bridge that gains a stone at a time, with the words beside
// it. Static inline SVG and its own few rules, because it shows before bridge-city.css has loaded. Under reduced or calm motion
// all four stones are simply there.
export const storyLoadingHTML = (text) =>
  `<div class="panel route-loading bc-loading" role="status"><svg viewBox="0 0 220 90" width="220" height="90" aria-hidden="true" focusable="false">
<style>.bcl-s{fill:#F2C15B;stroke:#24323F;stroke-width:2}@media (prefers-reduced-motion:no-preference){html:not([data-a11y-motion]) .bcl-s{opacity:0;animation:bcl 1.6s ease-in-out infinite}.bcl-s:nth-of-type(2){animation-delay:.3s}.bcl-s:nth-of-type(3){animation-delay:.6s}.bcl-s:nth-of-type(4){animation-delay:.9s}}@keyframes bcl{0%,15%{opacity:0}40%,100%{opacity:1}}</style>
<rect x="0" y="62" width="220" height="28" fill="#5FB3C4"/><rect x="22" y="34" width="22" height="50" fill="#9AA7B0" stroke="#24323F" stroke-width="2"/><rect x="176" y="34" width="22" height="50" fill="#9AA7B0" stroke="#24323F" stroke-width="2"/>
<rect class="bcl-s" x="50" y="30" width="26" height="14" rx="2"/><rect class="bcl-s" x="78" y="30" width="26" height="14" rx="2"/><rect class="bcl-s" x="106" y="30" width="26" height="14" rx="2"/><rect class="bcl-s" x="134" y="30" width="26" height="14" rx="2"/></svg><p>${text}</p></div>`;

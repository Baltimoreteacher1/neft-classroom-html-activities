// Skywritten — small faces for the DOM: Nela beside a caption, and who can hold a cord.
const kite = (a, b) => `<path d="M24 3 42 20 24 45 6 20z" fill="${a}"/><path d="M24 3 42 20H24z" fill="${b}"/><path d="M24 3v42M6 20h36" stroke="#5b3a1f" stroke-width="2"/>`;
const NELA = `<path d="M8 47Q8 33 24 33t16 14z" fill="#b9562f"/><path d="M35 14q9 8 5 25" stroke="#2a1812" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="24" cy="21" r="13" fill="#2a1812"/><ellipse cx="25" cy="24" rx="10.5" ry="11" fill="#b9774c"/><path d="M13 22q1-12 13-12 9 0 10 9-9-1-13-5-2 6-10 8" fill="#2a1812"/><circle cx="21" cy="25" r="1.9" fill="#1c0f0a"/><circle cx="30" cy="25" r="1.8" fill="#1c0f0a"/><path d="M22 30.500q3.500 2.600 6.500 0" stroke="#1c0f0a" stroke-width="1.600" fill="none" stroke-linecap="round"/><path d="M12 35q12 7 24 0l1 5q-13 6-26 0z" fill="#f2b84b"/>`;
export const FACE = `<circle cx="24" cy="24" r="23" fill="#1f6f73"/><clipPath id="nf"><circle cx="24" cy="24" r="23"/></clipPath><g clip-path="url(#nf)">${NELA}</g>`;
export const ICON = {
  nela: NELA,
  heron: kite("#c25f3d", "#e59068"),
  swift: kite("#c98a1f", "#f2b84b"),
  long: `<path d="M5 30q9-18 19-7t19-8" stroke="#1fa6a2" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M5 28q9-18 19-7t19-8" stroke="#8fe0d4" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  vane: `<path d="M24 16v30M14 46h20" stroke="#a9c2cd" stroke-width="3"/><path d="M5 16h28M33 9l10 7-10 7z" stroke="#a9c2cd" stroke-width="3" fill="#a9c2cd"/><circle cx="24" cy="16" r="4" fill="#f2b84b"/>`,
};

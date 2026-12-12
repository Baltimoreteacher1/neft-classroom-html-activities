// Small outline icons (24x24, currentColor). Decorative: pair them with visible text or an aria-label on the button.
const p = (d, extra = '') => `<svg class="ico" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
export const icon = {
  pavement: p('<path d="M3 20 L9 6 H15 L21 20Z"/><path d="M12 8 V10 M12 13 V15 M12 17 V19"/>'),
  bed: p('<rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M12 14 V7 M12 10 Q8 10 7 6 Q11 6 12 10 M12 11 Q16 11 17 7 Q13 7 12 11"/>'),
  drain: p('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M8 9 V15 M12 9 V15 M16 9 V15"/>'),
  record: p('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3 H15 V6 H9Z M8 11 H16 M8 15 H14"/>'),
  person: p('<circle cx="12" cy="8" r="4"/><path d="M4 21 Q4 13 12 13 Q20 13 20 21"/>'),
  hat: p('<circle cx="12" cy="9" r="3.5"/><path d="M4 21 Q4 14 12 14 Q20 14 20 21 M6 6 H18"/>'),
  runoff: p('<path d="M7 3 Q4 8 7 10 Q10 8 7 3Z M16 3 Q13 8 16 10 Q19 8 16 3Z"/><path d="M4 20 Q8 14 12 17 T20 14 M17 12 L20 14 L17 16"/>'),
  soak: p('<path d="M12 3 V13 M8 9 L12 13 L16 9"/><path d="M3 16 H21 M3 20 H21" stroke-dasharray="3 3"/>'),
  evidence: p('<circle cx="10" cy="10" r="6"/><path d="M15 15 L21 21"/>'),
  recommend: p('<path d="M4 5 H20 V15 H12 L7 20 V15 H4Z"/><path d="M8 10 L11 12.5 L16 7.5"/>'),
  listen: p('<path d="M4 9 H8 L13 5 V19 L8 15 H4Z"/><path d="M16 8 Q19 12 16 16 M18.5 5.5 Q23 12 18.5 18.5"/>'),
  mic: p('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11 Q5 18 12 18 Q19 18 19 11 M12 18 V22"/>'),
  gear: p('<circle cx="12" cy="12" r="3"/><path d="M12 2 V5 M12 19 V22 M2 12 H5 M19 12 H22 M5 5 L7 7 M17 17 L19 19 M5 19 L7 17 M17 7 L19 5"/>'),
  check: p('<path d="M5 12.5 L10 17.5 L19 7"/>'),
  next: p('<path d="M5 12 H19 M13 6 L19 12 L13 18"/>'),
  prev: p('<path d="M19 12 H5 M11 6 L5 12 L11 18"/>'),
  print: p('<path d="M7 9 V3 H17 V9 M7 17 H4 V9 H20 V17 H17 M7 14 H17 V21 H7Z"/>'),
  trash: p('<path d="M4 7 H20 M9 7 V4 H15 V7 M6 7 L7 21 H17 L18 7"/>'),
  globe: p('<circle cx="12" cy="12" r="9"/><path d="M3 12 H21 M12 3 Q7 12 12 21 Q17 12 12 3"/>'),
  star: p('<path d="M12 3 L14.5 9 L21 9.5 L16 14 L17.5 20.5 L12 17 L6.5 20.5 L8 14 L3 9.5 L9.5 9Z"/>'),
  lock: p('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11 V8 Q8 4 12 4 Q16 4 16 8 V11"/>'),
};
export const clueIcon = { pavement: icon.pavement, bed: icon.bed, drain: icon.drain, record: icon.record, gardener: icon.hat, neighbor: icon.person };
export const nextStepIcon = ['drain', 'bed', 'evidence'].map((k) => icon[k]);

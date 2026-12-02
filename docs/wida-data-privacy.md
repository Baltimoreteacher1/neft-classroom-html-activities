# WIDA Data Studio — privacy

- **No student data is uploaded.** All parsing (CSV, XLSX, PDF text), validation, analysis and report generation run in the browser. There is no server-side storage of student data, no OCR service and no AI service; the Data Explorer is a fixed set of local computations. The one write to the server is the optional class assignment in Act and assign (see below), which carries activity links and a due date, not student data.
- **Storage:** browser `localStorage` on the teacher's device, beside the Teacher Hub roster (see the architecture doc for keys). Student names are the hub's aliases.
- **Access:** on eduwonderlab.com `/access-teacher/*` is behind the site's teacher gate (HTTP Basic, `SITE_PASSWORD`). On thelanguagepage.com it is served with no password (`LAB_HOST_OPEN`; Joel, 2026-11-17). Pages carry `noindex` on both. This protects the page, not the device: anyone using the same browser profile can see the data, as with the rest of the Teacher Hub.
- **Import confirmation:** every import goes through validation and review; nothing is saved until the teacher confirms. Conflicts are kept unless the teacher chooses to replace them. The last 10 imports can be undone.
- **Deletion:** delete a single result; delete all MODEL results and studio settings; the Teacher Hub's own *Remove everything* clears ACCESS results and the roster.
- **Audit log:** the last 500 actions (import, undo, delete, print, export) with time and counts, never names or scores.
- **Exports:** reports carry a confidentiality line, the data sources and dates; CSV exports are generated locally. Demo exports are prefixed `synthetic-`.
- **Demo mode:** fictional students only, generated on the fly, never written to the real stores.
- **Act and assign:** the Act view reads the site's own static content files and, if you pick a BCPSS unit, the read-only unit list and unit detail from `/api/bcpss`. Nothing about a student is sent. When you assign to a class, the studio sends activity ids, titles, app-relative links and an optional due date to `/api/class/settings` for the class you choose, and nothing else. Assignments go to the whole class: the class service has no group or single-student audience. Accept, edit and dismiss choices stay in the browser with the studio's other settings.
- **Not done:** no server accounts, role-based server authorization or encrypted server storage exist for this module, because no student data leaves the device. A shared or school-wide version would need those, plus a data-processing review, before handling identifiable records off-device.

## Added December 2026

- **Session-only workspace:** Data and privacy > "Keep my changes only for this session" writes changes to this tab's session storage; saved data on the device is left as it was and nothing new is saved.
- **Backup and restore:** one JSON file covering the Studio's stores and the hub's two score stores. It contains student data; the page says so. Restore validates the file (kind, schema, known keys, size) before writing anything.
- **Delete everything:** removes the Studio and score stores from the device and the session after an explicit confirmation.
- **Network check:** `tools/access-predict-privacy-e2e.mjs` walks every section in a real browser and fails on any request to another origin, any student name in a URL, header, body, address bar or console line.
- **Documents:** exports are built on the device. Sensitive sections are off by default and every section can be switched off in the privacy preview before export.
- **Still not done:** no FERPA, state or district compliance determination has been made. BCPSS and MSDE requirements need a person's review before real student data is used.
- **PDF export:** the PDF file is built in the browser with the site's own vendored pdfmake and fonts (`assets/vendor/pdfmake-0.2.20`); the report text never goes to a server. It has no accessibility tags; use Print and Save as PDF for a tagged file. Spanish text in family documents is a draft that no native speaker has reviewed.

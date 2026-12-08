# Language Page decisions, 2026-12-08

## lp-separate-from-eduwonderlab

Joel, 2026-12-08: "Separate it from eduwonderlab."

On thelanguagepage.com no page names EduWonderLab or sends a visitor to eduwonderlab.com:

- Footers and disclaimers say The Language Page (`maker()` and `isLanguagePage()` in `access-practice-lab/src/brand.js`);
  eduwonderlab.com keeps its own name from the same code.
- Site-map destinations marked `external` (they live on eduwonderlab.com) are not listed on this host.
- The front layer (`tools/lp/site/`) carries no "Powered by EduWonderLab" line or eduwonderlab.com links.
- The shared Learning Studios landing page is rebranded on the way out and loses its Curriculum Hub links
  (`brandLabHtml` in `functions/_lib/language-page.js`).

Not changed: what any existing URL answers (redirects and gates stay as they are), and the "Move my progress"
instructions that tell a visitor how to bring saved work over from eduwonderlab.com.

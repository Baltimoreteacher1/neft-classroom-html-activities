// The editorial-transparency page: how the practice is made, what has and has not been reviewed, where AI was used,
// and what this site cannot tell you. Every statement here is read from a record in the repository, named beside it:
//   docs/language-page/claims-ledger.md   (C-002 and C-006 are unverified, so neither claim appears here)
//   docs/language-page/human-required.md  (H-03, H-04, H-05, H-10, H-19: the reviews no person has done)
//   docs/language-page/ai-model-cards.md  (the seven AI routes this host serves, and the rule they follow)
//   docs/teach-back-echo-contracts.md     (what a postcard link and a Home Echo code hold and send)
//   tools/lp/data/spanish-review.json     (the Spanish review status table, rendered by review-status.mjs)
//   tools/lp/gates                        (G-01, G-02, G-07, G-08, G-10, G-11, G-12: what is checked before a release)
// A statement that cannot be traced to one of these does not belong here. Update STATUS_DATE when the review list changes.
import { reviewStatusTable } from "./review-status.mjs";
import { html, raw } from "./util.mjs";

export const STATUS_DATE = "December 11, 2026";

export const editorialHero = () => ({
  eyebrow: "About",
  title: ["How we make this"],
  size: "lg",
  lede: "What the practice is built from, what has been checked and by whom, where AI was used, and what this site cannot tell you.",
  mini: true,
});

export function editorial(data) {
  return html`<div class="wrap at-main at-editorial prose">
<nav class="toc" aria-label="On this page"><ul>
<li><a href="#methodology">Methodology</a></li>
<li><a href="#content">How content is made</a></li>
<li><a href="#review">What has been reviewed</a></li>
<li><a href="#ai">Where AI is used</a></li>
<li><a href="#limits">What practice here cannot tell you</a></li>
<li><a href="#corrections">Corrections and contact</a></li>
</ul></nav>

<h2 id="methodology">Methodology</h2>
<p>Each practice set builds one language skill in one of four domains, listening, speaking, reading or writing, for one grade band. Where the author has made the judgment, a set is tagged with one of WIDA's four Key Language Uses: Narrate, Inform, Explain or Argue. Those tags are the author's own mapping, written so teachers can search and plan. They are not WIDA's tags and they are not a WIDA certification.</p>
<p>Every practice item has an answer key, a stated reason for each answer choice, and a named misconception behind each wrong choice. Students can work with a sentence frame, a word bank or a model, and the support is meant to be faded as they need it less. Scaffolds change how much help a student has. They are not meant to lower what the task asks.</p>

<h2 id="content">How content is made</h2>
<p>Every practice item, frame and activity is original and written for this site by a Grade 6 math and ESOL teacher in Baltimore City Public Schools. The site uses no WIDA test items.</p>
<p>Content is kept as data files and turned into pages by a generator, so one correction reaches every page that uses it. A release does not go out until automated checks pass. They confirm that:</p>
<ul>
<li>every internal link resolves, and every address that worked before still works;</li>
<li>every practice item has a key, a reason for each choice, and a misconception for each wrong choice;</li>
<li>every computed math answer is recomputed exactly;</li>
<li>every page carries the notice that this is not an official test; and</li>
<li>every interface string exists in English and Spanish.</li>
</ul>
<p>A separate browser check looks for requests to other websites on the pages in the site map.</p>
<p>These are automated checks. They find structural mistakes. They are not expert review, and they do not show that an item is a good one.</p>

<h2 id="review">What has been reviewed</h2>
<p>Status as of ${STATUS_DATE}. Reviews no person has done yet:</p>
<ul>
<li><strong>WIDA tags.</strong> The Key Language Use, domain and proficiency-range tags are the author's. A WIDA-trained teacher has not reviewed them, and tags the author was unsure of are marked as inferred.</li>
<li><strong>Spanish.</strong> Spanish text is drafted with machine assistance in the familiar register for students. A native speaker has not reviewed it, and pages that show it say so.</li>
<li><strong>Listening audio.</strong> Listening passages are read aloud by the device's voice. No human recording has been made.</li>
<li><strong>Screen readers.</strong> The pages are checked with automated accessibility tools and by keyboard. A formal screen-reader pass has not been done. See <a href="/about/accessibility/">Accessibility</a>.</li>
<li><strong>Effect on learning.</strong> Nobody has measured whether this practice improves anything, and the site makes no claim that it does.</li>
<li><strong>Interactive lessons.</strong> The two sample lessons and any lesson a teacher builds are put together by fixed rules. No teacher has reviewed the samples yet.</li>
<li><strong>Teach-Back Postcards and Home Echo.</strong> Home Echo answers are what families report about themselves. It is a pilot, not district-wide evidence. See <a href="/about/privacy/#teach-back">what the postcard and Echo send</a>, which is nothing unless a teacher presses the share button.</li>
</ul>
<h3 id="spanish-review">Spanish review status</h3>
<p>The review status of each set of family-facing Spanish text is kept in one file in the site's source, <code>tools/lp/data/spanish-review.json</code>, and shown below. A set is marked reviewed only when a reviewer, named by role, approves it there.</p>
${raw((data && reviewStatusTable(data)) || "")}

<h2 id="ai">Where AI is used</h2>
<p>AI tools helped draft some practice content, some Spanish text and the code behind this site. Anything drafted that way went through the same automated checks as everything else, and AI-assisted Spanish is labelled as a draft until a native speaker reviews it.</p>
<p>Seven features on this site call an AI model while someone uses it: a question guide for adults, a summary of teachers' anonymized questions, a book coach, a tool that compiles an activity from a description, and three class tools that give writing feedback, give hints and speak as a character. By design the model chooses among moves the author wrote, asks a question, or answers from text the author wrote. It does not write a learner's work and it does not give a score or a level. The <a href="/access-practice-lab/privacy">privacy page</a> lists each one and what it sends. No independent evaluation of these features has been done.</p>

<h2 id="limits">What practice here cannot tell you</h2>
<p>This is original practice inspired by the WIDA ELD Standards Framework. It is not an official WIDA or ACCESS for ELLs assessment, and the site is not affiliated with, endorsed by or sponsored by WIDA or the state. Practice tests here are fixed sets that give students a feel for the format. They do not reproduce the real test's routing, timing, scoring or difficulty, and they never give a score or a proficiency level. Do not use a result here to place a student or to predict an ACCESS score.</p>

<h2 id="corrections">Corrections and contact</h2>
<p>Facts about WIDA ACCESS on this site were checked against WIDA's public pages and state documents, and anything not confirmed word for word is marked as approximate. When a fact or an item is corrected, the source file is fixed and every page that uses it is regenerated.</p>
<p>This site has no public email address or feedback form, because it has no contact form. The Mr. Neft guide keeps typed questions for 90 days with names, emails and phone numbers replaced. Teachers in Baltimore City can reach the team through their ESOL office. The site does keep anonymous counts of how activities are used (started, helped, finished, left); see <a href="/about/privacy/#activity-counts">Activity counts</a> for what they hold and how to turn them off.</p>
</div>`;
}

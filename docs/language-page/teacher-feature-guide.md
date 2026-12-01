# Teacher feature guide

Updated 2026-11-30. This guide covers the local Create workflow and Activity Studio tools present in this release branch. It does not describe features that are still under development.

## Create a resource from your own file

1. Open an eligible teacher page in the ACCESS Practice Lab and choose **Create**.
2. Choose **Use your own file or text**.
3. Select a Word file (`.docx`), plain-text file (`.txt`, `.md`, or `.csv`), or a digital PDF with selectable text. You can also paste text.
4. Review the extracted content and the draft resource. Correct anything uncertain before giving it to students.
5. Open the draft in Activity Studio to revise questions, answer keys, language supports, and layout. Preview it as a student before exporting.
6. Use the available output that fits the class: interactive HTML, browser print/save as PDF, or an editable Word file. The packet tray can combine supported resources.

PDF files are processed in the browser with the site's self-hosted PDF.js runtime. The file is not uploaded. The current limits are 5 MB, 10 pages, and 160,000 extracted characters. If an import reaches a limit, the draft includes a reminder to compare it with the original. Scanned/image-only PDFs are not OCRed; use a text-based PDF or paste the text instead.

## Build and deliver a structured activity

Activity Studio provides a curated editor for interactive activities, worksheets, games, and checks. Add a passage, vocabulary, image, table, organizer, audio prompt, diagram, animation, or question. Use the built-in validation to check missing stems and answer keys, then open the student preview. Student work and teacher drafts continue using the platform's existing local-save and class-delivery routes.

Use an explicit English, Spanish, or bilingual choice for each authored prompt. Check that text, alternative text, captions, and directions make sense in the chosen language. Device speech voices can vary; they are read-aloud support, not official assessment audio.

## Privacy and review

- Review every imported or generated draft. The tool does not certify the correctness, license, accessibility, or curriculum alignment of teacher-provided material.
- PDF bytes and extracted text stay in the current browser flow; this import adds no third-party upload or analytics request.
- Do not upload student records, confidential IEP information, or copyrighted material you lack permission to use.
- Check captions and transcripts before assigning media. A transcript is also the text alternative when a video is printed or exported as a standalone file.

## Routes touched in this advancement

| Route | Teacher/student use |
| --- | --- |
| `/access-practice-lab/tools` | Existing Create entry used for the tested local PDF-import flow. |
| `/access-practice-lab/activity-studio` | Structured activity editing and student preview, including timestamped video checkpoints with local response persistence, caption language selection, transcript, and print/standalone fallbacks. |
| `/access-practice-lab/demand` | Language Demand Analyzer; its stylesheet now loads only when this route is opened. |
| `/access-practice-lab/vocab-curriculum` | Vocabulary investigations; their stylesheet now loads only when this route is opened. |

The Create button is also available on other routes listed by the capability registry in `access-practice-lab/src/create/routes.js`; use the route itself as the starting point rather than constructing an unpublished URL.

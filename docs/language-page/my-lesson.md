# My lesson: the teacher's lesson, on the student's screen

A classroom teacher fills in one form (grade, topic, question, how students use language, key words) and gets a student
lesson, a QR code, board slides and the printables. No account, no upload, no teacher prep beyond the form.

## Where it lives

| Who | Where | Code |
| --- | --- | --- |
| Teacher | `/access-teacher/classroom/` → **Student lesson** tab; a BCPSS unit fills the form in | `access-teacher/classroom/{card,student-lesson,lesson-words,saved-lessons}.js` |
| Teacher | `/access-practice-lab/topic-studio` → "Keep and share" | `src/topic-studio/student.js` |
| Student | `/access-practice-lab/my-lesson#l=…` (or the scanned `#n=…`) | `src/my-lesson/{view,parts,engine,lesson,store,frames}.js`, `my-lesson.css` |
| Class | `/access-practice-lab/my-lesson/board#l=…` (7 slides, keys or clicker) | `src/my-lesson/board.js` |

## The student's five steps

1. **Words**: know it, think so, or new to me; say what each means (grades K–2 can tell a partner instead).
2. **Idea map**: connect two words with a phrase that fits the language use, then fix the sentence.
3. **Say it**: sentence frames with more support, some support, or on my own. Recording is optional and stays on the device.
4. **Tell Sol**: explain it to a scripted classmate who missed class. Sol asks for what is missing (a word, a
   because, an order), never marks wrong and never says it understands the content. The disclosure stays on screen.
5. **My page**: print it, copy it, or (only after joining a class) press "Share with my teacher".

## The link

The whole lesson travels after `#`, which a browser never sends to a server. `#l=` is the packed lesson; a QR code
carries the same bytes as digits (`#n=`), which QR stores in less room, and the page rewrites it to `#l=`. The reader is
strict (`readLesson`): anyone can write a link, so only the known fields with the same limits are accepted, and links,
email addresses, phone numbers and blocked words are refused. `shared/qr/qr-code.mjs` draws versions up to 15 only when
a caller asks (`{ large: true }`); every other caller keeps the old limit.

## What is stored

On the student's device only, under `accessPracticeLabLocal:v1:myLessons` (outside the class-copy prefix; "Start
everything fresh" clears it). At most 8 lessons. A teacher's saved lessons are in that browser under
`accessTeacher:v1:classroomLessons` (at most 30). No student names are asked for.

## Limits

Sol's lines and the frames are authored, not generated. Spanish on the student page is a draft that no person has
reviewed. Nothing here is a score, a level or a claim about learning.

## Checks

`node --test tools/my-lesson.test.mjs tools/qr-large.test.mjs tools/access-classroom-kit.test.mjs tools/access-start-card.test.mjs`
and `node tools/my-lesson-e2e.mjs` (browser: teacher kit, QR scan, student page at 1280 and 390, board, broken link, axe).

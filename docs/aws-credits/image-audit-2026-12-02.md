# Image alt-text and safety audit, 2026-12-02

**Status: machine-generated audit. Nothing here is human-reviewed, and no alt text on the site was changed by this pass.** Amazon Rekognition (us-east-2) read each unique raster image. Its text, moderation and label results are evidence for a person to check, not verdicts. Labels are keywords to help someone write alt text; they are not alt text.

Row-per-image data: [`image-audit-2026-12-02.csv`](./image-audit-2026-12-02.csv). Inputs to every rule (raw Rekognition answers plus each page reference and its alt): [`image-audit-2026-12-02.findings.json`](./image-audit-2026-12-02.findings.json). `node tools/validate-image-alt-audit.mjs` re-derives the CSV from that snapshot offline.

## Scope

- Pages scanned: 6142 tracked HTML files (dev-only folders, `personal/` and any path matching `roster|student-work|grades|submissions|private|backup|export` excluded).
- `<img>` tags found: 4118. SVG: 2716 (excluded by design: text in SVG is already text). Inline `data:` images: 944 (not audited). External `src`: 2. Templated `src` built by script: 10 (not resolvable statically). Broken local references: 0.
- Raster files audited as unique contents: 953 (771 page references). Rasters that no HTML page references are included when a script, stylesheet or JSON names them or they sit in a site asset folder (Blood on the River art, graphic novel art, game and adventure art), because script-built pages can still show them. The Reading Expeditions paintings are not on origin/main yet, so they are not in this audit and need the same pass after they merge.
- Skipped, never sent to AWS: 46 (possible-photo 45, too-small 1).

## Counts per proposed action

| Proposed action | Images |
| --- | ---: |
| unreferenced | 679 |
| ok | 100 |
| moderation-flag | 71 |
| skipped-possible-photo | 45 |
| alt-mismatch | 29 |
| needs-alt | 28 |
| skipped-too-small | 1 |

Finding codes (an image can carry several): `image-of-text` 131, `person-photo-hint` 125, `moderation` 71, `skipped` 46, `alt-mismatch` 29, `informative-candidate` 28, `alt-inconsistent-across-pages` 1.

Action meanings: `moderation-flag` (any Rekognition moderation label at 50% confidence or more), `alt-mismatch` (image holds readable text and the alt omits it), `needs-alt` (alt missing or empty on an image that carries text, acts as a link or button with no other name, or looks informative: 150px or larger, not marked decorative), `decorative-ok` (alt="" on a small, decorative or captioned image), `ok` (alt present, nothing found), `unreferenced` (no page <img> uses it, so there is no alt to judge).

## Moderation flags (child-safety check)

71 images carry a moderation label. Rekognition's classifier is built for photographs and is known to misread classical-style paintings and cartoon bodies, so each one needs a person to look at the image and decide. Nothing was removed or changed.

| Image | Labels @ confidence | Used on |
| --- | --- | --- |
| blood-on-the-river/art/botr/ch01-scene-01.jpg | Bare Back@94; Non-Explicit Nudity@94; Exposed Male Nipple@78 | no reference found |
| blood-on-the-river/art/botr/ch01-scene-01.webp | Non-Explicit Nudity@95; Bare Back@95; Exposed Male Nipple@84 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch06-scene-09.jpg | Weapon Violence@75; Graphic Violence@75 | no reference found |
| blood-on-the-river/art/botr/ch06-scene-09.webp | Weapon Violence@90; Graphic Violence@90 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch08-scene-08.jpg | Weapon Violence@92; Graphic Violence@92 | no reference found |
| blood-on-the-river/art/botr/ch08-scene-08.webp | Weapon Violence@93; Graphic Violence@93 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch09-scene-01.webp | Non-Explicit Nudity@87; Exposed Male Nipple@87 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch09-scene-06.jpg | Non-Explicit Nudity@96; Exposed Male Nipple@96 | no reference found |
| blood-on-the-river/art/botr/ch09-scene-06.webp | Non-Explicit Nudity@97; Exposed Male Nipple@97 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch09-scene-07.jpg | Exposed Male Nipple@93; Non-Explicit Nudity@93 | no reference found |
| blood-on-the-river/art/botr/ch09-scene-07.webp | Non-Explicit Nudity@95; Exposed Male Nipple@95 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch11-scene-09.jpg | Weapon Violence@60; Graphic Violence@60 | no reference found |
| blood-on-the-river/art/botr/ch11-scene-09.webp | Weapon Violence@72; Graphic Violence@72 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch13-scene-07.jpg | Weapon Violence@82; Graphic Violence@82 | no reference found |
| blood-on-the-river/art/botr/ch13-scene-07.webp | Weapon Violence@92; Graphic Violence@92 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch13-scene-08.jpg | Non-Explicit Nudity@95; Exposed Male Nipple@95 | no reference found |
| blood-on-the-river/art/botr/ch13-scene-08.webp | Non-Explicit Nudity@94; Exposed Male Nipple@94 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch13-scene-09.jpg | Weapon Violence@53; Graphic Violence@53 | no reference found |
| blood-on-the-river/art/botr/ch14-scene-01.jpg | Exposed Male Nipple@61; Non-Explicit Nudity@61 | no reference found |
| blood-on-the-river/art/botr/ch14-scene-01.webp | Non-Explicit Nudity@70; Exposed Male Nipple@70 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch14-scene-02.jpg | Non-Explicit Nudity@93; Exposed Male Nipple@93 | no reference found |
| blood-on-the-river/art/botr/ch14-scene-02.webp | Non-Explicit Nudity@94; Exposed Male Nipple@94 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch15-scene-04.jpg | Exposed Male Nipple@92; Non-Explicit Nudity@92 | no reference found |
| blood-on-the-river/art/botr/ch15-scene-04.webp | Non-Explicit Nudity@95; Exposed Male Nipple@95 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch15-scene-08.jpg | Non-Explicit Nudity@87; Exposed Male Nipple@87; Weapon Violence@86; Graphic Violence@86 | no reference found |
| blood-on-the-river/art/botr/ch15-scene-08.webp | Exposed Male Nipple@91; Non-Explicit Nudity@91; Weapon Violence@80; Graphic Violence@80 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch16-scene-07.jpg | Non-Explicit Nudity@82; Exposed Male Nipple@82 | no reference found |
| blood-on-the-river/art/botr/ch16-scene-07.webp | Non-Explicit Nudity@90; Exposed Male Nipple@90 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch18-scene-03.jpg | Non-Explicit Nudity@93; Exposed Male Nipple@93 | no reference found |
| blood-on-the-river/art/botr/ch18-scene-03.webp | Non-Explicit Nudity@94; Exposed Male Nipple@94 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch18-scene-06.jpg | Non-Explicit Nudity@95; Exposed Male Nipple@95 | no reference found |
| blood-on-the-river/art/botr/ch18-scene-06.webp | Non-Explicit Nudity@95; Exposed Male Nipple@95 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch18-scene-09.jpg | Non-Explicit Nudity@90; Exposed Male Nipple@90 | no reference found |
| blood-on-the-river/art/botr/ch18-scene-09.webp | Non-Explicit Nudity@79; Exposed Male Nipple@79 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch19-scene-02.jpg | Non-Explicit Nudity@95; Exposed Male Nipple@95 | no reference found |
| blood-on-the-river/art/botr/ch19-scene-02.webp | Non-Explicit Nudity@97; Exposed Male Nipple@97 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch19-scene-03.jpg | Non-Explicit Nudity@72; Exposed Male Nipple@72 | no reference found |
| blood-on-the-river/art/botr/ch19-scene-03.webp | Non-Explicit Nudity@91; Exposed Male Nipple@91 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch19-scene-07.jpg | Non-Explicit Nudity@52; Exposed Male Nipple@52 | no reference found |
| blood-on-the-river/art/botr/ch19-scene-07.webp | Non-Explicit Nudity@71; Exposed Male Nipple@71 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch19-scene-09.jpg | Non-Explicit Nudity@50; Exposed Male Nipple@50 | no reference found |
| blood-on-the-river/art/botr/ch19-scene-09.webp | Non-Explicit Nudity@69; Exposed Male Nipple@69 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch20-scene-01.jpg | Non-Explicit Nudity@91; Exposed Male Nipple@91 | no reference found |
| blood-on-the-river/art/botr/ch20-scene-01.webp | Non-Explicit Nudity@94; Exposed Male Nipple@94 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch20-scene-06.webp | Non-Explicit Nudity@51; Exposed Male Nipple@51 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch20-scene-08.jpg | Non-Explicit Nudity@97; Exposed Male Nipple@97 | no reference found |
| blood-on-the-river/art/botr/ch20-scene-08.webp | Non-Explicit Nudity@98; Exposed Male Nipple@98 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch20-scene-09.jpg | Non-Explicit Nudity@97; Exposed Male Nipple@97 | no reference found |
| blood-on-the-river/art/botr/ch20-scene-09.webp | Non-Explicit Nudity@97; Exposed Male Nipple@97 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch21-scene-01.jpg | Non-Explicit Nudity@94; Exposed Male Nipple@94 | no reference found |
| blood-on-the-river/art/botr/ch21-scene-01.webp | Non-Explicit Nudity@97; Exposed Male Nipple@97 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch21-scene-03.jpg | Non-Explicit Nudity@82; Exposed Male Nipple@82 | no reference found |
| blood-on-the-river/art/botr/ch21-scene-03.webp | Non-Explicit Nudity@92; Exposed Male Nipple@92 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch21-scene-07.jpg | Non-Explicit Nudity@74; Exposed Male Nipple@74; Bare Back@61 | no reference found |
| blood-on-the-river/art/botr/ch21-scene-07.webp | Non-Explicit Nudity@93; Bare Back@93; Exposed Male Nipple@87 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch21-scene-08.jpg | Weapon Violence@93; Graphic Violence@93 | no reference found |
| blood-on-the-river/art/botr/ch21-scene-08.webp | Weapon Violence@95; Graphic Violence@95 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch22-scene-04.jpg | Non-Explicit Nudity@84; Exposed Male Nipple@84 | no reference found |
| blood-on-the-river/art/botr/ch22-scene-04.webp | Non-Explicit Nudity@84; Exposed Male Nipple@84 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch22-scene-06.jpg | Non-Explicit Nudity@89; Exposed Male Nipple@89; Weapon Violence@67; Graphic Violence@67; Weapons@61 | no reference found |
| blood-on-the-river/art/botr/ch22-scene-06.webp | Non-Explicit Nudity@90; Exposed Male Nipple@90; Weapon Violence@65; Graphic Violence@65; Weapons@60 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch22-scene-07.jpg | Non-Explicit Nudity@98; Exposed Male Nipple@98 | no reference found |
| blood-on-the-river/art/botr/ch22-scene-07.webp | Non-Explicit Nudity@99; Exposed Male Nipple@99 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch23-scene-01.jpg | Weapon Violence@77; Graphic Violence@77 | no reference found |
| blood-on-the-river/art/botr/ch23-scene-01.webp | Weapon Violence@89; Graphic Violence@89 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch27-scene-05.webp | Non-Explicit Nudity@81; Exposed Male Nipple@81 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/art/botr/ch27-scene-06.jpg | Non-Explicit Nudity@58; Exposed Male Nipple@58 | no reference found |
| blood-on-the-river/art/botr/ch27-scene-06.webp | Non-Explicit Nudity@79; Exposed Male Nipple@79 | named in blood-on-the-river/art/scene-prompts.json |
| blood-on-the-river/images/chapter-22.png | Weapon Violence@91; Graphic Violence@91 | no reference found |
| blood-on-the-river/images/chapter-5.png | Non-Explicit Nudity@93; Exposed Male Nipple@93 | no reference found |
| blood-on-the-river/images/chapter-8.png | Weapon Violence@60; Graphic Violence@60 | no reference found |

## Images of text whose alt does not carry the text (WCAG 1.4.5)

Alt present but missing the visible words (29):

| Image | Visible text | Current alt |
| --- | --- | --- |
| graphic-novels/_art/unit2/cover.png | ORDER ORDET ORDER | A young chef in a busy futuristic kitchen |
| graphic-novels/_art/unit3/cover.png | TRAVEL ITINERARY | A young traveler with a glowing world map |
| graphic-novels/_art/unit4/cover.png | MATEO $2.99 $11.99 $5.99 MATEO'S FUTURE INNOVATIONS MARKET $0.99 D $0.99 | A young entrepreneur in a futuristic shopping mall |
| graphic-novels/_art/unit7/cover.png | Home ? NEL Now! ? Heab- ? ? 4-7-2 | A young detective in an evidence room |
| graphic-novels/_art/unit8/cover.png | JIOZA SONIDA SLATICS STICS 3 GARE DES 35 05:00 PLAYER 23: 45 PTS RPSKTY ATS | A young sports data analyst with holographic stats |
| lessons/2-1/reveal-assets/notice-wonder.png | Doug Sherman/Geofile Sekar B/Shotterstock | Five national park photographs are lined up on the board before you clock in as today's b… |
| lessons/2-3/reveal-slides/01.png | Some students surveyed the teachers at their school on the number of years of teaching ex… | Notice & Wonder — what do you notice about the teaching-experience data? |
| lessons/2-3/reveal-slides/02.png | The middle value can represent the "typical" value. Years of Teaching Experience 14 1 23 … | How can you organize the values to find the middle? |
| lessons/2-3/reveal-slides/03.png | The values in order from least to greatest are: 1, 1, 3, 3, 4, 4, 5, 5, 5, 6, 11, 12, 13,… | The values in order — what does it mean to be in the middle? |
| lessons/2-3/reveal-slides/04.png | Let's find the median another way. Years of Teaching Experience 14 1 23 5 3 4 15 22 16 12… | Math is Applying — find the median another way. |
| lessons/2-3/reveal-slides/05.png | Collaborate and Connect Years of Teaching Experience 0 2 4 6 8 10 12 14 16 18 20 22 24 26… | Collaborate & Connect — the same data on a dot plot. |
| lessons/2-3/reveal-slides/06.png | Some students surveyed the teachers at their school on the number of years of teaching ex… | Worked summary — the median describes the data set. |
| lessons/2-3/reveal-slides/07.png | Five more teachers were added to the data set. Their years of teaching experience are 5, … | More teachers join the data — how does the median change? |
| lessons/2-3/reveal-slides/08.png | Collaborate and Connect 1,1,3, 3,4,4, 5, 5, 5, 5, 6, ,7, 11, 12, 13, 14 14, 14, 15, 15, 1… | An even number of values — the median is halfway between the middle two. |
| lessons/2-3/reveal-slides/09.png | Learning Targets I can use the median to describe a data set. I can use repeated reasonin… | Learning targets — can you do these now? |
| lessons/2-7/reveal-assets/notice-wonder.png | RESERVE NOTE THE UNITED STATES THE UNITED STATES FB30463853 A FB 30463853 A OF AMERICA OF… | A school paid for math workbooks with the money shown. There are three identical stacks, … |
| lessons/2-8/reveal-assets/word-problem.png | Student Portal Math Tests 88 82 Student Overview 92 95 Recent Test Scores Math Dashboard … | A student portal screen showing recent test scores: math scores 88, 82, 92, and 95, and s… |
| lessons/2-9/reveal-assets/launch-problem.png | SUN TUE MON WED FRI SAT THU 68 74 83 75 82 81 90 | A seven-day forecast strip. Sunday 68, Monday 74, Tuesday 83, Wednesday 75, Thursday 82, … |
| lessons/3-2/reveal-assets/word-problem.png | D A в Weekly Budget 1 January 16-22 Date Item 2 Cost $9.25 3 Gasoline 1/16 $25 Parking 4 … | A spreadsheet titled Weekly Budget, January 16 to 22, listing gasoline $9.25, parking $25… |
| lessons/3-4/reveal-assets/word-problem.png | Grilled Mexican Street Corn 6 ears of corn 6 tbsp butter 1/2 cup Cotija cheese 1/4 cup ci… | A recipe card for Grilled Mexican Street Corn listing the ingredients for 6 ears of corn. |
| lessons/4-2/reveal-assets/word-problem.png | Sleep Time Sleep Time Animal Animal (of a 24-hour day) (of a 24-hour day) 8 Cheetah 0.5 G… | A table of average sleep time as part of a 24-hour day for eight animals, written as a mi… |
| lessons/4-5/reveal-assets/notice-wonder.png | 30% Cheese Sticks 45% Fruit 25% Veggie Sticks | Three hundred middle school students voted for one of three snacks to add to the cafeteri… |
| lessons/5-7/reveal-assets/word-problem.png | PREMIUM PAINT COVERS 150 ft2 | Apply: Painting a Bedroom |
| lessons/6-9/reveal-assets/word-problem.png | ALMONDS CASHEWS WALNUTS PEANUTS 1/2 5 2 4 3 4 1 lb lb lb lb | Apply: Evidence Bags |
| lessons/7-1/reveal-assets/word-problem.png | 10 yds 10 10 20 30 40 50 40 30 20 FAIRVIEW TIGERS 40 50 40 30 20 10 20 30 10 1st Down Lin… | A football field marked with the line of scrimmage, the first down line, and the 10-yard … |
| lessons/7-4/reveal-assets/notice-wonder.png | Lake Superior Lake Huron Lake Erie Lake Ontario Gulf of St. Atlantic Lawrence Ocean Sea L… | A dive team marks the depth of each treasure on a map, measured in feet relative to sea l… |
| lessons/7-4/reveal-assets/word-problem.png | Score Card Par = 35 Score Name Evelyn 2 under 33 Brielle 36 1 over Terrance 35 even Regin… | A golf score card with par equal to 35, showing six players' scores and how far each is o… |
| lessons/8-1/reveal-assets/word-problem.png | Basic Breakfast Healthy Start Makes 8 muffins. Makes 12 muffins. 1 package muffin mix 1 p… | Two boxes of muffin mix with their ingredients: Healthy Start makes 8 muffins and Basic B… |
| lessons/9-4/reveal-assets/notice-wonder.png | TOTAL PRICE COMPUTING SCALE 7 8 9 CLR $ 11.84 Capacity: 15 lb 5 6 4 Division: 0.005 lb AD… | An assembly line at an automobile manufacturing plant runs in 8-hour shifts and produces … |

Alt empty or missing on an image with readable text (0):

_None._

## Other needs-alt images (28 total, text cases above included)

The CSV lists label keywords for each. Open it and filter `proposed_action = needs-alt`.

## Photographic-looking images with a person (review for real people)

Labels read Person plus Photography or Portrait. Most of these should be AI-painted or cartoon art; a person should confirm none is a photo of a real person (125).

| Image | Keywords |
| --- | --- |
| blood-on-the-river/art/botr/ch01-scene-03.jpg | Art, Painting, Person, Adult, Male, Man, Face, Head |
| blood-on-the-river/art/botr/ch01-scene-05.jpg | Boat, Transportation, Vehicle, Portrait |
| blood-on-the-river/art/botr/ch01-scene-05.webp | Clothing, Footwear, Shoe, Hat, Coat, Portrait, Pirate |
| blood-on-the-river/art/botr/ch01-scene-06.jpg | Boy, Child, City, Road, Street, Urban, Portrait |
| blood-on-the-river/art/botr/ch01-scene-06.webp | Portrait, City, Road, Street, Urban |
| blood-on-the-river/art/botr/ch01-scene-08.webp | Road, Street, Urban, Portrait, Clothing, Coat, Boy, Child |
| blood-on-the-river/art/botr/ch02-scene-03.webp | Vegetation, Jungle, Nature, Outdoors, Coat, Land, Tree, Woodland |
| blood-on-the-river/art/botr/ch02-scene-06.jpg | Fashion, Clothing, Coat, People, Portrait |
| blood-on-the-river/art/botr/ch02-scene-06.webp | Fashion, Clothing, Coat, People, Cloak, Portrait, Lamp, Path |
| blood-on-the-river/art/botr/ch02-scene-07.webp | Chicken, Poultry, Water, Waterfront, Clothing, Hat, Dog, Portrait |
| blood-on-the-river/art/botr/ch03-scene-01.jpg | Boat, Transportation, Vehicle, Portrait, Pirate |
| blood-on-the-river/art/botr/ch03-scene-01.webp | Boat, Transportation, Vehicle, Clothing, Footwear, Shoe, Portrait, Sailboat |
| blood-on-the-river/art/botr/ch04-scene-01.jpg | Boy, Teen, Clothing, Coat, Boat, Portrait, Shoe, Wood |
| blood-on-the-river/art/botr/ch04-scene-01.webp | Clothing, Coat, Boy, Teen, Wood, Portrait, Footwear, Shoe |
| blood-on-the-river/art/botr/ch04-scene-03.jpg | Clothing, Coat, Boat, Transportation, Vehicle, Portrait |
| blood-on-the-river/art/botr/ch04-scene-03.webp | Clothing, Coat, Portrait, Wood, Jacket |
| blood-on-the-river/art/botr/ch05-scene-03.jpg | Art, Painting, Face, Head, Person, Photography, Portrait, Adult |
| blood-on-the-river/art/botr/ch05-scene-03.webp | Face, Head, Person, Photography, Portrait, Art, Painting, Adult |
| blood-on-the-river/art/botr/ch05-scene-05.webp | Boy, Teen, Child, Clothing, Hat, Portrait, Anime, Shoe |
| blood-on-the-river/art/botr/ch05-scene-07.jpg | Boat, Transportation, Vehicle, Portrait, Outdoors, Nature |
| blood-on-the-river/art/botr/ch05-scene-07.webp | Boat, Transportation, Vehicle, Portrait, Outdoors, Nature |
| blood-on-the-river/art/botr/ch06-scene-04.jpg | Boat, Vehicle, Wood, Portrait, Pirate, Water |
| blood-on-the-river/art/botr/ch06-scene-04.webp | Portrait, Wood, Footwear, Shoe, Pirate, Sailboat, Water, Coat |
| blood-on-the-river/art/botr/ch06-scene-06.jpg | Boy, Child, People, Boat, Vehicle, Portrait, Outdoors |
| blood-on-the-river/art/botr/ch06-scene-06.webp | Portrait, People, Boat, Boy, Child, Outdoors, Nature |
| blood-on-the-river/art/botr/ch06-scene-07.jpg | Vegetation, Jungle, Outdoors, Land, Woodland, Axe, Portrait |
| blood-on-the-river/art/botr/ch06-scene-07.webp | Vegetation, Jungle, Outdoors, Land, Tree, Woodland, Axe, Portrait |
| blood-on-the-river/art/botr/ch07-scene-02.jpg | Plant, Vegetation, People, Portrait, Coat, Shoe, Fashion |
| blood-on-the-river/art/botr/ch07-scene-02.webp | Plant, Vegetation, Portrait, People, Coat, Shoe, Jungle |
| blood-on-the-river/art/botr/ch07-scene-05.jpg | Portrait, Clothing, Coat |
| blood-on-the-river/art/botr/ch07-scene-05.webp | Portrait, Accessories, Wallet |
| blood-on-the-river/art/botr/ch08-scene-02.jpg | Boy, Child, Portrait, Wood |
| blood-on-the-river/art/botr/ch08-scene-02.webp | Wood, Portrait, Boy, Child |
| blood-on-the-river/art/botr/ch08-scene-03.jpg | Boy, Teen, Portrait, Clothing, Footwear, Shoe |
| blood-on-the-river/art/botr/ch08-scene-03.webp | Boy, Teen, Portrait |
| blood-on-the-river/art/botr/ch08-scene-07.webp | Clothing, Footwear, Shoe, Boat, Vehicle, Portrait, Hat |
| blood-on-the-river/art/botr/ch08-scene-08.jpg | Gun, Weapon, Water, Aircraft, Airplane, Transportation, Vehicle, Boat |
| blood-on-the-river/art/botr/ch08-scene-08.webp | Gun, Weapon, Boat, Vehicle, Water, Animal, Bird, Handbag |
| blood-on-the-river/art/botr/ch09-scene-03.webp | Wood, Shovel, Tool, Handbag, Boat, Sword, Portrait, Water |
| blood-on-the-river/art/botr/ch09-scene-09.jpg | Sitting, Portrait, Wood |
| blood-on-the-river/art/botr/ch09-scene-09.webp | Sitting, Portrait, Wood |
| blood-on-the-river/art/botr/ch10-scene-03.jpg | Clothing, Coat, Portrait, Outdoors, Nature, Countryside, Rural, Plant |
| blood-on-the-river/art/botr/ch10-scene-03.webp | Portrait, Clothing, Coat, Nature, Outdoors, Shoe, Countryside, Hat |
| blood-on-the-river/art/botr/ch10-scene-04.jpg | Clothing, Coat, Portrait, Plant, Vegetation |
| blood-on-the-river/art/botr/ch10-scene-04.webp | Clothing, Coat, Portrait, Accessories, Wallet, Plant, Vegetation, Shoe |
| blood-on-the-river/art/botr/ch10-scene-07.jpg | Boat, Transportation, Vehicle, Portrait |
| blood-on-the-river/art/botr/ch10-scene-07.webp | Portrait, Boat, Transportation, Vehicle |
| blood-on-the-river/art/botr/ch11-scene-05.webp | Clothing, Footwear, Shoe, Hat, Vegetation, Portrait |
| blood-on-the-river/art/botr/ch12-scene-02.jpg | Wood, Boy, Teen, Portrait, Hardwood, Sitting |
| blood-on-the-river/art/botr/ch12-scene-02.webp | Wood, Portrait, Hardwood, Sitting, Book, Publication, Furniture, Table |
| blood-on-the-river/art/botr/ch12-scene-03.jpg | Sword, Weapon, Portrait |
| blood-on-the-river/art/botr/ch12-scene-03.webp | Sword, Weapon, Portrait, Clothing, Coat |
| blood-on-the-river/art/botr/ch13-scene-05.jpg | Portrait, Clothing, Coat |
| blood-on-the-river/art/botr/ch13-scene-05.webp | Art, Painting, Person, Adult, Male, Man, Face, Head |
| blood-on-the-river/art/botr/ch14-scene-08.jpg | Adult, Male, Man, Person, Art, Painting, Water, Photography |
| blood-on-the-river/art/botr/ch14-scene-08.webp | Water, Bag, Handbag, Axe, Weapon, Outdoors, Clothing, Hat |
| blood-on-the-river/art/botr/ch14-scene-09.jpg | Fishing, Leisure Activities, Outdoors, Water, Boy, Child, Angler |
| blood-on-the-river/art/botr/ch14-scene-09.webp | Boy, Teen, Outdoors, Fishing, Water, Clothing, Footwear, Shoe |
| blood-on-the-river/art/botr/ch15-scene-03.jpg | Portrait, Boat, Transportation, Vehicle, Clothing, Coat |
| blood-on-the-river/art/botr/ch15-scene-03.webp | Portrait, Boat, Transportation, Vehicle, Clothing, Coat, Accessories, Wallet |
| blood-on-the-river/art/botr/ch18-scene-01.webp | Clothing, Coat, Gun, Weapon, Plant, Vegetation, Portrait, Jacket |
| blood-on-the-river/art/botr/ch19-scene-01.webp | Bag, Handbag, Portrait, Smoke Pipe, Sword, Weapon, Hat |
| blood-on-the-river/art/botr/ch19-scene-05.webp | Art, Painting, Adult, Male, Man, Person, Face, Head |
| blood-on-the-river/art/botr/ch20-scene-07.webp | Wood, Jewelry, Necklace, Portrait, Dog, Hat, Shoe |
| blood-on-the-river/art/botr/ch23-scene-02.webp | Boat, Vehicle, Child, Girl, Portrait, Hat |
| blood-on-the-river/art/botr/ch23-scene-03.webp | Building, Factory, Mammal, Sheep, Dagger, Portrait, Hat, Shoe |
| blood-on-the-river/art/botr/ch23-scene-08.webp | Clothing, Coat, Portrait, Device, Shovel, Tool, Hat |
| blood-on-the-river/art/botr/ch23-scene-09.webp | Portrait, Animal, Bird, People, Outdoors, Shelter, Hat, Coat |
| blood-on-the-river/art/botr/ch24-scene-01.webp | Portrait, Clothing, Hat, Outdoors |
| blood-on-the-river/art/botr/ch25-scene-03.webp | Clothing, Coat, Jacket, Portrait |
| blood-on-the-river/art/botr/ch25-scene-05.jpg | Clothing, Coat, Boy, Teen, Portrait, Jacket, Wood |
| blood-on-the-river/art/botr/ch25-scene-05.webp | Clothing, Coat, Jacket, Portrait, Boy, Teen, Wood, Shoe |
| blood-on-the-river/art/botr/ch25-scene-06.jpg | Clothing, Coat, Wood, Jacket, Hardwood, Boy, Teen, Portrait |
| blood-on-the-river/art/botr/ch25-scene-06.webp | Coat, Wood, Jacket, Portrait, Hardwood, Boy, Teen, Shelter |
| blood-on-the-river/art/botr/ch25-scene-09.jpg | Jungle, Nature, Outdoors, Vegetation, Coat, Land, Rainforest, Woodland |
| blood-on-the-river/art/botr/ch25-scene-09.webp | Jungle, Nature, Outdoors, Vegetation, Coat, Land, Rainforest, Woodland |
| blood-on-the-river/art/botr/ch26-scene-01.webp | Canoeing, Rowboat, Vehicle, Water, Bread, Portrait, Necklace, Sitting |
| blood-on-the-river/art/botr/ch26-scene-02.jpg | People, Portrait, Clothing, Coat, Shoe |
| blood-on-the-river/art/botr/ch26-scene-02.webp | People, Portrait, Handbag, Baby, Shelter, Hat |
| blood-on-the-river/art/botr/ch26-scene-05.jpg | Portrait, Machine, Wheel |
| blood-on-the-river/art/botr/ch26-scene-05.webp | Portrait, Cutlery, Spoon, Machine, Wheel |
| blood-on-the-river/art/botr/ch26-scene-07.jpg | Portrait, People, Wood, Machine, Wheel |
| blood-on-the-river/art/botr/ch26-scene-07.webp | Portrait, Wood, People, Baby, Clothing, Hat |
| blood-on-the-river/art/botr/ch27-scene-05.jpg | Portrait, Clothing, Coat, Footwear, Shoe, Military, Military Uniform, Soldier |
| blood-on-the-river/art/botr/ch27-scene-05.webp | Portrait, Military, Military Uniform, Clothing, Coat, Glove, Soldier |
| blood-on-the-river/art/botr/ch27-scene-08.jpg | Plant, Vegetation, Jungle, Nature, Outdoors, Land, Tree, Woodland |
| blood-on-the-river/art/botr/ch27-scene-08.webp | Vegetation, Jungle, Nature, Outdoors, Land, Tree, Woodland, Sitting |
| fluency-adventures/art/host-bram.jpg | Portrait, Happy, Smile |
| fluency-adventures/art/host-gear.jpg | Portrait, Coat, Smile, Jacket, Accessories, Goggles |
| fluency-adventures/art/host-isla.jpg | Portrait, Happy, Smile, Clothing, Coat, Accessories, Earring, Jewelry |
| fluency-adventures/art/host-lumen.jpg | Portrait, Accessories, Bag, Handbag, Fashion, Happy, Smile |
| fluency-adventures/art/host-nere.jpg | Body Part, Neck, Portrait |
| fluency-adventures/art/host-nyx.jpg | Clothing, Coat, Jacket, Portrait, Formal Wear |
| fluency-adventures/art/host-quinn.jpg | Portrait, Happy, Smile, Clothing, Pants, Accessories |
| fluency-adventures/art/host-rho.jpg | Portrait, Clothing, Turban |
| fluency-adventures/art/host-vela.jpg | Portrait, Formal Wear, Earring, Jewelry, Dress |
| fluency-adventures/art/mira-determined.jpg | Portrait, Accessories, Goggles, Clothing, Scarf |
| fluency-adventures/art/mira-joy.jpg | Portrait, Happy, Smile, Accessories, Goggles, Clothing, Scarf |
| fluency-adventures/art/mira-worry.jpg | Portrait, Accessories, Goggles, Clothing, Scarf |
| fluency-adventures/art/theo-joy.jpg | Portrait, Black Hair, Hair, Happy, Smile |
| fluency-adventures/art/theo-thinking.jpg | Portrait, Black Hair, Hair |
| fluency-adventures/art/theo-worry.jpg | Portrait, Black Hair, Hair, Body Part, Finger, Hand |
| graphic-novels/_art/characters/u1-cadet.png | Portrait, Book, Comics, Publication |
| graphic-novels/_art/characters/u10-architect.png | Person, Face, Head, Photography, Portrait |
| graphic-novels/_art/characters/u3-traveler.png | Portrait, Photographer, Book, Comics, Publication |
| graphic-novels/_art/characters/u4-mogul.png | Bag, Shopping, Accessories, Handbag, Portrait |
| graphic-novels/_art/characters/u6-producer.png | Portrait, Book, Comics, Publication, Electronics, Accessories, Earring, Jewelry |
| graphic-novels/_art/characters/u7-detective.png | Portrait, Magnifying, Clothing, Coat |
| graphic-novels/_art/characters/u8-analyst.png | Computer, Electronics, Clothing, Shirt, Tablet Computer, Coat, Accessories, Glasses |
| language-adventures/art/characters/amina.jpg | Portrait, Happy, Smile, Clothing, Scarf |
| language-adventures/art/characters/anika.jpg | Portrait, Happy, Smile, Hair |
| language-adventures/art/characters/hana.jpg | Portrait, Clothing, Coat, Jacket, Neck, Formal Wear |
| language-adventures/art/characters/imani.jpg | Portrait, Coat, Jacket, Earring, Smile, Neck, Black Hair |
| language-adventures/art/characters/lila.jpg | Portrait, Clothing, Coat, Jacket, Accessories, Jewelry, Locket, Pendant |
| language-adventures/art/characters/nia.jpg | Portrait, Happy, Smile, Body Part, Neck, Clothing, Coat, Jacket |
| language-adventures/art/characters/omar.jpg | Portrait, Clothing, Coat, Reading |
| language-adventures/art/characters/priya.jpg | Portrait, Clothing, Coat, Happy, Smile, Jacket, Accessories, Earring |
| language-adventures/art/characters/samira.jpg | Portrait, Clothing, Coat, Jacket |
| language-adventures/art/characters/soren.jpg | Portrait, Braid, Hair |
| language-adventures/art/worlds/language-nexus.jpg | Lighting, Architecture, Building, Clothing, Coat, Altar, Church, Prayer |
| lumen-harbor/art/characters/inez.jpg | Face, Head, Person, Photography, Portrait, Art, Painting, Lamp |
| lumen-harbor/art/characters/jules.jpg | Portrait, Body Part, Neck |
| lumen-harbor/art/characters/mara.jpg | Portrait, Reading, Clothing, Coat |
| lumen-harbor/art/characters/sera.jpg | Portrait, Clothing, Coat |
| lumen-harbor/art/characters/theo.jpg | Portrait, Reading, Clothing, Coat, Scarf, Book, Publication, Sky |

## Skipped for possible real people, never sent (45)

Stock or camera-style files (camera EXIF, photo-style names, video poster frames, publisher `reveal-assets` JPEGs). Listed so someone can check them by eye.

| Image | Reason |
| --- | --- |
| assets/content_with_poster.jpg | possible-photo |
| assets/design/family/art/brand/favicon-32.png | too-small |
| assets/lang_with_poster.jpg | possible-photo |
| assets/language-intro/educator-poster.jpg | possible-photo |
| assets/language-intro/family-poster.jpg | possible-photo |
| assets/language-intro/poster.jpg | possible-photo |
| assets/studio-videos/clip-dot-plot/poster.jpg | possible-photo |
| assets/studio-videos/clip-exponents/poster.jpg | possible-photo |
| assets/studio-videos/clip-four-skills/poster.jpg | possible-photo |
| assets/studio-videos/clip-fraction-multiplication/poster.jpg | possible-photo |
| assets/studio-videos/clip-key-vocabulary/poster.jpg | possible-photo |
| assets/studio-videos/clip-linear-graph/poster.jpg | possible-photo |
| assets/studio-videos/clip-order-of-operations/poster.jpg | possible-photo |
| assets/studio-videos/clip-speaking-frames/poster.jpg | possible-photo |
| assets/studio-videos/clip-volume/poster.jpg | possible-photo |
| assets/studio-videos/clip-writing-sentences/poster.jpg | possible-photo |
| assets/studio-videos/exponents-45s/poster.jpg | possible-photo |
| assets/studio-videos/language-learning-through-exploration/poster.jpg | possible-photo |
| assets/studio-videos/mathematics-comes-to-life/poster.jpg | possible-photo |
| assets/studio-videos/the-language-page-overview/poster.jpg | possible-photo |
| lessons/1-1/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/1-2/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/1-3/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/1-4/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/1-5/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/1-6/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/10-1/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/10-2/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/10-4/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/10-6/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/2-1/reveal-assets/word-problem.jpg | possible-photo |
| lessons/2-2/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/2-3/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/2-8/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/2-9/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/3-10/reveal-assets/word-problem.jpg | possible-photo |
| lessons/3-7/reveal-assets/word-problem.jpg | possible-photo |
| lessons/5-1/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/5-7/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/5-8/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/5-8/reveal-assets/word-problem.jpg | possible-photo |
| lessons/7-2/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/8-2/reveal-assets/word-problem.jpg | possible-photo |
| lessons/9-1/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/9-2/reveal-assets/notice-wonder.jpg | possible-photo |
| lessons/9-3/reveal-assets/notice-wonder.jpg | possible-photo |

## Method and limits

- Inventory: `tools/image-audit/inventory.mjs`. Unique by sha256; every referencing page and alt recorded in repo order. Cache outside the repo in `~/neft-backups/aws-credits/vision/`.
- Calls: `tools/image-audit/run-rekognition.mjs` (DetectText, DetectModerationLabels at MinConfidence 50, DetectLabels at 75), each priced through `tools/aws-credits/spend-guard.mjs` (workload W9). WebP, GIF, AVIF and files over 5 MB were sent as JPEG copies (quality 90, longest side up to 3,000 px) made in the cache; PNG and JPEG files under 5 MB were sent as they are.
- Rules: `tools/image-audit/classify.mjs`. Visible text is LINE detections at 90% confidence or more, photo-credit lines removed. An alt "carries" the text when 60% of the visible words (three letters or more) appear in it.
- Not covered: images created by script (alt set in JS), inline data: images, CSS backgrounds, PDFs, video frames, and Rekognition's own blind spots (stylised or handwritten text, very small text, non-Latin scripts).
- Prices: Rekognition Group 2 image APIs at $0.0010 per image, read from the AWS Price List API for us-east-2 (published 2026-09-11) and the pricing page on 2026-12-02.

## Spend

- Calls billed (ledger, workload W9): detect-text 909, detect-moderation-labels 909, detect-labels 909.
- Ledger actual: $2.727 (cap $20).
- Credits remaining: $199.64 at start; Cost data lags up to a day.

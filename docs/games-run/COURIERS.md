# Coordinate Couriers: rebuild (lessons 7-5 to 7-9)

One table, seen from above: Meridia, whose two canals are the axes. Wren waits on the
wharf; a small dock holds the job's ticket and its few controls. Everything else is done on
the map (tap, drag, or arrows with Space or Enter).

## Levels (ids are permanent; new ones go at the end)

| id | lesson | the student does |
|---|---|---|
| four-quadrants | 7-8 (7-5 from its link: every address has halves) | flies to an ordered pair and drops; writes the address of a lit lantern |
| cable-cars | 7-6 | winds a drum to a distance (across and along one side), sets tower B for a given length, hooks a spool between the two towers it fits |
| mirror-district | 7-9 | stands where a mirror will send them to the door, flags a landing (one and two mirrors), picks a pad and mirrors |
| park-plots (`extra`) | 7-7 | finishes a rectangle, stakes a listed L-shape, places the last corner for a given perimeter, cuts an L-shaped park into sod rectangles and orders the area |

## Rules that keep it honest

- Distance, fence and sod boards draw no grid and number the axes every 5: nothing to count.
- The ticket never holds the answer. Placing shows no coordinate readout, except on the two
  boards without a grid, where the readout is the student's own corner or tower.
- A wrong try plays out as the mathematics says (parcel where you stood, car short or with
  spare cable, leaning or unfinished fence, bare soil), then new numbers of the same kind.
  First miss: the method. Second in a row: one concrete step on the new numbers.
- Numbers already answered are dealt again after a reload, restart or rewind.
- Axis numbers and signs are drawn last, and signs move so they do not cover each other.
- No clock.

## Kept

Game id, the three old level ids, evidence mechanic ids, misconception tags. A checkpoint
saved before the rebuild opens at the same parcel count. Park Plots is `extra`, so a finished
student stays finished. It opens for anyone who had finished Mirror District.

## Outside this folder

The registry, lesson hub rows and learning lab still list 7-5, 7-6, 7-8 and 7-9 only; add 7-7
(6.GR.3) there. Because Park Plots is `extra`, a student who only plays 7-7 sends no Canvas score.

## One rule for every answer

The judge accepts exactly the answers that satisfy what the screen says, no more and no less.
Where the numbers alone allow two, the screen states the constraint: the cable crosses a named axis,
corner C lies across the x-axis from A and B, park sides follow the streets, a spool runs straight
across or up. The unit test brute-forces every on-map answer against predicates written from those words.

Screen readers are not told the lantern's address. On "read" jobs the arrow keys walk a marker from
(0, 0), each half-unit step and the arrival are spoken, and the student counts the signed address and
sets it with the tag buttons (Tab, then Space or Enter).

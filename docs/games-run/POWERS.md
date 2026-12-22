# Power Plant rebuild (lessons 6-3, 6-4)

## Weak in the live build
- Flat rectangles, a repeated city skyline, a small hero, nothing that reads as a power station.
- Every control is a side form (steppers, chips). The stepper walks the exponent; the console draws the factor chain before the run.
- The answer is printed: the coil ring shows the output, a plate under the lift counts it, miss lines state it ("16 units is past 8"), so the "work out your miss" step can be copied.
- Both teaching benches compute any power or expression for free.
- The same numbers come back after every miss.

## Kept
Four levels and their ids, geometry, platforming, Time Machine, Ori the apprentice (teach, predict, transfer), the written work after a miss, the coil budget, grouping clamps, the A + B × C core.

## Rebuild
- **Picture:** navy boiler hall with cooling towers, tanks and pipe runs; riveted steel decks; copper reactors with brass coils; hydraulic lift; segmented girder; blast doors; lamps come on as machines dock. Wren drawn larger.
- **Controls on the machine:** at a console the camera frames it and its face opens over it: the expression engraved large, slots in the base and exponent places, one brass lever. The student types the numbers. No steppers, no lists, no factor preview. Sequencer: tap the number plates on the pipe to seat the clamp jaws. After a miss, one box under each coil or step.
- **Nothing given away:** no output number on the reactor, lift, bridge or miss line. A miss shows what the structure does (stops short, trips).
- **Benches:** the student writes both values; the bench only checks them. No free calculator.
- **Fresh numbers:** a miss deals that machine a new target (core: a new load). The count is saved per level (`save.objects.deals`), and re-applied after reload, restart and rewind. Deal 0 is the authored number, so old saves are unchanged.

## Compatibility
Same level ids, geometry, action types and world shape. New fields (`machine.deal`) are optional, so old checkpoints load. Evidence, reports and lesson links unchanged.

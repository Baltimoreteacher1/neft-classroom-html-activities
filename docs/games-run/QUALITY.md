# Studio quality bar (Joel, 2026-12-21: "pro gaming company level as close as possible")

Target: a screenshot, a ten-second clip and five minutes of play that could pass for a polished indie studio's game. Not more features: better ones.

## What is wrong today (all ten games at 1366x768, side by side)
1. Flat rectangles with a thin edge line stand in for objects: no material, light direction, texture or depth.
2. The hero is about 45 px tall in a 768 px frame, with two-line legs. Nobody can love or read a character that small.
3. Half the frame is empty. The same stepped skyline appears in several games, so different worlds look alike.
4. Everything has the same contrast. The machine that matters is no brighter than the wall.
5. Boxes explain the scene. Plates, captions, objective and HUD collide (NetFold title under the buttons; Balance's checkpoint over its readout).
6. Motion is linear and even: no anticipation, weight, follow-through or settle. Success is a small burst.
7. Sound is single synthesised beeps over a drone.

## The bar
**Picture.** Three planes at least: dark framing foreground, lit play plane, hazy distance. One key light per scene, honoured by every object (lit top edge,
shaded side, contact shadow, rim light). Visible materials: brushed metal, worn wood, enamel, cloth, glass, stone. Hero and interactive objects are the brightest, most saturated things.
Every world has its own silhouette, light and colour script inside navy, teal, sage, gold, terracotta, cream. No violet. Nothing is a bare rectangle.
**Characters.** Wren at least 90 px at 1366x768 and Ori to match: real proportions, jointed limbs with two-bone IK, planted feet, blinking eyes, faces that react to outcomes, look at what matters,
and idle business. Side characters have bodies and habits, never pictograms.
**Feel.** Anticipation, action, settle on every machine. Hit-stop, camera push, dust, debris, light change and sound land on the same frame. The input answers within one frame.
Heavy things look heavy. A mathematical failure is a full-size physical event worth watching.
**Interface.** Objects say what they are; fewer plates. One type scale, one panel style that belongs to the world, one thing asking for attention at a time. Nothing overlaps at any supported size.
Title screens are the living scene with the hero in it, then a cut straight into play.
**Sound.** A short original theme per world with layers that build as the world is repaired; machines with body, ring and tail; success resolves the harmony, failure leaves it unresolved. Never harsh, off with one tap, never needed to play.
**Pace.** Playing within ten seconds. No screen that only waits.

## Limits that do not bend
The student supplies the mathematics; the picture is always mathematically true; no answer given away; no timers. English and Spanish; keyboard and touch; reduced motion holds calm, complete poses;
high contrast and low graphics still work. Canvas 2D, no new libraries, no image or audio files. Bake detail into cached layers once (at device scale) and draw cheap: 30 fps at 4x CPU throttle.
Bake lazily, under 60 MB of canvas per game. Low graphics turns the extras off.

## Review test (a fresh agent, never the builder)
Cover the title: which of the ten is this, from one frame? Squint: where do you look first, and is that the mathematics? Mute it: can you tell success from failure? Pause on any frame: would you put it on a store page?
Any "no" goes back.

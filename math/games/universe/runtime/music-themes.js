// Fourteen original themes for the Math Universe, written as plain data.
//
// Notation, one bar between each "|":
//   chords   names, one per bar: "Dm7", "F^7" (major seventh), "Bbsus4", "G/B"
//   melody   scaleDegree:eighths   ' = octave up, , = octave down, # and b = altered, "-" = rest
//   arp      steps up the stack of chord tones, equal lengths, "." = let the last one ring
//   bass     R root, 5 fifth, 3 third, O octave, "." = hold, "-" = rest
//   drums    k soft thump, s brush, h shaker, w wood, m small metal, "." = nothing
//
// `form` is the order of the sections in one pass (about two minutes); music-score.js
// changes the orchestration from pass to pass so a long session does not repeat itself.
// `open` is the hanging chord a miss leaves in the air; `home` the figure a success lands on.

const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];

export const THEMES = {
  // Helix Station waking up: turbine pulse, vibraphone, a breathy pipe over it.
  plant: {
    tonic: 62, scale: DORIAN, bpm: 88, beats: 4, swing: 0, trim: 0.86,
    lead: "flute", alt: "vibes", arp: "marimba", pad: "warm", bass: "round", counter: "reed",
    home: "5:1 1':1 3':2 1':4", homeChord: "D5", open: "Gsus4",
    form: "A B C A2 B C2",
    sections: {
      A: {
        chords: "Dm7 | G | Dm7 | C | F^7 | C | G | Dm7",
        melody: "5:3 4:1 3:2 4:2 | 6:3 5:1 4:4 | 5:3 4:1 3:2 1:2 | 2:6 -:2 | 3:3 4:1 5:2 1':2 | 7:3 5:1 4:2 2:2 | 4:3 3:1 2:4 | 1:6 -:2",
        arp: "0 2 1 3 2 4 3 1", bass: "R . . R . . 5 .", drums: "k . m . h . m . k . m . h . m h",
      },
      A2: {
        chords: "Dm7 | G/B | C | Dm7 | F^7 | G | Am7 | Dm7",
        melody: "1:1 3:1 5:3 4:1 3:2 | 4:3 6:1 2':4 | 7:3 5:1 2:2 5:2 | 4:2 3:2 1:4 | 5:2 7:2 1':2 5:2 | 6:3 5:1 4:4 | 5:2 7:2 2':2 7:2 | 1':6 -:2",
        arp: "0 1 2 4 3 2 1 2", bass: "R . . R . . 5 .", drums: "k . m . h . m . k . m . h . m h",
      },
      B: {
        chords: "F^7 | G | Am7 | Dm7 | F^7 | G | C | Am7",
        melody: "5:2 7:2 1':4 | 2':3 1':1 6:4 | 7:3 5:1 2:4 | 4:2 3:2 1:4 | 5:2 7:2 1':2 3':2 | 2':3 1':1 7:2 6:2 | 7:3 1':1 2':4 | 5:6 -:2",
        arp: "0 . 2 . 3 . 4 2", bass: "R . . . 5 . O .", drums: "k . m . h . m . k . m . h . m h",
      },
      C: {
        chords: "Dm7 | C/E | F^7 | G | Dm7 | C | G/B | Asus4",
        melody: "-:8 | 2':4 7:4 | -:8 | 6:4 4:4 | -:8 | 5:6 -:2 | 4:4 6:4 | 5:8",
        arp: "4 3 2 1 0 1 2 3", bass: "R . . . . . . .", drums: ". . m . . . m . . . m . . . m .",
      },
      C2: {
        chords: "F^7 | G | Dm7 | Am7 | F^7 | G | Asus4 | Am7",
        melody: "-:8 | -:4 2':4 | 1':6 -:2 | -:8 | 5:4 3:4 | 4:4 6:4 | 5:8 | -:8",
        arp: "0 2 4 2 1 3 4 3", bass: "R . . . . . 5 .", drums: "k . m . . . m . k . m . . . m .",
      },
    },
  },

  // The Meridian Line: picked guitar over a rolling brush train, fiddle tune on top.
  rail: {
    tonic: 67, scale: MAJOR, bpm: 112, beats: 4, swing: 0, trim: 0.98,
    lead: "fiddle", alt: "guitar", arp: "guitar", pad: "warm", bass: "upright", counter: "fiddle",
    home: "5:1 6:1 1':2 3':4", homeChord: "Gadd9", open: "Dsus4",
    form: "A B A2 C B C2 A",
    sections: {
      A: {
        chords: "G | G | C | G/B | Em7 | C | D | G",
        melody: "5:1 6:1 1':2 6:1 5:1 3:2 | 5:3 3:1 2:2 1:2 | 4:1 5:1 6:2 1':2 6:2 | 5:6 -:2 | 1':3 7:1 6:2 5:2 | 6:3 5:1 4:2 3:2 | 2:2 3:1 4:1 5:2 7:2 | 1':6 -:2",
        arp: "0 3 1 4 2 4 1 3", bass: "R . . . 5 . . .", drums: "k h h h s h h h k h k h s h h h",
      },
      A2: {
        chords: "G | Em7 | C | D | G/B | C | Am7 | D",
        melody: "3':2 2':1 1':1 6:2 5:2 | 6:3 5:1 3:4 | 4:2 6:2 1':2 6:2 | 2':3 7:1 5:4 | 5:1 6:1 1':2 2':2 3':2 | 1':3 6:1 4:4 | 6:2 5:1 4:1 2:2 1:2 | 2:6 -:2",
        arp: "0 3 1 4 2 4 1 3", bass: "R . . . 5 . 3 .", drums: "k h h h s h h h k h k h s h h h",
      },
      B: {
        chords: "Em7 | Bm7 | C | G/B | Am7 | C | D | D",
        melody: "6:2 1':2 3':3 2':1 | 2':3 7:1 5:4 | 6:2 1':2 2':2 1':2 | 5:4 3:2 2:2 | 4:2 6:2 1':3 7:1 | 6:4 4:4 | 5:2 7:2 2':4 | 7:4 -:4",
        arp: "0 2 3 4 3 2 1 2", bass: "R . . 5 R . 5 .", drums: "k h h h s h h h k h h h s h s h",
      },
      C: {
        chords: "F | C | G | D/F# | F | C | Am7 | Dsus4",
        melody: "-:8 | 1':3 6:1 5:4 | -:8 | 2':3 7:1 5:4 | -:8 | 6:4 1':4 | 6:2 4:2 2:4 | 5:6 -:2",
        arp: "0 . 2 3 4 . 3 2", bass: "R . . . . . . .", drums: ". h . h s h . h . h . h s h . h",
      },
      C2: {
        chords: "C | G/B | Am7 | G | C | D | Em7 | Dsus4",
        melody: "-:8 | 5:2 7:2 2':4 | 1':6 -:2 | -:8 | 3:2 4:2 6:4 | 5:4 7:4 | 6:6 -:2 | -:8",
        arp: "4 3 2 1 2 3 4 2", bass: "R . . . 5 . . .", drums: ". h . h s h . h . h . h s h . h",
      },
    },
  },

  // The Equilibrium Vault: a slow waltz whose answers mirror its questions. Harp, low strings.
  vault: {
    tonic: 64, scale: MINOR, bpm: 80, beats: 3, swing: 0, trim: 0.87,
    lead: "harp", alt: "cello", arp: "harp", pad: "strings", bass: "round", counter: "cello",
    home: "5:1 7:1 1':1 3':3", homeChord: "Em7", open: "Bsus4", altOctave: -12,
    form: "A B C A B2 C",
    sections: {
      A: {
        chords: "Em | Am | D | G | C^7 | Am | B | Em",
        melody: "5:3 4:1 3:2 | 1:3 3:1 4:2 | 7:3 6:1 4:2 | 3:3 4:1 5:2 | 1':3 7:1 5:2 | 6:3 5:1 4:2 | 2:4 4:2 | 1:4 -:2",
        arp: "0 2 3 4 3 2", bass: "R . . . . .", drums: "k . w . w .",
      },
      B: {
        chords: "G | D/F# | Em | Bm | C | G/B | Am7 | Bsus4",
        melody: "5:2 7:2 3':2 | 2':4 7:2 | 1':2 7:2 5:2 | 7:4 5:2 | 6:2 1':2 3':2 | 7:4 3:2 | 4:2 6:2 1':2 | 5:4 -:2",
        arp: "0 1 2 3 2 1", bass: "R . . . 5 .", drums: "k . w . w .",
      },
      B2: {
        chords: "C | D | Bm | Em | C | D | Bsus4 | B",
        melody: "3':3 1':1 6:2 | 7:3 2':1 4':2 | 2':4 5:2 | 1':2 7:2 5:2 | 3':2 1':2 6:2 | 4:2 7:2 2':2 | 5:4 1':2 | 2':4 -:2",
        arp: "4 2 0 2 3 2", bass: "R . . . 5 .", drums: "k . w . w .",
      },
      C: {
        chords: "Em | D | C^7 | Bm7 | Am7 | G | Am | Bsus4",
        melody: "-:6 | -:6 | 5:6 | 2:4 -:2 | -:6 | -:6 | 6:4 4:2 | 5:6",
        arp: "0 . 2 . 4 .", bass: "R . . . . .", drums: ". . w . . .",
      },
    },
  },

  // Meridia from above: pizzicato and reed over a three-three-two street beat.
  city: {
    tonic: 69, scale: MAJOR, bpm: 104, beats: 4, swing: 0, trim: 0.94, leadOctave: -12,
    lead: "reed", alt: "pizz", arp: "pizz", pad: "warm", bass: "upright", counter: "flute",
    home: "3:1 5:1 1':1 5':5", homeChord: "Aadd9", open: "Esus4",
    form: "A B A2 C B C2",
    sections: {
      A: {
        chords: "Aadd9 | D^7 | Bm7 | E | A | F#m7 | D | E",
        melody: "3:3 5:3 3:2 | 6:3 5:3 4:2 | 4:3 6:3 4:2 | 2:6 -:2 | 3:3 5:3 1':2 | 1':3 6:3 5:2 | 6:3 4:3 2:2 | 2:3 5:3 -:2",
        arp: "0 2 3 1 2 4 3 2", bass: "R . . 5 . . O .", drums: "k . h s . h k . h . s . h . w h",
      },
      A2: {
        chords: "A/C# | D | E | F#m7 | Bm7 | A/C# | D | E",
        melody: "5:3 1':3 3':2 | 2':3 1':3 6:2 | 7:3 5:3 2:2 | 1':3 6:3 -:2 | 4:3 6:3 2':2 | 1':3 5:3 3:2 | 4:3 6:3 1':2 | 7:6 -:2",
        arp: "0 2 4 1 3 4 2 3", bass: "R . . 5 . . O .", drums: "k . h s . h k . h . s . h . w h",
      },
      B: {
        chords: "F#m7 | D | A/C# | E | F#m7 | D | Bm7 | Esus4",
        melody: "1':2 3':3 1':1 6:2 | 1':3 6:3 4:2 | 5:3 3:3 5:2 | 7:3 5:3 -:2 | 1':2 3':3 2':1 1':2 | 6:3 2':3 1':2 | 2':3 1':1 6:2 4:2 | 5:6 -:2",
        arp: "0 3 2 4 1 3 2 4", bass: "R . . R . . 5 .", drums: "k . h s . h k . h . s . h h s h",
      },
      C: {
        chords: "D^7 | C#m7 | Bm7 | A | G | D | Bm7 | Esus4",
        melody: "-:8 | 3:3 5:5 | -:8 | 5:3 3:5 | -:8 | 6:3 4:5 | 4:4 2:4 | 5:6 -:2",
        arp: "4 . . 3 . . 2 .", bass: "R . . . . . 5 .", drums: ". . h . . h . . h . . . h . w .",
      },
      C2: {
        chords: "F#m7 | E | D | A/C# | Bm7 | A/C# | D | E",
        melody: "-:8 | 2':3 7:5 | -:8 | 1':3 5:5 | 6:3 4:5 | 5:3 3:5 | 4:4 6:4 | 5:6 -:2",
        arp: "0 . . 2 . . 3 1", bass: "R . . . . . 5 .", drums: ". . h . . h . . h . . . h . w .",
      },
    },
  },

  // The production line: interlocking marimbas that add a note at a time, reed bass, wood and metal.
  factory: {
    tonic: 70, scale: MAJOR, bpm: 108, beats: 4, swing: 0, trim: 0.77, leadOctave: -12,
    lead: "vibes", alt: "reed", arp: "marimba", pad: "strings", bass: "reedbass", counter: "reed",
    home: "1:1 2:1 3:1 5:1 1':4", homeChord: "Bbadd9", open: "Fsus4",
    form: "A B C A2 B C2",
    sections: {
      A: {
        chords: "Bb | Bb | Eb | Bb/D | Cm7 | Gm7 | F | F",
        melody: "1:1 2:1 3:2 1:1 3:1 5:2 | 1:1 2:1 3:2 5:4 | 4:1 5:1 6:2 4:1 6:1 1':2 | 5:6 -:2 | 2:1 3:1 4:2 2:1 4:1 6:2 | 6:2 5:2 3:2 1:2 | 2:1 3:1 5:2 7:2 5:2 | 5:6 -:2",
        arp: "0 2 0 3 1 0 4 2", bass: "R . R - 5 . R -", drums: "k . w . m . w w k . w . m . w .",
      },
      A2: {
        chords: "Bb | Cm7 | Bb/D | Eb | F | Gm7 | Eb | F",
        melody: "1:1 3:1 5:2 3:1 5:1 1':2 | 4:1 6:1 1':2 6:4 | 3:1 5:1 1':2 5:1 1':1 3':2 | 1':6 -:2 | 2':1 1':1 7:2 5:2 2:2 | 3:1 5:1 6:2 1':4 | 6:2 4:2 1':2 6:2 | 7:6 -:2",
        arp: "0 2 1 3 0 2 4 3", bass: "R . R - 5 . R -", drums: "k . w . m . w w k . w . m . w .",
      },
      B: {
        chords: "Gm7 | Eb^7 | Bb | F/A | Gm7 | Cm7 | Eb | F",
        melody: "3':2 1':1 6:1 5:2 3:2 | 6:2 1':2 3':4 | 1':3 5:1 3:4 | 2:2 5:2 7:4 | 3':2 1':1 6:1 5:2 1':2 | 2':3 1':1 6:4 | 6:2 4:2 1':3 6:1 | 7:2 5:2 2':2 -:2",
        arp: "0 3 1 4 0 3 2 4", bass: "R . . R . . 5 .", drums: "k . w m . . w . k . w m . w w .",
      },
      C: {
        chords: "Ab | Eb | Bb | F | Ab | Eb | Cm7 | Fsus4",
        melody: "-:8 | 1':1 6:1 4:6 | -:8 | 2':1 7:1 5:6 | -:8 | 4:1 6:1 1':6 | 2:4 4:4 | 5:6 -:2",
        arp: "0 0 2 0 3 0 2 4", bass: "R . . . . . . .", drums: ". . w . . . w . . . w . m . w .",
      },
      C2: {
        chords: "Eb | F | Gm7 | F/A | Eb | Bb/D | Cm7 | F",
        melody: "-:8 | -:4 2':4 | 1':3 6:5 | -:8 | 4:1 5:1 6:6 | 5:3 3:5 | 2:4 4:4 | 5:6 -:2",
        arp: "4 0 3 0 2 0 3 0", bass: "R . . . 5 . . .", drums: ". . w . . . w . . . w . m . w .",
      },
    },
  },

  // Lantern Valley: glass and breath, wide slow chords, lights drifting past.
  shield: {
    tonic: 68, scale: MAJOR, bpm: 70, beats: 4, swing: 0, trim: 0.83,
    lead: "flute", alt: "glass", arp: "glass", pad: "air", bass: "round", counter: "cello", leadOctave: -12,
    home: "5:1 1':1 2':2 5':4", homeChord: "Abadd9", open: "Ebsus4",
    form: "A B C B2 A C",
    sections: {
      A: {
        chords: "Ab^7 | Fm7 | Db^7 | Eb | Ab/C | Db | Bbm7 | Ebsus4",
        melody: "5:4 3:4 | 1:3 3:1 5:4 | 6:4 5:2 3:2 | 2:6 -:2 | 3:2 5:2 1':4 | 1':2 6:2 4:4 | 4:2 6:2 2':4 | 1':4 5:4",
        arp: "0 . 2 . 4 . 3 .", bass: "R . . . . . 5 .", drums: "k . . . h . . . . . h . h . . .",
      },
      B: {
        chords: "Fm7 | Cm7 | Db^7 | Ab/C | Bbm7 | Db | Ab/Eb | Eb",
        melody: "3':4 1':4 | 7:4 5:4 | 6:2 1':2 3':4 | 5:6 -:2 | 4:2 6:2 2':4 | 1':4 6:4 | 5:2 1':2 3':4 | 2':6 -:2",
        arp: "0 2 4 . 3 2 1 .", bass: "R . . . 5 . . .", drums: "k . . . h . . . . . h . h . . .",
      },
      B2: {
        chords: "Db^7 | Eb | Cm7 | Fm7 | Bbm7 | Eb | Ab | Eb",
        melody: "3':2 1':2 6:4 | 2':4 7:4 | 5:2 7:2 3':4 | 1':6 -:2 | 2':2 1':2 6:4 | 7:4 2:4 | 3:2 5:2 1':4 | 7:6 -:2",
        arp: "4 . 3 . 2 . 3 .", bass: "R . . . 5 . . .", drums: "k . . . h . . . . . h . h . . .",
      },
      C: {
        chords: "Db^7 | Ab/C | Bbm7 | Fm7 | Db^7 | Cm7 | Bbm7 | Ebsus4",
        melody: "-:8 | 5:4 1':4 | -:8 | 3':4 1':4 | -:8 | 7:4 5:4 | 6:4 4:4 | 5:8",
        arp: "0 1 2 3 4 3 2 1", bass: "R . . . . . . .", drums: ". . . . h . . . . . . . h . . .",
      },
    },
  },

  // The food truck: a swung ukulele two-feel, whistled tune, shaker.
  kitchen: {
    tonic: 65, scale: MAJOR, bpm: 116, beats: 4, swing: 0.3, trim: 0.86,
    lead: "flute", alt: "uke", arp: "uke", pad: "warm", bass: "upright", counter: "reed",
    home: "3:1 5:1 6:1 1':5", homeChord: "F6", open: "C7sus4",
    form: "A B A C B A2 C2",
    sections: {
      A: {
        chords: "F6 | Dm7 | Gm7 | C7 | F6 | F7 | Bb | C7",
        melody: "3:1 5:2 6:1 5:2 3:2 | 6:2 5:1 3:1 1:4 | 2:1 4:2 6:1 5:1 4:1 2:2 | 5:3 2:1 -:4 | 3:1 5:2 6:1 1':2 6:2 | 5:4 3:4 | 4:1 6:2 1':1 6:2 4:2 | 5:2 2:2 7,:4",
        arp: "1 . 3 2 . 3 4 2", bass: "R . 5 . 3 . 5 .", drums: "k . h s k . h s",
      },
      A2: {
        chords: "Bb | F/A | Gm7 | F6 | Bb | F/A | Gm7 | C7",
        melody: "4:1 6:2 1':1 2':2 1':2 | 6:1 5:2 3:1 1:4 | 2:1 4:2 5:1 6:2 4:2 | 5:3 3:1 -:4 | 6:1 1':2 6:1 4:2 6:2 | 5:2 1':2 3':4 | 2':1 1':2 6:1 4:2 2:2 | 5:6 -:2",
        arp: "1 . 3 2 . 3 4 2", bass: "R . 5 . 3 . 5 .", drums: "k . h s k . h s",
      },
      B: {
        chords: "Bb^7 | Am7 | Gm7 | F6 | Bb | Am7 | Gm7 | C7",
        melody: "6:2 1':3 6:1 4:2 | 7:3 5:1 3:4 | 4:2 6:3 4:1 2:2 | 1:2 3:2 5:4 | 6:2 1':2 2':4 | 2':3 7:1 5:4 | 6:2 4:2 2:2 4:2 | 5:2 2:2 -:4",
        arp: "2 . 3 1 . 4 3 .", bass: "R . . 5 R . 5 .", drums: "k . h s . h k s",
      },
      C: {
        chords: "Dm7 | G7 | Gm7 | C7 | Dm7 | G7 | Bb | C7",
        melody: "-:8 | 2':1 1':2 6:5 | -:8 | 5:1 7:2 2':5 | -:8 | 6:1 5:2 2:5 | 4:2 6:2 1':2 6:2 | 5:4 -:4",
        arp: "0 - 2 3 - 4 3 -", bass: "R . 3 . 5 . 3 .", drums: ". . h . . . h s",
      },
      C2: {
        chords: "Gm7 | C7 | F6 | Dm7 | Gm7 | C7 | Bb | C7sus4",
        melody: "-:8 | -:4 2':4 | 1':3 6:1 5:4 | -:8 | 4:1 6:2 2':5 | 7:4 5:4 | 6:4 4:4 | 5:6 -:2",
        arp: "4 . 3 2 . 3 1 .", bass: "R . . . 5 . . .", drums: ". . h . . . h s",
      },
    },
  },

  // The Meridian Ledger after dark: walking bass, brushes, vibraphone, a questioning reed.
  news: {
    tonic: 60, scale: MINOR, bpm: 92, beats: 4, swing: 0.32, trim: 0.88,
    lead: "reed", alt: "vibes", arp: "vibes", pad: "strings", bass: "upright", counter: "cello",
    home: "5:1 7:1 1':2 5':4", homeChord: "Cm7", open: "G7sus4",
    form: "A B C A2 B C2",
    sections: {
      A: {
        chords: "Cm7 | Cm7 | Fm7 | Cm7 | Ab^7 | Fm7 | G7 | Cm7",
        melody: "-:1 5:1 1':2 7:1 5:3 | -:2 4:1 5:1 3:4 | -:1 4:1 6:2 5:1 4:3 | 3:2 1:2 5,:4 | -:1 3:1 5:2 1':2 7:2 | 6:3 4:1 1:4 | 2:2 4:2 5:4 | 3:1 2:1 1:4 -:2",
        arp: "- 2 . 3 - . 1 .", bass: "R . 3 . 5 . 3 .", drums: "k . s h . . s h",
      },
      A2: {
        chords: "Cm7 | Fm7 | Bb | Eb | Ab^7 | Dm7b5 | G7 | Cm7",
        melody: "-:1 1':1 3':2 2':1 1':3 | -:2 6:1 5:1 4:4 | -:1 2:1 4:2 7:1 4:3 | 5:4 3:4 | -:1 5:1 1':2 3':2 1':2 | 6:3 4:1 2:4 | #7:3 2':1 5:4 | 1':5 -:3",
        arp: "- 2 . 3 - . 4 .", bass: "R . 3 . 5 . 3 .", drums: "k . s h . . s h",
      },
      B: {
        chords: "Ab^7 | Bb | Gm7 | Cm7 | Ab^7 | Fm7 | Dm7b5 | G7",
        melody: "3':3 1':1 5:4 | 2':3 7:1 4:4 | 2':2 7:2 5:4 | 5:2 3:2 1:4 | 1':3 5:1 3':4 | 1':2 6:2 4:4 | 4:2 6:2 1':4 | 2':3 #7:1 5:4",
        arp: "0 . 2 3 . 4 . 2", bass: "R . 5 . 3 . 5 .", drums: "k . s h k . s h",
      },
      C: {
        chords: "Fm7 | Bb | Eb^7 | Ab^7 | Dm7b5 | G7 | Cm7 | Cm7",
        melody: "-:8 | -:2 4:2 2':4 | -:8 | -:2 3:2 1':4 | -:8 | -:2 5:2 4:4 | 3:6 -:2 | -:8",
        arp: "0 . 1 . 2 . 3 .", bass: "R . . . 5 . . .", drums: ". . s . . . s h",
      },
      C2: {
        chords: "Ab^7 | Gm7 | Fm7 | Eb | Dm7b5 | G7 | Ab^7 | G7sus4",
        melody: "-:8 | 2':3 7:5 | -:8 | 7:3 5:5 | 6:4 4:4 | 5:6 -:2 | 3':4 1':4 | 1':8",
        arp: "4 . 3 . 2 . 1 .", bass: "R . . . 5 . . .", drums: ". . s . . . s h",
      },
    },
  },

  // The Kinetic Workshop: music box in five, three beats and two, like a hinge closing.
  workshop: {
    tonic: 61, scale: MAJOR, bpm: 108, beats: 5, swing: 0, trim: 0.81,
    lead: "musicbox", alt: "flute", arp: "pizz", pad: "strings", bass: "upright", counter: "flute", leadOctave: 12, altOctave: 0,
    home: "1:1 3:1 5:2 3':6", homeChord: "Dbadd9", open: "Absus4",
    form: "A B C A2 B C",
    sections: {
      A: {
        chords: "Db | Gb | Db/F | Ab | Bbm7 | Gb^7 | Ebm7 | Ab",
        melody: "1:2 3:2 5:2 3:2 5:2 | 6:4 4:2 1:4 | 5:2 3:2 1:2 3:4 | 2:6 5:4 | 1':2 6:2 5:2 3:2 1:2 | 6:4 4:2 3:4 | 2:2 4:2 6:2 1':4 | 2':2 7:4 5:4",
        arp: "0 2 1 3 2 4 0 2 3 2", bass: "R . . . . . 5 . . .", drums: "k . w . w . k . m .",
      },
      A2: {
        chords: "Db | Bbm7 | Gb | Ab | Fm7 | Bbm7 | Ebm7 | Ab",
        melody: "3:2 5:2 1':2 5:2 3:2 | 3':4 1':2 6:4 | 4:2 6:2 1':2 6:4 | 5:6 2:4 | 7:2 5:2 3:2 5:2 7:2 | 1':4 6:2 5:4 | 4:2 6:2 2':2 1':4 | 7:6 5:4",
        arp: "0 2 1 3 2 4 0 2 3 2", bass: "R . . . . . 5 . . .", drums: "k . w . w . k . m .",
      },
      B: {
        chords: "Gb^7 | Ab | Fm7 | Bbm7 | Gb | Db/F | Ebm7 | Absus4",
        melody: "3':4 1':2 6:4 | 2':4 7:2 5:4 | 7:4 5:2 3:4 | 1':6 6:4 | 6:2 1':2 4':6 | 3':4 1':2 5:4 | 2':4 1':2 6:4 | 1':4 2':2 5:4",
        arp: "0 1 2 3 4 3 2 3 2 1", bass: "R . . . . . 5 . . .", drums: "k . w . w . k . m m",
      },
      C: {
        chords: "Bbm7 | Ab | Gb | Db/F | Ebm7 | Fm7 | Gb | Absus4",
        melody: "-:10 | 5:4 7:6 | -:10 | 3:4 5:6 | -:10 | 3':4 7:6 | 6:6 4:4 | 5:10",
        arp: "0 . 2 . 4 . 3 . 2 .", bass: "R . . . . . . . . .", drums: ". . w . . . . . m .",
      },
    },
  },

  // The Unraveling Engine: low strings, and in the middle the other worlds' own motifs, gathered.
  final: {
    tonic: 59, scale: MINOR, bpm: 96, beats: 4, swing: 0, trim: 0.93,
    lead: "fiddle", alt: "flute", arp: "cellopluck", pad: "strings", bass: "reedbass", counter: "cello",
    home: "5:1 7:1 3':1 5':5", homeChord: "D", open: "F#sus4",
    form: "A B C A Q C2 Q",
    sections: {
      A: {
        chords: "Bm | G | D | A | Bm | G | Em7 | F#sus4",
        melody: "1:3 2:1 3:2 5:2 | 6:3 5:1 3:4 | 5:3 7:1 3':4 | 2':4 7:4 | 1':3 7:1 5:2 3:2 | 6:2 1':2 3':4 | 4:2 6:2 1':4 | 5:6 -:2",
        arp: "0 2 3 2 4 2 3 2", bass: "R . . R . . R .", drums: "k . h k . h s . k . h k . h s h",
      },
      B: {
        chords: "Em7 | Bm/D | G^7 | D/F# | Em7 | G | A | F#",
        melody: "3':3 1':1 6:4 | 5:3 3:1 1:4 | 3:2 5:2 1':4 | 7:4 5:4 | 4:2 6:2 1':2 3':2 | 2':3 1':1 6:4 | 2':2 4':2 2':4 | 2':3 #7:1 5:4",
        arp: "0 3 1 4 2 4 1 3", bass: "R . . R . . 5 .", drums: "k . h k . h s . k . h k . h s h",
      },
      Q: {
        chords: "D | A | G | D/F# | Em7 | G | F#sus4 | F#",
        melody: "7:1 1':1 3':2 1':1 7:1 5:2 | 7:3 5:1 4:2 2:2 | 1':3 3':3 1':2 | 5:3 7:3 5:2 | 4:1 5:1 6:2 4:1 6:1 1':2 | 3':2 1':2 6:4 | 5:4 1':4 | 2':3 #7:1 5:4",
        arp: "0 2 4 3 2 3 4 2", bass: "R . . . 5 . R .", drums: "k . h . s . h . k . h k s . h h",
      },
      C: {
        chords: "G^7 | D/F# | Em7 | Bm | G^7 | A | Bsus4 | Bm",
        melody: "-:8 | 5:4 3':4 | -:8 | 1':4 5:4 | -:8 | 2':4 7:4 | 1':8 | -:8",
        arp: "0 . 2 . 4 . 3 .", bass: "R . . . . . . .", drums: "k . . . . . h . . . . . . . h .",
      },
      C2: {
        chords: "Em7 | F#m7 | G | A | Em7 | F#m7 | G | A",
        melody: "-:8 | 5:4 7:4 | -:8 | 7:4 2':4 | 1':4 6:4 | 2':4 5:4 | 3':4 1':4 | 2':6 -:2",
        arp: "0 1 2 3 4 3 2 1", bass: "R . . . 5 . . .", drums: "k . . . . . h . . . . . . . h .",
      },
    },
  },

  // Small as a Giant: a felt-hammer piano tiptoes over slow bowed breathing. Night, kindly.
  giant: {
    tonic: 63, scale: MAJOR, bpm: 81, beats: 3, swing: 0, trim: 0.7, altOctave: 12,
    lead: "felt", alt: "musicbox", arp: "felt", pad: "air", bass: "cellobass", counter: "cello",
    home: "3:1 5:1 1':1 3':3", homeChord: "Ebadd9", open: "Bbsus4",
    form: "A B C A B2 C",
    sections: {
      A: {
        chords: "Eb | Ab/Eb | Eb | Bb/D | Cm7 | Ab | Fm7 | Bbsus4",
        melody: "3:1 4:1 5:1 1':3 | 6:2 5:1 4:3 | 3:1 4:1 5:1 3:3 | 2:5 -:1 | 1':2 7:1 5:3 | 6:2 5:1 4:3 | 4:1 5:1 6:1 2':3 | 1':3 5:3",
        arp: "0 . 2 3 . 2", bass: "R . . . . .", drums: "k . . w . .",
      },
      B: {
        chords: "Ab^7 | Eb/G | Fm7 | Cm7 | Ab^7 | Gm7 | Fm7 | Bb",
        melody: "6:2 1':1 3':3 | 2':2 1':1 5:3 | 4:2 6:1 2':3 | 1':5 -:1 | 6:2 1':1 3':3 | 2':2 7:1 5:3 | 4:1 5:1 6:1 4:3 | 2:5 -:1",
        arp: "0 1 2 4 . 2", bass: "R . . 5 . .", drums: "k . . w . w",
      },
      B2: {
        chords: "Cm7 | Gm7 | Ab | Eb/G | Fm7 | Eb/G | Ab | Bb7",
        melody: "3':1 2':1 1':1 5:3 | 7:2 5:1 2:3 | 4:1 6:1 1':1 4':3 | 3':5 -:1 | 2':1 1':1 6:1 4:3 | 5:2 1':1 3':3 | 1':2 6:1 4:3 | 5:5 -:1",
        arp: "0 1 2 4 . 2", bass: "R . . 5 . .", drums: "k . . w . w",
      },
      C: {
        chords: "Eb | Bbm7 | Ab | Eb/G | Fm7 | Cm7 | Ab | Bbsus4",
        melody: "-:6 | -:6 | 1':3 6:3 | 5:5 -:1 | -:6 | -:6 | 4:3 6:3 | 5:6",
        arp: "4 . . 2 . .", bass: "R . . . . .", drums: ". . . w . .",
      },
    },
  },

  // The Long Nap: a harp counts the years in threes while a reed hums to the moon.
  dusk: {
    tonic: 66, scale: DORIAN, bpm: 92, beats: 3, swing: 0, trim: 0.8,
    lead: "reed", alt: "musicbox", arp: "harp", pad: "air", bass: "cellobass", counter: "flute",
    home: "1:1 3:1 5:1 1':3", homeChord: "F#5", open: "Bsus4",
    form: "A B A C B A C",
    sections: {
      A: {
        chords: "F#m7 | B | F#m7 | E | A | B | C#m7 | F#m7",
        melody: "5:3 4:1 3:2 | 4:4 6:2 | 5:2 3:2 1:2 | 2:5 -:1 | 3:3 5:1 7:2 | 6:4 4:2 | 5:2 7:2 2:2 | 1:5 -:1",
        arp: "0 2 3 4 3 2", bass: "R . . . . .", drums: "k . . w . w",
      },
      B: {
        chords: "A | E/G# | F#m7 | B | A | E | B | C#m7",
        melody: "5:2 7:2 3':2 | 2':4 7:2 | 1':3 7:1 5:2 | 6:5 -:1 | 3':3 2':1 7:2 | 7:2 4:2 2:2 | 4:2 6:2 1':2 | 7:5 -:1",
        arp: "0 1 2 4 3 1", bass: "R . . 5 . .", drums: "k . h w . h",
      },
      C: {
        chords: "F#m7 | A | E | B | F#m7 | A | E | F#m7",
        melody: "-:6 | 3':4 7:2 | -:6 | 6:4 4:2 | -:6 | 5:4 3:2 | 4:4 2:2 | 1:6",
        arp: "4 . 3 2 . 1", bass: "R . . . . .", drums: ". . . w . .",
      },
    },
  },

  // Skywritten: a long bowed breath under open harp, and a fiddle that climbs with the kite.
  sky: {
    tonic: 62, scale: MAJOR, bpm: 84, beats: 4, swing: 0, trim: 0.82,
    lead: "fiddle", alt: "flute", arp: "harp", pad: "strings", bass: "round", counter: "cello",
    home: "1:1 3:1 5:2 1':4", homeChord: "Dadd9", open: "Asus4",
    form: "A B A C B A",
    sections: {
      A: {
        chords: "D | G | Bm7 | A | D/F# | G | Em7 | A",
        melody: "1:2 2:1 3:1 5:4 | 6:3 5:1 4:4 | 5:2 6:1 7:1 1':4 | 7:3 5:1 2:4 | 3:2 5:2 1':4 | 6:3 1':1 2':4 | 4:2 5:1 6:1 2':4 | 5:6 -:2",
        arp: "0 2 1 3 2 4 3 2", bass: "R . . . 5 . . .", drums: "k . h . h . h . k . h . h . h h",
      },
      B: {
        chords: "Bm7 | G | D | A | Em7 | Bm7 | G | A",
        melody: "3':3 2':1 1':4 | 2':3 1':1 6:4 | 1':2 5:2 3:4 | 2:2 5:2 7:4 | 2':3 7:1 4:4 | 1':3 7:1 5:4 | 4:2 6:2 1':2 2':2 | 2':6 -:2",
        arp: "0 1 2 4 3 4 2 1", bass: "R . . R . . 5 .", drums: "k . h . s . h . k . h h s . h .",
      },
      C: {
        chords: "G | D/F# | Em7 | D | G | A | Bm7 | Asus4",
        melody: "-:8 | 5:4 1':4 | -:8 | 3:4 5:4 | -:8 | 7:4 5:4 | 1':8 | -:8",
        arp: "4 . 3 . 2 . 1 .", bass: "R . . . . . . .", drums: ". . h . . . h . . . h . . . h .",
      },
    },
  },

  // The Opposite of Falling: the last week of the season, accordion, brushed drum and tuba.
  circus: {
    tonic: 65, scale: [0, 2, 4, 5, 7, 9, 11], bpm: 132, beats: 3, swing: 0, trim: 0.8, altOctave: 0,
    lead: "reed", alt: "musicbox", arp: "pizz", pad: "warm", bass: "reedbass", counter: "felt",
    home: "5:1 6:1 7:1 1':3", homeChord: "Fadd9", open: "Csus4",
    form: "A B A2 C B A A2 C B A2",
    sections: {
      A: {
        chords: "F | F | Gm7 | C7 | Gm7 | C7 | F | C7",
        melody: "3:2 5:2 1':2 | 7:1 1':1 6:4 | 4:2 6:2 2':2 | 1':1 2':1 7:4 | 2':2 7:2 4:2 | 5:1 4:1 2:4 | 3:2 5:2 3:2 | 2:4 -:2",
        arp: "- 2 . 3 . 2", bass: "R . . . . .", drums: "k . s . s .",
      },
      A2: {
        chords: "F | F/A | Bb | Bbm | F/C | C7 | F | F",
        melody: "3:2 5:2 1':2 | 3':3 2':1 1':2 | 6:2 4:2 6:2 | 2':3 1':1 b6:2 | 5:2 1':2 3':2 | 2':2 7:2 5:2 | 1':3 5:1 3:2 | 1:4 -:2",
        arp: "- 2 . 3 . 2", bass: "R . . . 5 .", drums: "k . s . s h",
      },
      B: {
        chords: "Dm | Dm | Am | Am | Bb | F/A | Gm7 | C7",
        melody: "6:3 5:1 6:2 | 1':4 6:2 | 5:3 3:1 5:2 | 7:4 5:2 | 4:2 6:2 2':2 | 1':3 6:1 5:2 | 4:2 2:2 4:2 | 5:4 -:2",
        arp: "- 1 . 3 . 1", bass: "R . . . . .", drums: "k . s . s .",
      },
      C: {
        chords: "Bb | C | Am | Dm | Gm7 | C7 | F | F",
        melody: "-:6 | 5:2 4:2 2:2 | -:6 | 1':4 6:2 | -:6 | 7:2 2':2 4':2 | 3':6 | -:6",
        arp: "0 1 2 3 2 1", bass: "R . . . . .", drums: ". . h . h .",
      },
    },
  },
  // Borrowed Wind: a plucked tune over a low reed, a slow swell in four.
  wind: {
    tonic: 57, scale: [0, 2, 4, 5, 7, 9, 10], bpm: 78, beats: 4, swing: 0, trim: 0.9,
    lead: "guitar", alt: "reed", arp: "harp", pad: "warm", bass: "reedbass", counter: "flute",
    home: "5:1 6:1 1':2 3':4", homeChord: "Aadd9", open: "Esus4",
    form: "A B A2 C B C A2",
    sections: {
      A: {
        chords: "A | G | D | A | F#m7 | G | D | A",
        melody: "3:3 5:1 1':4 | 7:3 6:1 5:2 4:2 | 6:3 5:1 4:4 | 3:6 -:2 | 5:3 6:1 1':4 | 2':3 1':1 7:4 | 6:2 4:2 2:2 4:2 | 1:6 -:2",
        arp: "0 . 2 . 1 . 3 .", bass: "R . . . 5 . . .", drums: "k . . . h . . .",
      },
      A2: {
        chords: "A | A/C# | D | G | F#m7 | Em7 | G | A",
        melody: "5:2 1':2 3':4 | 3':3 2':1 1':4 | 4':3 3':1 2':2 1':2 | 7:6 -:2 | 1':3 6:1 5:4 | 5:3 4:1 2:4 | 4:2 5:2 7:4 | 1':6 -:2",
        arp: "0 1 2 3 . 2 1 .", bass: "R . . . 5 . O .", drums: "k . h . s . h .",
      },
      B: {
        chords: "D | A | G | D | Bm7 | F#m7 | G | Esus4",
        melody: "-:2 4:2 6:2 1':2 | 3':4 1':4 | 2':3 1':1 7:4 | 6:6 -:2 | 4:3 5:1 6:4 | 5:3 3:1 1:4 | 2:2 4:2 7:4 | 5:8",
        arp: "0 . 1 2 . 1 3 .", bass: "R . . . . . 5 .", drums: "k . . h . . s .",
      },
      C: {
        chords: "G | D | A | A | G | D | Em7 | Esus4",
        melody: "-:8 | 6:4 1':4 | -:8 | 5:6 -:2 | -:8 | 4:4 6:4 | 5:4 2:4 | -:8",
        arp: "0 2 1 3 2 4 3 1", bass: "R . . . . . . .", drums: ". . . . h . . .",
      },
    },
  },
  // Long Legs, Low Tide.
  tide: {
    tonic: 60, scale: [0, 2, 4, 5, 7, 9, 11], bpm: 92, beats: 3, swing: 0, trim: 0.92,
    lead: "reed", alt: "flute", arp: "marimba", pad: "warm", bass: "upright", counter: "cello",
    home: "5:1 1':1 2':1 3':3", homeChord: "Cadd9", open: "Gsus4",
    form: "A B A2 C B C A2",
    sections: {
      A: {
        chords: "C | F/C | C | G/B | Am7 | F | G | C",
        melody: "3:2 5:3 6:1 | 6:2 5:4 | 3:2 2:1 1:3 | 2:5 -:1 | 1':3 7:1 6:2 | 5:2 6:2 4:2 | 2:2 4:2 7,:2 | 1:5 -:1",
        arp: "0 2 1 3 2 1", bass: "R . . 5 . .", drums: "w . h w h .",
      },
      A2: {
        chords: "C/E | F | G | Am7 | F | C/E | Dm7 | G",
        melody: "5:2 1':3 2':1 | 1':2 6:4 | 7:2 2':1 5:3 | 1':5 -:1 | 6:3 1':1 4':2 | 3':2 1':2 5:2 | 4:2 6:2 2':2 | 7:4 -:2",
        arp: "0 1 2 3 2 1", bass: "R . . 5 . O", drums: "k . h w . h",
      },
      B: {
        chords: "F | G | Em7 | Am7 | Dm7 | G | C | C",
        melody: "-:2 4:2 6:2 | 5:3 7:3 | 5:2 3:4 | 1':3 6:3 | 4:2 6:1 5:1 4:2 | 2:3 5:3 | 3:4 2:2 | 1:4 -:2",
        arp: "0 . 2 1 . 3", bass: "R . . . 5 .", drums: "k . w . h w",
      },
      C: {
        chords: "Am7 | F | C | G | Am7 | F | Dm7 | Gsus4",
        melody: "-:6 | 6:3 1':3 | -:6 | 2':3 7:3 | -:6 | 4:3 6:3 | 6:2 4:4 | 5:6",
        arp: "3 2 1 0 1 2", bass: "R . . . . .", drums: ". . w . . w",
      },
    },
  },
  // Fathom.
  fathom: {
    // A slow waltz under the sea: the line swells like a winch turning.
    tonic: 62, scale: [0, 2, 4, 6, 7, 9, 11], bpm: 84, beats: 3, swing: 0, trim: 0.9,
    lead: "flute", alt: "vibes", arp: "marimba", pad: "warm", bass: "round", counter: "reed",
    home: "5:1 1':1 3':4", homeChord: "D^7", open: "Asus4",
    form: "A B A2 C B A",
    sections: {
      A: {
        chords: "D^7 | E | D^7 | E | Bm7 | E | Asus4 | A",
        melody: "3:2 5:2 1':2 | 7:4 4:2 | 3:2 5:2 7:2 | 2':6 | 1':2 6:2 3:2 | 4:4 2:2 | 5:3 4:1 2:2 | 5:4 -:2",
        arp: "0 2 3 4 3 2", bass: "R . . . 5 .", drums: "k . m . m .",
      },
      A2: {
        chords: "D^7 | E | F#m7 | Bm7 | Gsus4 | A | D^7 | D^7",
        melody: "1':2 7:2 5:2 | 4:4 6:2 | 5:2 7:2 3':2 | 2':4 1':2 | 7:2 1':2 4:2 | 5:4 2:2 | 3:3 2:1 1:2 | 1:4 -:2",
        arp: "0 2 4 3 2 1", bass: "R . . . 5 .", drums: "k . m . m .",
      },
      B: {
        chords: "Bm7 | F#m7 | G^7 | D/F# | Em7 | A | D^7 | E",
        melody: "6:4 1':2 | 7:4 5:2 | 6:2 1':2 3':2 | 5':6 | 4':2 2':2 6:2 | 7:4 5:2 | 1':2 3':2 5':2 | 4':4 -:2",
        arp: "0 . 2 . 3 .", bass: "R . . . . .", drums: "k . h . h .",
      },
      C: {
        chords: "D^7 | E | D^7 | E | Bm7 | A | Gsus4 | Asus4",
        melody: "-:6 | 2':3 7:3 | -:6 | 4:3 6:3 | -:6 | 5:6 | 4:6 | 5:6",
        arp: "4 3 2 1 0 2", bass: "R . . . . .", drums: ". . m . . .",
      },
    },
  },
};

/** Names a game or a slug may use for a theme besides its own key. */
export const ALIASES = {
  "power-plant": "plant", "ratio-rush": "rail", "balance-breakout": "vault",
  "coordinate-couriers": "city", "expression-factory": "factory", "inequality-invasion": "shield",
  "fraction-food-truck": "kitchen", "data-chase": "news", "netfold-engineer": "workshop",
  "final-reality": "final", "small-as-a-giant": "giant", house: "giant", night: "giant",
  "the-long-nap": "dusk", skywritten: "sky", "opposite-of-falling": "circus", "borrowed-wind": "wind", "long-legs-low-tide": "tide",
};

export const themeKey = (bed) => (bed in THEMES ? bed : ALIASES[bed] || "plant");

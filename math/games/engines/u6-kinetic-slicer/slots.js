// Where the Kinetic Slicer keeps its cut state, shared by the game and its two drawings.
export const RUL_W = 760; // flat ruler length in field pixels; wholes = RUL_W / st[PPU]
export const DROP = 128; // flat drop distance of a cut piece
export const MAXP = 80;
export const S_VERN = MAXP;
export const S_HEAD = MAXP + 1;
export const S_GLOW = MAXP + 2;
// Scalar state lives in one typed array so updates never box a double.
export const CUT = 0;
export const TARGET = 1;
export const SPEED = 2;
export const PPU = 3;
export const LEN = 4;
export const AP = 5;
export const CONSUMED = 6;

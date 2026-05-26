// Face indices: U=0 D=1 F=2 B=3 L=4 R=5
// Colors: W=0 Y=1 G=2 B=3 O=4 R=5
export type FaceColor = 0 | 1 | 2 | 3 | 4 | 5;

export type Face = [
  FaceColor, FaceColor, FaceColor,
  FaceColor, FaceColor, FaceColor,
  FaceColor, FaceColor, FaceColor,
];

export type CubeStateData = {
  faces: [Face, Face, Face, Face, Face, Face]; // U D F B L R
};

export const FACE_COLORS: Record<number, string> = {
  0: '#FFFFFF', // White  - Up
  1: '#FFD700', // Yellow - Down
  2: '#00A550', // Green  - Front
  3: '#0046AD', // Blue   - Back
  4: '#FF5800', // Orange - Left
  5: '#C41E3A', // Red    - Right
};

function makeFace(color: FaceColor): Face {
  return [color, color, color, color, color, color, color, color, color];
}

export function createSolvedState(): CubeStateData {
  return {
    faces: [
      makeFace(0), // U - White
      makeFace(1), // D - Yellow
      makeFace(2), // F - Green
      makeFace(3), // B - Blue
      makeFace(4), // L - Orange
      makeFace(5), // R - Red
    ],
  };
}

export function cloneState(state: CubeStateData): CubeStateData {
  return {
    faces: state.faces.map(f => [...f] as Face) as CubeStateData['faces'],
  };
}

// Rotate a face array 90 degrees clockwise
function rotateFaceCW(face: Face): Face {
  return [
    face[6], face[3], face[0],
    face[7], face[4], face[1],
    face[8], face[5], face[2],
  ];
}

// Move definitions: each move returns a new state
// Face index constants
const U = 0, D = 1, F = 2, B = 3, L = 4, R = 5;

type MoveFunc = (s: CubeStateData) => CubeStateData;

function moveU(s: CubeStateData): CubeStateData {
  const n = cloneState(s);
  n.faces[U] = rotateFaceCW(s.faces[U]);
  // Cycle: F top row -> L top row -> B top row -> R top row
  // F[0,1,2] -> R[0,1,2] -> B[0,1,2] -> L[0,1,2] -> F[0,1,2]
  [n.faces[R][0], n.faces[R][1], n.faces[R][2]] = [s.faces[F][0], s.faces[F][1], s.faces[F][2]];
  [n.faces[B][0], n.faces[B][1], n.faces[B][2]] = [s.faces[R][0], s.faces[R][1], s.faces[R][2]];
  [n.faces[L][0], n.faces[L][1], n.faces[L][2]] = [s.faces[B][0], s.faces[B][1], s.faces[B][2]];
  [n.faces[F][0], n.faces[F][1], n.faces[F][2]] = [s.faces[L][0], s.faces[L][1], s.faces[L][2]];
  return n;
}

function moveD(s: CubeStateData): CubeStateData {
  const n = cloneState(s);
  n.faces[D] = rotateFaceCW(s.faces[D]);
  // F bottom -> L bottom -> B bottom -> R bottom
  [n.faces[L][6], n.faces[L][7], n.faces[L][8]] = [s.faces[F][6], s.faces[F][7], s.faces[F][8]];
  [n.faces[B][6], n.faces[B][7], n.faces[B][8]] = [s.faces[L][6], s.faces[L][7], s.faces[L][8]];
  [n.faces[R][6], n.faces[R][7], n.faces[R][8]] = [s.faces[B][6], s.faces[B][7], s.faces[B][8]];
  [n.faces[F][6], n.faces[F][7], n.faces[F][8]] = [s.faces[R][6], s.faces[R][7], s.faces[R][8]];
  return n;
}

function moveF(s: CubeStateData): CubeStateData {
  const n = cloneState(s);
  n.faces[F] = rotateFaceCW(s.faces[F]);
  // U bottom row -> R left col -> D top row (rev) -> L right col (rev)
  [n.faces[R][0], n.faces[R][3], n.faces[R][6]] = [s.faces[U][6], s.faces[U][7], s.faces[U][8]];
  [n.faces[D][0], n.faces[D][1], n.faces[D][2]] = [s.faces[R][6], s.faces[R][3], s.faces[R][0]];
  [n.faces[L][2], n.faces[L][5], n.faces[L][8]] = [s.faces[D][0], s.faces[D][1], s.faces[D][2]];
  [n.faces[U][6], n.faces[U][7], n.faces[U][8]] = [s.faces[L][8], s.faces[L][5], s.faces[L][2]];
  return n;
}

function moveB(s: CubeStateData): CubeStateData {
  const n = cloneState(s);
  n.faces[B] = rotateFaceCW(s.faces[B]);
  // U top row -> L left col -> D bottom row (rev) -> R right col (rev)
  [n.faces[L][0], n.faces[L][3], n.faces[L][6]] = [s.faces[U][2], s.faces[U][1], s.faces[U][0]];
  [n.faces[D][6], n.faces[D][7], n.faces[D][8]] = [s.faces[L][0], s.faces[L][3], s.faces[L][6]];
  [n.faces[R][2], n.faces[R][5], n.faces[R][8]] = [s.faces[D][8], s.faces[D][7], s.faces[D][6]];
  [n.faces[U][0], n.faces[U][1], n.faces[U][2]] = [s.faces[R][8], s.faces[R][5], s.faces[R][2]];
  return n;
}

function moveL(s: CubeStateData): CubeStateData {
  const n = cloneState(s);
  n.faces[L] = rotateFaceCW(s.faces[L]);
  // U left col -> F left col -> D left col -> B right col (inv)
  [n.faces[F][0], n.faces[F][3], n.faces[F][6]] = [s.faces[U][0], s.faces[U][3], s.faces[U][6]];
  [n.faces[D][0], n.faces[D][3], n.faces[D][6]] = [s.faces[F][0], s.faces[F][3], s.faces[F][6]];
  [n.faces[B][2], n.faces[B][5], n.faces[B][8]] = [s.faces[D][6], s.faces[D][3], s.faces[D][0]];
  [n.faces[U][0], n.faces[U][3], n.faces[U][6]] = [s.faces[B][8], s.faces[B][5], s.faces[B][2]];
  return n;
}

function moveR(s: CubeStateData): CubeStateData {
  const n = cloneState(s);
  n.faces[R] = rotateFaceCW(s.faces[R]);
  // U right col -> B left col (inv) -> D right col -> F right col
  [n.faces[B][0], n.faces[B][3], n.faces[B][6]] = [s.faces[U][8], s.faces[U][5], s.faces[U][2]];
  [n.faces[D][2], n.faces[D][5], n.faces[D][8]] = [s.faces[B][6], s.faces[B][3], s.faces[B][0]];
  [n.faces[F][2], n.faces[F][5], n.faces[F][8]] = [s.faces[D][2], s.faces[D][5], s.faces[D][8]];
  [n.faces[U][2], n.faces[U][5], n.faces[U][8]] = [s.faces[F][2], s.faces[F][5], s.faces[F][8]];
  return n;
}

function inverse(move: MoveFunc): MoveFunc {
  return (s) => move(move(move(s)));
}

export type MoveName = 'U' | "U'" | 'D' | "D'" | 'F' | "F'" | 'B' | "B'" | 'L' | "L'" | 'R' | "R'";

export const MOVES: Record<MoveName, MoveFunc> = {
  'U': moveU,
  "U'": inverse(moveU),
  'D': moveD,
  "D'": inverse(moveD),
  'F': moveF,
  "F'": inverse(moveF),
  'B': moveB,
  "B'": inverse(moveB),
  'L': moveL,
  "L'": inverse(moveL),
  'R': moveR,
  "R'": inverse(moveR),
};

export const ALL_MOVE_NAMES: MoveName[] = ['U', "U'", 'D', "D'", 'F', "F'", 'B', "B'", 'L', "L'", 'R', "R'"];

export function applyMove(state: CubeStateData, move: MoveName): CubeStateData {
  return MOVES[move](state);
}

export function scramble(state: CubeStateData, count = 20): { state: CubeStateData; moves: MoveName[] } {
  const moves: MoveName[] = [];
  let current = state;
  for (let i = 0; i < count; i++) {
    const move = ALL_MOVE_NAMES[Math.floor(Math.random() * ALL_MOVE_NAMES.length)];
    current = applyMove(current, move);
    moves.push(move);
  }
  return { state: current, moves };
}

export function isSolved(state: CubeStateData): boolean {
  for (const face of state.faces) {
    const center = face[4];
    if (!face.every(c => c === center)) return false;
  }
  return true;
}

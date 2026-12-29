/**
 * Where the thread travels, in artwork pixels (the figure is centred on x = 542).
 * Each journey is one lead thread plus finer companions; all are drawn head first.
 */
const CENTER = 542;

type Point = readonly [number, number];

/** A soft curve through a list of points. */
function through(points: readonly Point[]) {
  const [first, ...rest] = points;
  let d = `M${first[0]} ${first[1]}`;
  for (let i = 0; i < rest.length - 1; i++) {
    const [x, y] = rest[i];
    const [nx, ny] = rest[i + 1];
    d += ` Q${x} ${y} ${(x + nx) / 2} ${(y + ny) / 2}`;
  }
  const [lx, ly] = rest[rest.length - 1];
  return `${d} L${lx} ${ly}`;
}

const mirror = (points: readonly Point[]): Point[] => points.map(([x, y]) => [2 * CENTER - x, y]);
const both = (points: readonly Point[]) => [through(points), through(mirror(points))];

/** Down the outer edge of the left side, from the crown to the foot. */
const OUTLINE: Point[] = [
  [542, 62], [509, 72], [492, 100], [490, 135], [499, 165], [514, 190], [512, 215], [494, 240],
  [444, 262], [409, 275], [392, 305], [389, 345], [384, 385], [376, 440], [349, 490], [332, 560],
  [314, 605], [276, 690], [320, 660], [369, 575], [394, 520], [409, 470], [434, 425], [443, 385],
  [454, 440], [466, 490], [456, 535], [434, 580], [420, 650], [424, 720], [439, 775], [454, 850],
  [466, 930], [456, 1000], [459, 1060], [476, 1130], [492, 1200], [499, 1250],
];

/** Falling out of the light and weaving into the body. */
export const ARRIVING = [
  through([[542, -190], [500, -60], [585, 60], [520, 230], [470, 330], [430, 300], [412, 318]]),
  ...both([[470, -230], [440, -90], [530, 80], [480, 240], [400, 340], [350, 520], [300, 650]]),
  ...both([[600, -260], [640, -90], [540, 120], [580, 420], [470, 640], [500, 900], [480, 1200]]),
];

export const JOURNEYS = [
  // MUSC to NUTRI: unwinds from the limbs and gathers in the core.
  {
    from: '#EE5FB7',
    to: '#F2A93B',
    paths: [
      through([[412, 318], [470, 260], [600, 330], [630, 420], [540, 560], [460, 500], [505, 465]]),
      ...both([[345, 540], [400, 430], [440, 300], [560, 380], [600, 480], [542, 500]]),
      ...both([[480, 1050], [510, 900], [440, 740], [530, 640], [600, 540], [542, 480]]),
    ],
  },
  // NUTRI to HYDRA: melts and streams out through the whole body.
  {
    from: '#F2A93B',
    to: '#3FA4F2',
    paths: [
      through([[505, 465], [590, 420], [560, 300], [450, 300], [405, 400], [362, 525]]),
      ...both([[542, 470], [560, 340], [420, 290], [400, 400], [350, 530], [300, 660]]),
      ...both([[542, 490], [500, 620], [450, 740], [510, 900], [470, 1040], [510, 1260]]),
      through([[542, 460], [530, 320], [556, 220], [520, 140], [542, 80]]),
    ],
  },
  // HYDRA to BIO: rises to the skin and traces it from the feet to the crown.
  {
    from: '#3FA4F2',
    to: '#8258EE',
    paths: both([...OUTLINE].reverse()),
  },
  // BIO to REST: loosens from the outline and sinks into the chest.
  {
    from: '#8258EE',
    to: '#D873C4',
    paths: [
      through([[409, 275], [380, 400], [500, 520], [640, 430], [600, 300], [500, 280], [528, 322]]),
      ...both([[430, 660], [470, 520], [640, 440], [600, 320], [542, 330]]),
      ...both([[495, 120], [500, 210], [430, 300], [500, 390], [542, 330]]),
    ],
  },
  // REST to the end: lifts out of the crown and sweeps across to write HUMA.
  {
    from: '#D873C4',
    to: '#7F8FF5',
    paths: [
      through([[528, 322], [600, 240], [510, 160], [560, 40], [420, -40], [200, -70], [220, 5], [420, 20], [650, -20], [900, 10], [1080, -90]]),
      ...both([[300, 660], [390, 440], [440, 290], [560, 300], [542, 200], [542, 60]]),
      ...both([[490, 1240], [470, 1000], [510, 860], [440, 700], [560, 500], [542, 330]]),
    ],
  },
] as const;

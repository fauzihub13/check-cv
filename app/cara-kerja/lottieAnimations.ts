// Bespoke Lottie v5.7 (Bodymovin) 2D vector motion definitions for Periksa CV's architecture flow.
// Every animation uses pure vector shapes and cubic-bezier keyframes (no expressions/eval) so it runs
// cleanly under strict CSP with lottie-web's lottie_light renderer in both light and dark themes.

type RGBA = [number, number, number, number];
type Vec2 = [number, number];

type Keyframe<T> = {
  t: number;
  s: T;
  o?: { x: number[]; y: number[] };
  i?: { x: number[]; y: number[] };
};

export type StageId = 'ingest' | 'rules' | 'ai' | 'output';

type LottieTheme = {
  surface: RGBA;
  surfaceAlt: RGBA;
  ink: RGBA;
  muted: RGBA;
  line: RGBA;
  border: RGBA;
  primary: RGBA;
  primarySoft: RGBA;
  primaryLine: RGBA;
  primarySignal: RGBA;
  danger: RGBA;
  dangerSoft: RGBA;
  warn: RGBA;
  white: RGBA;
};

function rgba(hex: string, a = 1): RGBA {
  const n = parseInt(hex.slice(1), 16);
  return [
    Number((((n >> 16) & 255) / 255).toFixed(4)),
    Number((((n >> 8) & 255) / 255).toFixed(4)),
    Number(((n & 255) / 255).toFixed(4)),
    a,
  ];
}

const LIGHT: LottieTheme = {
  surface: rgba('#ffffff'),
  surfaceAlt: rgba('#edf1ee'),
  ink: rgba('#0b110e'),
  muted: rgba('#4d5752'),
  line: rgba('#dce1dd'),
  border: rgba('#9aa69e'),
  primary: rgba('#087a46'),
  primarySoft: rgba('#e8f5ee'),
  primaryLine: rgba('#a8d8be'),
  primarySignal: rgba('#087a46'),
  danger: rgba('#b31645'),
  dangerSoft: rgba('#fff0f4'),
  warn: rgba('#c79a00'),
  white: rgba('#ffffff'),
};

const DARK: LottieTheme = {
  surface: rgba('#111613'),
  surfaceAlt: rgba('#171f1a'),
  ink: rgba('#edf2ef'),
  muted: rgba('#97a89f'),
  line: rgba('#1f2a23'),
  border: rgba('#43594c'),
  primary: rgba('#087a46'),
  primarySoft: rgba('#0f2419'),
  primaryLine: rgba('#1f603f'),
  primarySignal: rgba('#2dd485'),
  danger: rgba('#ff7499'),
  dangerSoft: rgba('#29121a'),
  warn: rgba('#f3c356'),
  white: rgba('#ffffff'),
};

const W = 360;
const H = 240;
const FPS = 60;
const FRAMES = 180;

const EASE = { o: { x: [0.33], y: [0] }, i: { x: [0.2], y: [1] } };
const EASE_2D = { o: { x: [0.33, 0.33], y: [0, 0] }, i: { x: [0.2, 0.2], y: [1, 1] } };

function kf1(pairs: [number, number][]): { a: 1; k: Keyframe<number[]>[] } {
  return {
    a: 1,
    k: pairs.map(([t, v], idx) =>
      idx === pairs.length - 1 ? { t, s: [v] } : { t, s: [v], ...EASE }
    ),
  };
}

function kf2(pairs: [number, Vec2][]): { a: 1; k: Keyframe<number[]>[] } {
  return {
    a: 1,
    k: pairs.map(([t, [x, y]], idx) =>
      idx === pairs.length - 1 ? { t, s: [x, y, 0] } : { t, s: [x, y, 0], ...EASE_2D }
    ),
  };
}

function kfScale(pairs: [number, Vec2][]): { a: 1; k: Keyframe<number[]>[] } {
  return {
    a: 1,
    k: pairs.map(([t, [sx, sy]], idx) =>
      idx === pairs.length - 1 ? { t, s: [sx, sy, 100] } : { t, s: [sx, sy, 100], ...EASE_2D }
    ),
  };
}

function staticProp<T>(k: T) {
  return { a: 0, k };
}

function rectItem(
  w: number,
  h: number,
  {
    fill,
    stroke,
    strokeWidth = 1.5,
    radius = 0,
    offset = [0, 0] as Vec2,
    sizeAnim,
    posAnim,
  }: {
    fill?: RGBA;
    stroke?: RGBA;
    strokeWidth?: number;
    radius?: number;
    offset?: Vec2;
    sizeAnim?: ReturnType<typeof kf2>;
    posAnim?: ReturnType<typeof kf2>;
  }
) {
  const items: Record<string, unknown>[] = [
    {
      ty: 'rc',
      d: 1,
      s: sizeAnim ?? staticProp([w, h]),
      p: posAnim ?? staticProp(offset),
      r: staticProp(radius),
      nm: 'Rect',
    },
  ];
  if (fill) {
    items.push({
      ty: 'fl',
      c: staticProp(fill),
      o: staticProp(Math.round(fill[3] * 100)),
      r: 1,
      nm: 'Fill',
    });
  }
  if (stroke) {
    items.push({
      ty: 'st',
      c: staticProp(stroke),
      o: staticProp(Math.round(stroke[3] * 100)),
      w: staticProp(strokeWidth),
      lc: 1,
      lj: 1,
      nm: 'Stroke',
    });
  }
  items.push({
    ty: 'tr',
    p: staticProp([0, 0]),
    a: staticProp([0, 0]),
    s: staticProp([100, 100]),
    r: staticProp(0),
    o: staticProp(100),
  });
  return { ty: 'gr', it: items, nm: 'Group' };
}

function pathItem(
  vertices: Vec2[],
  {
    closed = false,
    fill,
    stroke,
    strokeWidth = 2,
    dash,
  }: {
    closed?: boolean;
    fill?: RGBA;
    stroke?: RGBA;
    strokeWidth?: number;
    dash?: [number, number];
  }
) {
  const items: Record<string, unknown>[] = [
    {
      ty: 'sh',
      d: 1,
      ks: staticProp({
        c: closed,
        v: vertices,
        i: vertices.map(() => [0, 0]),
        o: vertices.map(() => [0, 0]),
      }),
      nm: 'Path',
    },
  ];
  if (fill) {
    items.push({
      ty: 'fl',
      c: staticProp(fill),
      o: staticProp(Math.round(fill[3] * 100)),
      r: 1,
      nm: 'Fill',
    });
  }
  if (stroke) {
    items.push({
      ty: 'st',
      c: staticProp(stroke),
      o: staticProp(Math.round(stroke[3] * 100)),
      w: staticProp(strokeWidth),
      lc: 1,
      lj: 1,
      ...(dash
        ? {
            d: [
              { n: 'd', nm: 'dash', v: staticProp(dash[0]) },
              { n: 'g', nm: 'gap', v: staticProp(dash[1]) },
            ],
          }
        : {}),
      nm: 'Stroke',
    });
  }
  items.push({
    ty: 'tr',
    p: staticProp([0, 0]),
    a: staticProp([0, 0]),
    s: staticProp([100, 100]),
    r: staticProp(0),
    o: staticProp(100),
  });
  return { ty: 'gr', it: items, nm: 'PathGroup' };
}

function shapeLayer(
  ind: number,
  nm: string,
  shapes: Record<string, unknown>[],
  {
    pos = [0, 0] as Vec2,
    posAnim,
    anchor = [0, 0] as Vec2,
    scale = [100, 100] as Vec2,
    scaleAnim,
    opacity = 100,
    opacityAnim,
    rotation = 0,
  }: {
    pos?: Vec2;
    posAnim?: ReturnType<typeof kf2>;
    anchor?: Vec2;
    scale?: Vec2;
    scaleAnim?: ReturnType<typeof kfScale>;
    opacity?: number;
    opacityAnim?: ReturnType<typeof kf1>;
    rotation?: number;
  } = {}
) {
  return {
    ddd: 0,
    ind,
    ty: 4,
    nm,
    sr: 1,
    ks: {
      o: opacityAnim ?? staticProp(opacity),
      r: staticProp(rotation),
      p: posAnim ?? staticProp([pos[0], pos[1], 0]),
      a: staticProp([anchor[0], anchor[1], 0]),
      s: scaleAnim ?? staticProp([scale[0], scale[1], 100]),
    },
    ao: 0,
    shapes: [...shapes].reverse(),
    ip: 0,
    op: FRAMES,
    st: 0,
    bm: 0,
  };
}

function cornerTickShapes(w: number, h: number, color: RGBA, len = 10, thick = 2) {
  const hw = w / 2;
  const hh = h / 2;
  return [
    rectItem(len, thick, { fill: color, offset: [-hw + len / 2, -hh + thick / 2] }),
    rectItem(thick, len, { fill: color, offset: [-hw + thick / 2, -hh + len / 2] }),
    rectItem(len, thick, { fill: color, offset: [hw - len / 2, -hh + thick / 2] }),
    rectItem(thick, len, { fill: color, offset: [hw - thick / 2, -hh + len / 2] }),
    rectItem(len, thick, { fill: color, offset: [-hw + len / 2, hh - thick / 2] }),
    rectItem(thick, len, { fill: color, offset: [-hw + thick / 2, hh - len / 2] }),
    rectItem(len, thick, { fill: color, offset: [hw - len / 2, hh - thick / 2] }),
    rectItem(thick, len, { fill: color, offset: [hw - thick / 2, hh - len / 2] }),
  ];
}

function wrapLottie(nm: string, layers: Record<string, unknown>[]) {
  return {
    v: '5.7.4',
    fr: FPS,
    ip: 0,
    op: FRAMES,
    w: W,
    h: H,
    nm,
    ddd: 0,
    assets: [],
    layers,
  };
}

// ---------------------------------------------------------------------------
// 01. INGEST: Document glides into RAM worker chamber, laser scans lines,
//     extracted text packets stream out, zero-disk indicator pulses.
// ---------------------------------------------------------------------------
function buildIngest(c: LottieTheme) {
  const layers: Record<string, unknown>[] = [];
  let ind = 1;

  // Extracted text packets streaming right (3 staggered pixel blocks)
  for (let i = 0; i < 3; i++) {
    const startT = 50 + i * 24;
    const endT = startT + 56;
    const y = 92 + i * 26;
    layers.push(
      shapeLayer(
        ind++,
        `Packet-${i}`,
        [
          rectItem(28, 12, { fill: c.primarySoft, stroke: c.primarySignal, strokeWidth: 1.4 }),
          rectItem(14, 3, { fill: c.primarySignal, offset: [0, 0] }),
        ],
        {
          posAnim: kf2([
            [0, [215, y]],
            [startT, [215, y]],
            [endT, [316, y]],
            [FRAMES, [316, y]],
          ]),
          opacityAnim: kf1([
            [0, 0],
            [startT, 0],
            [startT + 10, 100],
            [endT - 12, 100],
            [endT, 0],
            [FRAMES, 0],
          ]),
        }
      )
    );
  }

  // Horizontal scanning laser beam inside central chamber
  layers.push(
    shapeLayer(
      ind++,
      'ScanBeam',
      [
        rectItem(106, 14, { fill: [c.primarySignal[0], c.primarySignal[1], c.primarySignal[2], 0.16] }),
        rectItem(112, 2.5, { fill: c.primarySignal }),
      ],
      {
        posAnim: kf2([
          [0, [156, 62]],
          [26, [156, 62]],
          [92, [156, 166]],
          [148, [156, 62]],
          [FRAMES, [156, 62]],
        ]),
        opacityAnim: kf1([
          [0, 0],
          [22, 100],
          [145, 100],
          [165, 0],
          [FRAMES, 0],
        ]),
      }
    )
  );

  // CV Document sheet inside chamber (slides in, stays scanned, fades cleanly -> zero storage)
  const docLines = [0, 1, 2, 3, 4].map(row =>
    rectItem(row === 0 ? 42 : row === 4 ? 50 : 66, row === 0 ? 6 : 4, {
      fill: row === 0 ? c.primarySignal : c.muted,
      offset: [row === 0 ? -12 : row === 4 ? -8 : 0, -34 + row * 17],
    })
  );
  layers.push(
    shapeLayer(
      ind++,
      'DocumentCard',
      [
        rectItem(88, 114, { fill: c.surface, stroke: c.ink, strokeWidth: 1.6 }),
        // Pixel folded top-right notch
        rectItem(16, 16, { fill: c.primarySoft, stroke: c.primarySignal, strokeWidth: 1.2, offset: [36, -49] }),
        ...docLines,
      ],
      {
        posAnim: kf2([
          [0, [48, 114]],
          [28, [156, 114]],
          [148, [156, 114]],
          [172, [156, 106]],
          [FRAMES, [48, 114]],
        ]),
        opacityAnim: kf1([
          [0, 0],
          [16, 100],
          [148, 100],
          [172, 0],
          [FRAMES, 0],
        ]),
      }
    )
  );

  // Illuminated scan highlights over the document lines
  for (let row = 0; row < 4; row++) {
    const hitT = 40 + row * 13;
    layers.push(
      shapeLayer(
        ind++,
        `ScannedLine-${row}`,
        [rectItem(66, 4, { fill: c.primarySignal })],
        {
          pos: [156, 97 + row * 17],
          opacityAnim: kf1([
            [0, 0],
            [hitT, 0],
            [hitT + 8, 100],
            [146, 100],
            [164, 0],
            [FRAMES, 0],
          ]),
        }
      )
    );
  }

  // Central RAM Worker Chamber frame with corner ticks
  layers.push(
    shapeLayer(
      ind++,
      'WorkerChamber',
      [
        rectItem(128, 146, { fill: c.surfaceAlt, stroke: c.border, strokeWidth: 1.2 }),
        ...cornerTickShapes(128, 146, c.primarySignal, 12, 2.2),
      ],
      { pos: [156, 114] }
    )
  );

  // Output destination node on right ("TEXT STREAM")
  layers.push(
    shapeLayer(
      ind++,
      'OutputNode',
      [
        rectItem(44, 108, { fill: c.surface, stroke: c.primaryLine, strokeWidth: 1.4 }),
        rectItem(20, 4, { fill: c.primarySignal, offset: [0, -26] }),
        rectItem(24, 4, { fill: c.primarySignal, offset: [0, 0] }),
        rectItem(18, 4, { fill: c.primarySignal, offset: [0, 26] }),
      ],
      { pos: [316, 114] }
    )
  );

  // Connecting rails
  layers.push(
    shapeLayer(
      ind++,
      'Rails',
      [
        pathItem([[24, 114], [92, 114]], { stroke: c.line, strokeWidth: 1.5, dash: [4, 4] }),
        pathItem([[220, 114], [294, 114]], { stroke: c.primaryLine, strokeWidth: 1.5, dash: [4, 4] }),
      ]
    )
  );

  // Bottom zero-storage status bar (RAM ONLY indicator pulse)
  layers.push(
    shapeLayer(
      ind++,
      'ZeroDiskDot',
      [rectItem(8, 8, { fill: c.primarySignal })],
      {
        pos: [106, 208],
        opacityAnim: kf1([
          [0, 100],
          [45, 35],
          [90, 100],
          [135, 35],
          [FRAMES, 100],
        ]),
      }
    )
  );
  layers.push(
    shapeLayer(
      ind++,
      'ZeroDiskBar',
      [
        rectItem(128, 22, { fill: c.surface, stroke: c.border, strokeWidth: 1.2 }),
        rectItem(76, 4, { fill: c.muted, offset: [10, 0] }),
      ],
      { pos: [156, 208] }
    )
  );

  return wrapLottie('periksa-cv-ingest', layers);
}

// ---------------------------------------------------------------------------
// 02. RULES: 7 ATS check rows evaluated sequentially + live 10-block score bar
//     (6 met emerald, 1 flagged rose for authentic ATS diagnostic feel).
// ---------------------------------------------------------------------------
function buildRules(c: LottieTheme) {
  const layers: Record<string, unknown>[] = [];
  let ind = 1;

  // 7 ATS criteria bars (index 4 = Format tanggal flagged unmet -> rose!)
  const metFlags = [true, true, true, true, false, true, true];
  const barWidths = [110, 134, 104, 118, 86, 112, 124];

  for (let i = 0; i < 7; i++) {
    const y = 44 + i * 25;
    const t0 = 10 + i * 16;
    const t1 = t0 + 14;
    const met = metFlags[i];
    const accent = met ? c.primarySignal : c.danger;
    const soft = met ? c.primarySoft : c.dangerSoft;

    // Animated status pixel badge on right of row
    layers.push(
      shapeLayer(
        ind++,
        `RuleStatus-${i}`,
        [rectItem(12, 12, { fill: accent })],
        {
          pos: [204, y],
          scaleAnim: kfScale([
            [0, [0, 0]],
            [t0, [0, 0]],
            [t1, [100, 100]],
            [156, [100, 100]],
            [172, [0, 0]],
            [FRAMES, [0, 0]],
          ]),
        }
      )
    );

    // Animated progress bar fill inside row
    layers.push(
      shapeLayer(
        ind++,
        `RuleFill-${i}`,
        [rectItem(barWidths[i], 6, { fill: accent, offset: [barWidths[i] / 2, 0] })],
        {
          pos: [48, y],
          scaleAnim: kfScale([
            [0, [0, 100]],
            [t0, [0, 100]],
            [t1 + 4, [100, 100]],
            [156, [100, 100]],
            [172, [0, 100]],
            [FRAMES, [0, 100]],
          ]),
        }
      )
    );

    // Row container
    layers.push(
      shapeLayer(
        ind++,
        `RuleRow-${i}`,
        [
          rectItem(184, 18, { fill: soft, stroke: c.line, strokeWidth: 1 }),
          rectItem(6, 6, { fill: c.border, offset: [-82, 0] }),
        ],
        { pos: [128, y] }
      )
    );
  }

  // Moving scanner selector on left edge of the 7 rows
  layers.push(
    shapeLayer(
      ind++,
      'RuleCursor',
      [rectItem(4, 18, { fill: c.primarySignal })],
      {
        posAnim: kf2([
          [0, [32, 44]],
          [10, [32, 44]],
          [116, [32, 194]],
          [156, [32, 194]],
          [176, [32, 44]],
          [FRAMES, [32, 44]],
        ]),
      }
    )
  );

  // Right vertical 10-cell pixel score column (fills up to 9/10 = 90!)
  for (let s = 0; s < 9; s++) {
    const sy = 186 - s * 15;
    const st = 16 + s * 12;
    layers.push(
      shapeLayer(
        ind++,
        `ScoreCell-${s}`,
        [rectItem(58, 10, { fill: s === 8 ? c.primarySignal : c.primary })],
        {
          pos: [288, sy],
          opacityAnim: kf1([
            [0, 0],
            [st, 0],
            [st + 8, 100],
            [156, 100],
            [172, 0],
            [FRAMES, 0],
          ]),
        }
      )
    );
  }

  // Score column empty cell slots + outer frame
  const emptySlots = Array.from({ length: 10 }, (_, s) =>
    rectItem(58, 10, { fill: c.surfaceAlt, stroke: c.line, strokeWidth: 0.8, offset: [0, 67.5 - s * 15] })
  );
  layers.push(
    shapeLayer(
      ind++,
      'ScorePanel',
      [
        rectItem(82, 182, { fill: c.surface, stroke: c.border, strokeWidth: 1.4 }),
        ...emptySlots,
        ...cornerTickShapes(82, 182, c.primarySignal, 10, 2),
      ],
      { pos: [288, 119] }
    )
  );

  return wrapLottie('periksa-cv-rules', layers);
}

// ---------------------------------------------------------------------------
// 03. AI PARALLEL & FAILOVER: Dual parallel pulses (Review + Keywords),
//     Provider P1 faults -> routes cleanly to P2 -> JSON 3-tier shield -> output.
// ---------------------------------------------------------------------------
function buildAiPipeline(c: LottieTheme) {
  const layers: Record<string, unknown>[] = [];
  let ind = 1;

  // Traveling signal pulses along parallel tracks
  // Track A (top): Input -> P1 (faults!) -> drops to P2 -> Shield -> Out
  layers.push(
    shapeLayer(
      ind++,
      'FailoverPulse',
      [rectItem(10, 10, { fill: c.primarySignal })],
      {
        posAnim: kf2([
          [0, [56, 92]],
          [28, [162, 62]],
          [50, [162, 62]],
          [74, [162, 120]],
          [104, [252, 120]],
          [138, [316, 120]],
          [FRAMES, [316, 120]],
        ]),
        opacityAnim: kf1([
          [0, 0],
          [8, 100],
          [134, 100],
          [148, 0],
          [FRAMES, 0],
        ]),
      }
    )
  );

  // Track B (bottom parallel keyword bus): Input -> P2 -> Shield -> Out
  layers.push(
    shapeLayer(
      ind++,
      'KeywordPulse',
      [rectItem(8, 8, { fill: c.primarySignal })],
      {
        posAnim: kf2([
          [0, [56, 148]],
          [16, [56, 148]],
          [56, [162, 178]],
          [94, [252, 144]],
          [128, [316, 120]],
          [FRAMES, [316, 120]],
        ]),
        opacityAnim: kf1([
          [0, 0],
          [20, 100],
          [124, 100],
          [138, 0],
          [FRAMES, 0],
        ]),
      }
    )
  );

  // P1 Fault flash (rose indicator when P1 times out/fails)
  layers.push(
    shapeLayer(
      ind++,
      'P1Fault',
      [rectItem(68, 34, { fill: c.dangerSoft, stroke: c.danger, strokeWidth: 1.6 }), rectItem(8, 8, { fill: c.danger, offset: [-22, 0] })],
      {
        pos: [162, 62],
        opacityAnim: kf1([
          [0, 0],
          [26, 0],
          [34, 100],
          [66, 100],
          [84, 0],
          [FRAMES, 0],
        ]),
      }
    )
  );

  // P2 Active success glow box
  layers.push(
    shapeLayer(
      ind++,
      'P2Success',
      [rectItem(68, 34, { fill: c.primarySoft, stroke: c.primarySignal, strokeWidth: 1.8 }), rectItem(8, 8, { fill: c.primarySignal, offset: [-22, 0] })],
      {
        pos: [162, 120],
        opacityAnim: kf1([
          [0, 0],
          [68, 0],
          [78, 100],
          [145, 100],
          [162, 0],
          [FRAMES, 0],
        ]),
      }
    )
  );

  // 3 Provider Priority Nodes (P1, P2, P3)
  [62, 120, 178].forEach((py, idx) => {
    layers.push(
      shapeLayer(
        ind++,
        `ProviderNode-${idx + 1}`,
        [
          rectItem(68, 34, { fill: c.surface, stroke: c.border, strokeWidth: 1.2 }),
          rectItem(6, 6, { fill: c.muted, offset: [-22, 0] }),
          rectItem(28, 4, { fill: c.ink, offset: [6, -4] }),
          rectItem(20, 3, { fill: c.muted, offset: [2, 5] }),
        ],
        { pos: [162, py] }
      )
    );
  });

  // JSON Repair & Salvage Shield (center-right)
  layers.push(
    shapeLayer(
      ind++,
      'JsonShield',
      [
        rectItem(44, 72, { fill: c.surface, stroke: c.primarySignal, strokeWidth: 1.5 }),
        rectItem(22, 4, { fill: c.primarySignal, offset: [0, -16] }),
        rectItem(26, 4, { fill: c.primarySignal, offset: [0, 0] }),
        rectItem(18, 4, { fill: c.primarySignal, offset: [0, 16] }),
        ...cornerTickShapes(44, 72, c.primarySignal, 8, 1.8),
      ],
      {
        pos: [252, 120],
        scaleAnim: kfScale([
          [0, [100, 100]],
          [98, [100, 100]],
          [108, [108, 108]],
          [122, [100, 100]],
          [FRAMES, [100, 100]],
        ]),
      }
    )
  );

  // Input source node (left) & Hybrid Score Output node (far right)
  layers.push(
    shapeLayer(
      ind++,
      'InputHub',
      [
        rectItem(44, 96, { fill: c.surface, stroke: c.ink, strokeWidth: 1.5 }),
        rectItem(20, 5, { fill: c.primarySignal, offset: [0, -24] }),
        rectItem(24, 4, { fill: c.muted, offset: [0, -6] }),
        rectItem(24, 4, { fill: c.muted, offset: [0, 10] }),
        rectItem(16, 4, { fill: c.muted, offset: [0, 26] }),
      ],
      { pos: [48, 120] }
    )
  );
  layers.push(
    shapeLayer(
      ind++,
      'HybridOut',
      [
        rectItem(42, 64, { fill: c.primarySoft, stroke: c.primarySignal, strokeWidth: 1.6 }),
        rectItem(18, 18, { fill: c.primarySignal, offset: [0, -10] }),
        rectItem(22, 4, { fill: c.ink, offset: [0, 14] }),
      ],
      { pos: [320, 120] }
    )
  );

  // Routing circuit lines
  layers.push(
    shapeLayer(
      ind++,
      'Circuits',
      [
        pathItem([[70, 92], [100, 92], [100, 62], [128, 62]], { stroke: c.border, strokeWidth: 1.4 }),
        pathItem([[162, 79], [162, 103]], { stroke: c.danger, strokeWidth: 1.4, dash: [3, 3] }),
        pathItem([[70, 148], [100, 148], [100, 178], [128, 178]], { stroke: c.primaryLine, strokeWidth: 1.4 }),
        pathItem([[196, 120], [230, 120]], { stroke: c.primarySignal, strokeWidth: 1.5 }),
        pathItem([[196, 178], [216, 178], [216, 144], [230, 144]], { stroke: c.primaryLine, strokeWidth: 1.4 }),
        pathItem([[274, 120], [299, 120]], { stroke: c.primarySignal, strokeWidth: 1.6 }),
      ]
    )
  );

  return wrapLottie('periksa-cv-ai-pipeline', layers);
}

// ---------------------------------------------------------------------------
// 04. OUTPUT: Separate async Roast channel (top-right, rose) + Local Browser
//     Vector PDF generator (bottom-right, emerald download drop).
// ---------------------------------------------------------------------------
function buildOutput(c: LottieTheme) {
  const layers: Record<string, unknown>[] = [];
  let ind = 1;

  // Async Roast pulse (rose) travelling to top-right Roast card
  layers.push(
    shapeLayer(
      ind++,
      'RoastPulse',
      [rectItem(9, 9, { fill: c.danger })],
      {
        posAnim: kf2([
          [0, [132, 82]],
          [20, [132, 82]],
          [66, [224, 68]],
          [FRAMES, [224, 68]],
        ]),
        opacityAnim: kf1([
          [0, 0],
          [24, 100],
          [64, 100],
          [76, 0],
          [FRAMES, 0],
        ]),
      }
    )
  );

  // Roast Card (top-right, pops in asynchronously after main report)
  layers.push(
    shapeLayer(
      ind++,
      'RoastCard',
      [
        rectItem(112, 68, { fill: c.surface, stroke: c.danger, strokeWidth: 1.5 }),
        rectItem(112, 16, { fill: c.dangerSoft, offset: [0, -26] }),
        rectItem(8, 8, { fill: c.danger, offset: [-42, -26] }),
        rectItem(78, 5, { fill: c.ink, offset: [-5, -4] }),
        rectItem(62, 4, { fill: c.muted, offset: [-13, 8] }),
        rectItem(72, 4, { fill: c.danger, offset: [-8, 20] }),
      ],
      {
        pos: [272, 68],
        scaleAnim: kfScale([
          [0, [94, 94]],
          [62, [94, 94]],
          [76, [103, 103]],
          [88, [100, 100]],
          [FRAMES, [100, 100]],
        ]),
        opacityAnim: kf1([
          [0, 45],
          [62, 45],
          [78, 100],
          [160, 100],
          [176, 45],
          [FRAMES, 45],
        ]),
      }
    )
  );

  // Local PDF export indicator: crisp double angled chevron gliding into an open-top U-tray
  layers.push(
    shapeLayer(
      ind++,
      'PdfChevronUpper',
      [
        pathItem([[-8, -4], [0, 4], [8, -4]], { stroke: c.primarySignal, strokeWidth: 2.4 }),
      ],
      {
        posAnim: kf2([
          [0, [298, 152]],
          [78, [298, 152]],
          [116, [298, 166]],
          [148, [298, 152]],
          [FRAMES, [298, 152]],
        ]),
        opacityAnim: kf1([
          [0, 35],
          [78, 35],
          [98, 100],
          [130, 100],
          [150, 35],
          [FRAMES, 35],
        ]),
      }
    )
  );
  layers.push(
    shapeLayer(
      ind++,
      'PdfChevronLower',
      [
        pathItem([[-8, -4], [0, 4], [8, -4]], { stroke: c.primarySignal, strokeWidth: 2.4 }),
      ],
      {
        posAnim: kf2([
          [0, [298, 162]],
          [84, [298, 162]],
          [122, [298, 174]],
          [152, [298, 162]],
          [FRAMES, [298, 162]],
        ]),
      }
    )
  );

  // Browser-Local PDF Card (bottom-right)
  layers.push(
    shapeLayer(
      ind++,
      'PdfCard',
      [
        rectItem(112, 76, { fill: c.surface, stroke: c.primarySignal, strokeWidth: 1.5 }),
        ...cornerTickShapes(112, 76, c.primarySignal, 9, 1.8),
        rectItem(46, 54, { fill: c.primarySoft, stroke: c.primaryLine, strokeWidth: 1.1, offset: [-22, 0] }),
        rectItem(30, 5, { fill: c.primarySignal, offset: [-22, -14] }),
        rectItem(30, 3, { fill: c.ink, offset: [-22, -3] }),
        rectItem(26, 3, { fill: c.muted, offset: [-24, 6] }),
        rectItem(22, 3, { fill: c.muted, offset: [-26, 15] }),
        // Open-top pixel export tray on right side
        pathItem([[14, 11], [14, 21], [38, 21], [38, 11]], { stroke: c.primarySignal, strokeWidth: 2.2 }),
      ],
      { pos: [272, 168] }
    )
  );

  // Main Report Card (left, always ready first)
  const miniMeter = Array.from({ length: 8 }, (_, m) =>
    rectItem(8, 8, {
      fill: m < 7 ? c.primarySignal : c.surfaceAlt,
      offset: [-35 + m * 10, -24],
    })
  );
  layers.push(
    shapeLayer(
      ind++,
      'MainReport',
      [
        rectItem(108, 146, { fill: c.surface, stroke: c.ink, strokeWidth: 1.6 }),
        ...cornerTickShapes(108, 146, c.primarySignal, 10, 2),
        rectItem(42, 14, { fill: c.ink, offset: [-18, -48] }),
        ...miniMeter,
        rectItem(80, 6, { fill: c.primarySoft, stroke: c.primaryLine, strokeWidth: 0.9, offset: [0, 0] }),
        rectItem(80, 6, { fill: c.primarySoft, stroke: c.primaryLine, strokeWidth: 0.9, offset: [0, 18] }),
        rectItem(80, 6, { fill: c.dangerSoft, stroke: c.danger, strokeWidth: 0.9, offset: [0, 36] }),
        rectItem(62, 5, { fill: c.muted, offset: [-9, 54] }),
      ],
      { pos: [78, 120] }
    )
  );

  // Branch rails from Main Report to Roast (top) and Local PDF (bottom)
  layers.push(
    shapeLayer(
      ind++,
      'BranchRails',
      [
        pathItem([[132, 82], [174, 82], [174, 68], [216, 68]], { stroke: c.danger, strokeWidth: 1.5, dash: [4, 4] }),
        pathItem([[132, 154], [174, 154], [174, 168], [216, 168]], { stroke: c.primarySignal, strokeWidth: 1.6 }),
      ]
    )
  );

  return wrapLottie('periksa-cv-output', layers);
}

export function getStageLottieData(stage: StageId, dark: boolean): Record<string, unknown> {
  const theme = dark ? DARK : LIGHT;
  switch (stage) {
    case 'ingest':
      return buildIngest(theme);
    case 'rules':
      return buildRules(theme);
    case 'ai':
      return buildAiPipeline(theme);
    case 'output':
      return buildOutput(theme);
  }
}

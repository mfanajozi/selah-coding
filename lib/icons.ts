/* Selah Coding and Robotics - SVG icon & illustration library (Rainbow Playground theme).
 * All artwork is inline SVG - no external assets needed, works offline.
 */

const C = {
  robotBlue: "#4ba3e3",
  robotDark: "#2d6da8",
  pink: "#f06292",
  red: "#e8443f",
  orange: "#f59f0a",
  yellow: "#ffd23f",
  green: "#22a06b",
  purple: "#7b4bd6",
  cream: "#fff7ec",
  dark: "#3a3353",
};

function svg(inner: string, size: number, bg?: string) {
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">${
    bg ? `<rect x="0" y="0" width="100" height="100" rx="22" fill="${bg}"/>` : ""
  }${inner}</svg>`;
}

function circle(cx: number, cy: number, r: number, fill: string, stroke?: string | null, sw = 3) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${stroke ? `stroke="${stroke}" stroke-width="${sw}"` : ""}/>`;
}
function rect(x: number, y: number, w: number, h: number, fill: string, rx = 8, stroke?: string | null, sw = 3) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${stroke ? `stroke="${stroke}" stroke-width="${sw}"` : ""}/>`;
}
function path(d: string, fill: string, stroke?: string | null, sw = 3) {
  return `<path d="${d}" fill="${fill}" ${stroke ? `stroke="${stroke}" stroke-width="${sw}"` : ""}/>`;
}
function text(x: number, y: number, str: string, size: number, fill: string, weight = "bold", anchor = "middle") {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" font-family="Arial, sans-serif">${str}</text>`;
}
function eye(cx: number, cy: number, r = 7) {
  return circle(cx, cy, r, "#fff", C.dark, 2) + circle(cx + 2, cy + 2, r * 0.45, C.dark, null, 0);
}
function smile(cx: number, cy: number, w = 14) {
  return `<path d="M ${cx - w / 2} ${cy} Q ${cx} ${cy + w * 0.6} ${cx + w / 2} ${cy}" stroke="${C.dark}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
}
function sad(cx: number, cy: number, w = 12) {
  return `<path d="M ${cx - w / 2} ${cy + 5} Q ${cx} ${cy - 4} ${cx + w / 2} ${cy + 5}" stroke="${C.dark}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
}
function arrowShape(dir: string, fill: string) {
  const rot = { up: 0, right: 90, down: 180, left: 270, turnL: -45, turnR: 45, turnA: 180, fwd: 0, back: 180, jump: 0, pickup: 0 }[dir] || 0;
  const body = `<g transform="rotate(${rot} 50 50)">
    <path d="M50 18 L74 48 L60 48 L60 74 L40 74 L40 48 L26 48 Z" fill="${fill}"/>
  </g>`;
  return body;
}

/* Friendly robot mascot, moods: happy | sad | cheer */
function robotMascot(mood = "happy", size = 100) {
  const antennaY = mood === "cheer" ? 14 : 18;
  let inner = `
    <line x1="50" y1="${antennaY}" x2="50" y2="30" stroke="${C.robotDark}" stroke-width="4"/>
    ${circle(50, antennaY - 4, 6, C.yellow)}
    ${rect(24, 30, 52, 40, C.robotBlue, 14, C.robotDark, 3)}
    ${eye(40, 46)} ${eye(62, 46)}
    ${mood === "sad" ? sad(51, 58, 13) : smile(51, 56, 14)}
    ${rect(20, 52, 6, 14, C.robotDark, 3)}
    ${rect(76, 52, 6, 14, C.robotDark, 3)}
    ${rect(34, 72, 34, 16, C.robotDark, 6)}
    ${circle(38, 92, 7, C.yellow, C.robotDark, 2)}
    ${circle(64, 92, 7, C.yellow, C.robotDark, 2)}
    ${rect(40, 38, 8, 6, "#aee1ff", 2)}
    ${rect(54, 38, 8, 6, "#aee1ff", 2)}
  `;
  if (mood === "cheer") {
    inner += `${circle(16, 30, 6, C.pink, null, 0)}${circle(86, 34, 5, C.green, null, 0)}${circle(22, 14, 4, C.orange, null, 0)}${circle(80, 12, 6, C.purple, null, 0)}`;
  }
  return svg(inner, size);
}

const ICONS: Record<string, (s: number) => string> = {
  robot: (s) => robotMascot("happy", s),
  robotCheer: (s) => robotMascot("cheer", s),
  robotSad: (s) => robotMascot("sad", s),
  star: (s) => svg(`<path d="M50 12 L61 38 L90 40 L67 58 L75 86 L50 70 L25 86 L33 58 L10 40 L39 38 Z" fill="${C.yellow}" stroke="${C.orange}" stroke-width="3"/>`, s),
  heart: (s) => svg(`<path d="M50 84 C20 62 12 44 20 30 C28 16 44 18 50 32 C56 18 72 16 80 30 C88 44 80 62 50 84 Z" fill="${C.pink}"/>`, s),
  circle: (s) => svg(circle(50, 50, 32, "#4ba3e3"), s),
  triangle: (s) => svg(`<path d="M50 16 L86 80 L14 80 Z" fill="${C.purple}"/>`, s),
  square: (s) => svg(rect(20, 20, 60, 60, C.green, 10), s),
  sun: (s) => {
    let rays = "";
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 * Math.PI) / 180;
      const x1 = 50 + Math.cos(a) * 34, y1 = 50 + Math.sin(a) * 34;
      const x2 = 50 + Math.cos(a) * 46, y2 = 50 + Math.sin(a) * 46;
      rays += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.orange}" stroke-width="5" stroke-linecap="round"/>`;
    }
    return svg(rays + circle(50, 50, 26, C.yellow, C.orange, 3), s);
  },
  moon: (s) => svg(`<path d="M62 14 A38 38 0 1 0 88 62 A30 30 0 1 1 62 14 Z" fill="${C.purple}"/>`, s),
  ice: (s) => svg(rect(30, 18, 40, 56, "#aee1ff", 8) + `<path d="M44 80 L56 80 L50 92 Z" fill="#aee1ff"/>` + text(50, 50, "I", 26, C.robotDark), s),
  elephant: (s) => svg(
    circle(46, 44, 30, "#95a5c6") +
    circle(74, 48, 12, "#95a5c6") +
    `<path d="M78 58 Q88 74 74 82 Q66 86 62 78" stroke="#7f92b4" stroke-width="9" fill="none" stroke-linecap="round"/>` +
    eye(38, 40, 6) + circle(24, 34, 9, "#7f92b4", null, 0),
    s
  ),
  arrowUp: (s) => svg(arrowShape("up", C.green), s),
  arrowDown: (s) => svg(arrowShape("down", C.orange), s),
  arrowLeft: (s) => svg(arrowShape("left", C.purple), s),
  arrowRight: (s) => svg(arrowShape("right", C.pink), s),
  red: (s) => svg(rect(18, 18, 64, 64, C.red, 12), s),
  blue: (s) => svg(rect(18, 18, 64, 64, C.robotBlue, 12), s),
  green: (s) => svg(rect(18, 18, 64, 64, C.green, 12), s),
  yellow: (s) => svg(rect(18, 18, 64, 64, C.yellow, 12), s),
  dot1: (s) => svg(circle(50, 50, 12, C.dark, null, 0), s),
  dot2: (s) => svg(circle(36, 50, 12, C.dark, null, 0) + circle(64, 50, 12, C.dark, null, 0), s),
  dot3: (s) => svg(circle(28, 50, 11, C.dark, null, 0) + circle(50, 50, 11, C.dark, null, 0) + circle(72, 50, 11, C.dark, null, 0), s),
  dot4: (s) => svg(circle(30, 34, 11, C.dark, null, 0) + circle(70, 34, 11, C.dark, null, 0) + circle(30, 66, 11, C.dark, null, 0) + circle(70, 66, 11, C.dark, null, 0), s),
  letterA: (s) => svg(rect(14, 14, 72, 72, C.red, 14) + text(50, 66, "A", 44, "#fff"), s),
  letterB: (s) => svg(rect(14, 14, 72, 72, C.robotBlue, 14) + text(50, 66, "B", 44, "#fff"), s),
  letterC: (s) => svg(rect(14, 14, 72, 72, C.green, 14) + text(50, 66, "C", 44, "#fff"), s),
  dog: (s) => svg(
    circle(50, 52, 30, "#c98d4e") +
    circle(28, 34, 12, "#a5713b") + circle(72, 34, 12, "#a5713b") +
    circle(22, 40, 7, "#8a5a2c", null, 0) + circle(78, 40, 7, "#8a5a2c", null, 0) +
    eye(40, 48, 6) + eye(60, 48, 6) +
    circle(50, 62, 10, "#6e4720", null, 0) + circle(50, 66, 5, C.pink, null, 0),
    s
  ),
  cat: (s) => svg(
    `<path d="M28 32 L32 12 L44 26 Z" fill="#9b76c9"/><path d="M72 32 L68 12 L56 26 Z" fill="#9b76c9"/>` +
    circle(50, 54, 30, "#b28add") +
    eye(40, 50, 6) + eye(60, 50, 6) +
    `<path d="M46 62 L50 66 L54 62" stroke="${C.dark}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<line x1="16" y1="56" x2="34" y2="58" stroke="#7a5aa8" stroke-width="3"/><line x1="16" y1="66" x2="34" y2="64" stroke="#7a5aa8" stroke-width="3"/>` +
    `<line x1="84" y1="56" x2="66" y2="58" stroke="#7a5aa8" stroke-width="3"/><line x1="84" y1="66" x2="66" y2="64" stroke="#7a5aa8" stroke-width="3"/>`,
    s
  ),
  teddy: (s) => svg(
    circle(30, 28, 12, "#a5713b") + circle(70, 28, 12, "#a5713b") +
    circle(50, 50, 32, "#c98d4e") +
    eye(40, 44, 6) + eye(60, 44, 6) +
    circle(50, 60, 11, "#e8c39a", null, 0) + circle(50, 57, 4, C.dark, null, 0) +
    circle(24, 70, 13, "#c98d4e") + circle(76, 70, 13, "#c98d4e"),
    s
  ),
  ball: (s) => svg(circle(50, 50, 32, C.red) + `<path d="M18 50 A32 32 0 0 1 82 50" fill="#fff" opacity="0.35"/>` + circle(50, 50, 6, "#fff", null, 0), s),
  puppy: (s) => ICONS.dog(s),
  flower: (s) => {
    let petals = "";
    for (let i = 0; i < 6; i++) {
      const a = (i * 60 * Math.PI) / 180;
      petals += circle(50 + Math.cos(a) * 16, 44 + Math.sin(a) * 16, 11, C.pink, null, 0);
    }
    return svg(petals + circle(50, 44, 11, C.yellow, null, 0) + `<rect x="46" y="58" width="8" height="30" rx="4" fill="${C.green}"/>`, s);
  },
  banana: (s) => svg(`<path d="M22 66 Q30 84 56 82 Q80 78 84 56 Q76 60 66 62 Q40 68 30 54 Z" fill="${C.yellow}" stroke="${C.orange}" stroke-width="3"/>`, s),
  apple: (s) => svg(circle(50, 58, 28, C.red) + `<path d="M50 30 Q52 22 60 20" stroke="#7a4a21" stroke-width="5" fill="none" stroke-linecap="round"/>` + `<path d="M58 24 Q72 18 74 30 Q62 34 58 24 Z" fill="${C.green}"/>`, s),
  phone: (s) => svg(rect(30, 12, 40, 76, C.dark, 10) + rect(34, 20, 32, 54, "#aee1ff", 4) + circle(50, 82, 5, "#fff", null, 0), s),
  tablet: (s) => svg(rect(20, 16, 60, 68, C.dark, 10) + rect(25, 22, 50, 48, "#aee1ff", 4) + circle(50, 77, 4, "#fff", null, 0), s),
  computer: (s) => svg(rect(16, 18, 68, 44, C.dark, 8) + rect(21, 23, 58, 34, "#aee1ff", 4) + rect(40, 66, 20, 8, C.robotDark, 3) + rect(30, 74, 40, 8, C.dark, 4), s),
  laptop: (s) => svg(rect(26, 24, 48, 34, C.dark, 6) + rect(30, 28, 40, 26, "#aee1ff", 3) + `<path d="M16 66 L84 66 L78 58 L22 58 Z" fill="${C.robotDark}"/>`, s),
  smartTV: (s) => svg(rect(14, 20, 72, 48, C.dark, 8) + rect(19, 25, 62, 38, "#aee1ff", 4) + text(50, 50, "SMART", 13, C.robotDark) + rect(38, 70, 24, 8, C.dark, 3), s),
  chair: (s) => svg(rect(28, 20, 44, 40, "#c98d4e", 8) + rect(24, 58, 52, 12, "#a5713b", 6) + rect(30, 70, 8, 22, "#a5713b", 4) + rect(62, 70, 8, 22, "#a5713b", 4), s),
  book: (s) => svg(rect(20, 24, 30, 52, C.purple, 4) + rect(50, 24, 30, 52, "#b28add", 4) + `<rect x="46" y="20" width="8" height="56" fill="#e8e0f7"/>` + `<line x1="28" y1="38" x2="42" y2="38" stroke="#fff" stroke-width="3"/><line x1="58" y1="38" x2="72" y2="38" stroke="#fff" stroke-width="3"/><line x1="28" y1="48" x2="42" y2="48" stroke="#fff" stroke-width="3"/><line x1="58" y1="48" x2="72" y2="48" stroke="#fff" stroke-width="3"/>`, s),
  hammer: (s) => svg(rect(42, 34, 14, 54, "#a5713b", 6) + rect(22, 18, 46, 22, "#7f8c9b", 6) + rect(58, 24, 14, 10, "#7f8c9b", 4), s),
  spoon: (s) => svg(`<ellipse cx="50" cy="26" rx="16" ry="20" fill="#b8c2cf"/>` + rect(44, 44, 12, 46, "#b8c2cf", 6), s),
  broom: (s) => svg(rect(45, 14, 10, 48, "#a5713b", 4) + `<path d="M34 60 L66 60 L74 86 L26 86 Z" fill="${C.orange}"/>` + `<line x1="34" y1="70" x2="66" y2="70" stroke="${C.yellow}" stroke-width="3"/>`, s),
  toyRobot: (s) => svg(
    rect(30, 26, 40, 30, C.red, 8) + eye(42, 40, 5) + eye(58, 40, 5) +
    rect(36, 56, 28, 20, C.robotBlue, 6) +
    rect(20, 30, 10, 22, C.robotBlue, 5) + rect(70, 30, 10, 22, C.robotBlue, 5) +
    rect(36, 76, 10, 14, C.robotDark, 4) + rect(54, 76, 10, 14, C.robotDark, 4) +
    `<line x1="50" y1="26" x2="50" y2="16" stroke="${C.robotDark}" stroke-width="3"/>` + circle(50, 13, 4, C.yellow, null, 0),
    s
  ),
  vacuumRobot: (s) => svg(
    `<ellipse cx="50" cy="52" rx="38" ry="26" fill="${C.robotDark}"/>` +
    `<ellipse cx="50" cy="46" rx="34" ry="20" fill="${C.robotBlue}"/>` +
    circle(50, 44, 10, "#aee1ff", C.robotDark, 2) +
    eye(44, 42, 4) + eye(56, 42, 4),
    s
  ),
  factoryRobot: (s) => svg(
    rect(18, 66, 64, 14, "#7f8c9b", 4) +
    rect(40, 40, 20, 26, C.orange, 5) +
    `<line x1="50" y1="42" x2="70" y2="26" stroke="#7f8c9b" stroke-width="9" stroke-linecap="round"/>` +
    circle(74, 24, 9, C.red, null, 0) + circle(50, 52, 7, "#aee1ff", C.robotDark, 2),
    s
  ),
  medicalRobot: (s) => svg(
    rect(30, 24, 40, 34, "#e8f4ff", 8, C.robotBlue, 3) +
    `<path d="M44 34 L56 46 M56 34 L44 46 M50 32 L50 48 M40 40 L60 40" stroke="${C.red}" stroke-width="4" stroke-linecap="round"/>` +
    rect(36, 58, 28, 18, C.robotBlue, 6) + eye(44, 66, 4) + eye(56, 66, 4) +
    rect(40, 76, 8, 12, C.robotDark, 3) + rect(52, 76, 8, 12, C.robotDark, 3),
    s
  ),
  droneRobot: (s) => svg(
    rect(34, 44, 32, 16, C.robotDark, 7) +
    `<line x1="26" y1="44" x2="14" y2="30" stroke="${C.robotDark}" stroke-width="4"/><line x1="74" y1="44" x2="86" y2="30" stroke="${C.robotDark}" stroke-width="4"/>` +
    `<ellipse cx="12" cy="27" rx="12" ry="4" fill="${C.robotBlue}"/><ellipse cx="88" cy="27" rx="12" ry="4" fill="${C.robotBlue}"/>` +
    eye(44, 52, 4) + eye(56, 52, 4),
    s
  ),
  chip: (s) => svg(rect(28, 28, 44, 44, C.green, 8) + rect(40, 40, 20, 20, "#0e4c30", 4) +
    `<line x1="36" y1="28" x2="36" y2="16" stroke="${C.dark}" stroke-width="4"/><line x1="50" y1="28" x2="50" y2="16" stroke="${C.dark}" stroke-width="4"/><line x1="64" y1="28" x2="64" y2="16" stroke="${C.dark}" stroke-width="4"/>` +
    `<line x1="36" y1="72" x2="36" y2="84" stroke="${C.dark}" stroke-width="4"/><line x1="50" y1="72" x2="50" y2="84" stroke="${C.dark}" stroke-width="4"/><line x1="64" y1="72" x2="64" y2="84" stroke="${C.dark}" stroke-width="4"/>`, s),
  sensorEye: (s) => svg(circle(50, 50, 30, "#fff", C.robotDark, 4) + circle(50, 50, 16, "#5bc8f5", C.robotDark, 3) + circle(56, 44, 6, "#fff", null, 0), s),
  sensorEar: (s) => svg(`<path d="M34 44 Q50 18 66 44 Q72 58 62 66 Q56 72 56 80" stroke="${C.purple}" stroke-width="8" fill="none" stroke-linecap="round"/>` + `<path d="M24 46 Q50 8 76 46" stroke="#b28add" stroke-width="7" fill="none" stroke-linecap="round"/>`, s),
  robotArm: (s) => svg(
    rect(20, 66, 60, 12, "#7f8c9b", 5) +
    `<line x1="50" y1="66" x2="50" y2="40" stroke="${C.orange}" stroke-width="11" stroke-linecap="round"/>` +
    `<line x1="50" y1="42" x2="68" y2="30" stroke="${C.orange}" stroke-width="10" stroke-linecap="round"/>` +
    circle(72, 28, 9, C.red, null, 0) + circle(50, 66, 7, C.robotDark, null, 0),
    s
  ),
  wheels: (s) => svg(circle(32, 60, 20, C.dark) + circle(32, 60, 8, "#9aa3b2", null, 0) + circle(72, 60, 20, C.dark) + circle(72, 60, 8, "#9aa3b2", null, 0) + rect(40, 52, 20, 14, C.robotBlue, 5), s),
  battery: (s) => svg(rect(26, 34, 44, 44, C.green, 8, C.dark, 3) + rect(40, 24, 16, 10, "#0e4c30", 3) + `<path d="M52 44 L42 60 L50 60 L46 72 L60 54 L52 54 Z" fill="${C.yellow}"/>`, s),
  body: (s) => svg(rect(28, 28, 44, 44, C.robotBlue, 12, C.robotDark, 3) + smile(50, 50, 16) + eye(42, 42, 5) + eye(58, 42, 5), s),
  toolBrush: (s) => svg(rect(44, 16, 12, 40, C.red, 5) + rect(34, 54, 32, 16, "#7f8c9b", 4) + `<path d="M34 70 L66 70 L62 84 L38 84 Z" fill="${C.orange}"/>`, s),
  toolPen: (s) => svg(`<path d="M50 12 L58 24 L58 64 L50 76 L42 64 L42 24 Z" fill="${C.purple}"/>` + rect(42, 60, 16, 8, C.yellow, 3) + `<path d="M46 76 L50 90 L54 76 Z" fill="${C.dark}"/>`, s),
  toolWater: (s) => svg(`<path d="M36 40 L50 16 L64 40 L64 74 Q50 84 36 74 Z" fill="#5bc8f5"/>` + `<path d="M50 30 Q56 44 50 56 Q44 44 50 30 Z" fill="#aee1ff"/>` + rect(30, 36, 40, 8, C.robotBlue, 4), s),
  toolBell: (s) => svg(`<path d="M50 20 Q68 24 68 48 L68 62 L32 62 L32 48 Q32 24 50 20 Z" fill="${C.yellow}" stroke="${C.orange}" stroke-width="3"/>` + circle(50, 72, 8, C.orange, null, 0) + rect(44, 12, 12, 8, C.orange, 3), s),
  toolLight: (s) => svg(circle(50, 44, 22, C.yellow, C.orange, 3) + `<path d="M42 66 L58 66 L54 80 L46 80 Z" fill="#9aa3b2"/>` + `<line x1="50" y1="10" x2="50" y2="22" stroke="${C.orange}" stroke-width="4"/>`, s),
  network: (s) => svg(circle(50, 30, 12, C.robotBlue) + circle(22, 68, 10, C.green) + circle(50, 68, 10, C.orange) + circle(78, 68, 10, C.pink) +
    `<line x1="50" y1="42" x2="24" y2="60" stroke="${C.dark}" stroke-width="4"/><line x1="50" y1="42" x2="50" y2="58" stroke="${C.dark}" stroke-width="4"/><line x1="50" y1="42" x2="76" y2="60" stroke="${C.dark}" stroke-width="4"/>`, s),
  shield: (s) => svg(`<path d="M50 12 L82 24 L82 52 Q82 76 50 90 Q18 76 18 52 L18 24 Z" fill="${C.green}"/>` + `<path d="M36 50 L46 60 L66 40" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, s),
  lock: (s) => svg(`<path d="M36 44 L36 34 Q36 20 50 20 Q64 20 64 34 L64 44" stroke="${C.dark}" stroke-width="7" fill="none"/>` + rect(28, 44, 44, 36, C.orange, 7) + circle(50, 58, 6, C.dark, null, 0) + rect(47, 58, 6, 12, C.dark, 3), s),
  globe: (s) => svg(circle(50, 50, 32, "#5bc8f5", C.robotDark, 3) + `<ellipse cx="50" cy="50" rx="14" ry="32" fill="none" stroke="${C.robotDark}" stroke-width="3"/>` + `<line x1="18" y1="50" x2="82" y2="50" stroke="${C.robotDark}" stroke-width="3"/>` + `<path d="M26 32 Q50 22 74 32 M26 68 Q50 78 74 68" stroke="${C.robotDark}" stroke-width="3" fill="none"/>`, s),
  bulb: (s) => svg(circle(50, 42, 24, C.yellow, C.orange, 3) + `<path d="M42 66 L58 66 L54 82 L46 82 Z" fill="#9aa3b2"/>` + `<path d="M44 44 L50 52 L56 40" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`, s),
  bug: (s) => svg(circle(50, 56, 22, C.red) + circle(50, 34, 12, C.red) + eye(45, 32, 3) + eye(55, 32, 3) +
    `<line x1="28" y1="50" x2="14" y2="44" stroke="${C.dark}" stroke-width="4"/><line x1="28" y1="62" x2="14" y2="66" stroke="${C.dark}" stroke-width="4"/>` +
    `<line x1="72" y1="50" x2="86" y2="44" stroke="${C.dark}" stroke-width="4"/><line x1="72" y1="62" x2="86" y2="66" stroke="${C.dark}" stroke-width="4"/>`, s),
  trophy: (s) => svg(`<path d="M32 20 L68 20 L64 46 Q62 62 50 66 Q38 62 36 46 Z" fill="${C.yellow}" stroke="${C.orange}" stroke-width="3"/>` +
    `<path d="M32 24 L18 30 Q20 44 34 44 M68 24 L82 30 Q80 44 66 44" stroke="${C.orange}" stroke-width="5" fill="none"/>` +
    rect(44, 66, 12, 12, C.orange) + rect(34, 78, 32, 10, C.orange, 4), s),
  compass: (s) => svg(circle(50, 50, 32, "#fff", C.robotDark, 4) + `<path d="M50 26 L58 50 L50 74 L42 50 Z" fill="${C.red}"/>` + circle(50, 50, 5, C.dark, null, 0), s),
  cub: (s) => svg(circle(50, 52, 30, C.orange) + circle(30, 30, 12, C.orange) + circle(70, 30, 12, C.orange) + circle(30, 30, 6, C.yellow, null, 0) + circle(70, 30, 6, C.yellow, null, 0) + eye(40, 46, 6) + eye(60, 46, 6) + circle(50, 62, 9, C.yellow, null, 0) + circle(50, 59, 4, C.dark, null, 0), s),
  wrench: (s) => svg(`<path d="M62 18 Q80 26 78 44 L44 78 Q38 84 30 78 Q24 72 30 66 L64 32 Q66 24 62 18 Z" fill="#7f8c9b"/>` + circle(38, 74, 9, "#5f6b7a"), s),
  play: (s) => svg(circle(50, 50, 32, C.green) + `<path d="M42 34 L66 50 L42 66 Z" fill="#fff"/>`, s),
  cards: (s) => svg(rect(18, 30, 34, 44, C.pink, 8, C.dark, 2) + rect(48, 26, 34, 44, C.robotBlue, 8, C.dark, 2) + arrowShape("up", "#fff"), s),
  sparkle: (s) => svg(`<path d="M50 10 L58 38 L86 46 L58 54 L50 82 L42 54 L14 46 L42 38 Z" fill="${C.yellow}"/>` + circle(24, 24, 6, C.pink, null, 0) + circle(80, 70, 7, "#5bc8f5", null, 0), s),
  pattern: (s) => svg(circle(24, 30, 12, C.red) + rect(38, 18, 24, 24, C.green, 5) + `<path d="M84 18 L94 42 L74 42 Z" fill="${C.purple}"/>` + rect(18, 56, 24, 24, C.purple, 5) + circle(54, 68, 12, C.green) + rect(76, 56, 18, 24, C.red, 5), s),
  blocks: (s) => svg(rect(16, 52, 30, 30, C.red, 6) + rect(48, 52, 30, 30, C.robotBlue, 6) + rect(32, 20, 30, 30, C.yellow, 6), s),
  gear: (s) => {
    let teeth = "";
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 * Math.PI) / 180;
      teeth += `<rect x="${50 - 6 + Math.cos(a) * 30}" y="${50 - 6 + Math.sin(a) * 30}" width="12" height="12" rx="2" fill="${C.robotDark}" transform="rotate(${i * 45} ${50 + Math.cos(a) * 30} ${50 + Math.sin(a) * 30})"/>`;
    }
    return svg(teeth + circle(50, 50, 24, "#7f8c9b") + circle(50, 50, 10, "#fff"), s);
  },
  robotTypes: (s) => svg(rect(14, 40, 26, 26, C.robotBlue, 6) + circle(50, 52, 14, C.purple) + rect(66, 36, 20, 30, C.red, 5) + eye(21, 52, 3) + rect(72, 44, 8, 8, "#fff", 2), s),
  ict: (s) => svg(rect(20, 20, 60, 40, C.dark, 8) + rect(25, 25, 50, 30, "#aee1ff", 4) + rect(30, 64, 40, 10, C.robotDark, 4) + `<line x1="50" y1="60" x2="50" y2="64" stroke="${C.dark}" stroke-width="4"/>`, s),
  device: (s) => svg(rect(30, 12, 40, 76, C.dark, 10) + rect(34, 20, 32, 54, "#aee1ff", 4) + circle(50, 82, 5, "#fff", null, 0) + sparkleSmall(30, 16), s),
  decode: (s) => svg(rect(16, 20, 68, 26, C.purple, 6) + circle(30, 33, 8, C.yellow, null, 0) + circle(50, 33, 8, C.pink, null, 0) + circle(70, 33, 8, C.green, null, 0) + text(50, 74, "A B C", 22, C.dark), s),
  encode: (s) => svg(text(50, 36, "A B C", 22, C.dark) + rect(16, 46, 68, 26, C.orange, 6) + circle(30, 59, 8, C.yellow, null, 0) + circle(50, 59, 8, C.pink, null, 0) + circle(70, 59, 8, C.green, null, 0), s),
  impact: (s) => svg(rect(14, 58, 26, 30, "#c98d4e", 5) + rect(48, 44, 34, 44, "#9aa3b2", 5) + rect(56, 52, 18, 14, "#aee1ff", 3) + circle(26, 34, 14, C.yellow, C.orange, 3), s),
  ipo: (s) => svg(rect(10, 38, 24, 24, C.robotBlue, 6) + `<path d="M36 50 L46 50" stroke="${C.dark}" stroke-width="4" marker-end="none"/>` + rect(40, 34, 22, 32, C.orange, 6) + `<path d="M64 50 L74 50" stroke="${C.dark}" stroke-width="4"/>` + rect(72, 38, 20, 24, C.green, 6), s),
  mimic: (s) => svg(robotMascot("happy", 60) + "", s),
  codeRobot: (s) => svg(rect(30, 26, 40, 30, C.robotBlue, 8) + eye(42, 40, 5) + eye(58, 40, 5) + rect(36, 56, 28, 16, C.robotDark, 5) + text(78, 80, "{ }", 26, C.purple) + circle(20, 76, 7, C.green, null, 0), s),
  house: (s) => svg(`<path d="M24 50 L50 24 L76 50 Z" fill="${C.red}"/>` + rect(30, 50, 40, 34, C.yellow, 3) + rect(44, 62, 14, 22, "#a5713b", 3), s),
  flag: (s) => svg(`<line x1="30" y1="16" x2="30" y2="88" stroke="#7f8c9b" stroke-width="6"/>` + `<path d="M30 20 L74 30 L30 44 Z" fill="${C.green}"/>`, s),
  speaker: (s) => svg(`<path d="M30 42 L44 42 L60 28 L60 72 L44 58 L30 58 Z" fill="${C.dark}"/>` + `<path d="M66 38 Q74 50 66 62" stroke="${C.dark}" stroke-width="5" fill="none" stroke-linecap="round"/>`, s),
  muted: (s) => svg(`<path d="M30 42 L44 42 L60 28 L60 72 L44 58 L30 58 Z" fill="#9aa3b2"/>` + `<line x1="66" y1="38" x2="84" y2="62" stroke="${C.red}" stroke-width="6" stroke-linecap="round"/>` + `<line x1="84" y1="38" x2="66" y2="62" stroke="${C.red}" stroke-width="6" stroke-linecap="round"/>`, s),
  back: (s) => svg(`<path d="M62 20 L34 50 L62 80" stroke="${C.dark}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, s),
  logout: (s) => svg(`<path d="M38 20 L20 20 L20 80 L38 80" stroke="${C.dark}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M44 50 L82 50" stroke="${C.dark}" stroke-width="7" stroke-linecap="round"/><path d="M68 36 L82 50 L68 64" stroke="${C.dark}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, s),
  teacher: (s) => svg(rect(14, 16, 72, 52, "#fff", 8, C.robotDark, 3) + `<line x1="24" y1="30" x2="76" y2="30" stroke="#c9d4e0" stroke-width="4"/><line x1="24" y1="42" x2="66" y2="42" stroke="#c9d4e0" stroke-width="4"/><line x1="24" y1="54" x2="72" y2="54" stroke="#c9d4e0" stroke-width="4"/>` + rect(38, 72, 24, 14, C.green, 5), s),
  parent: (s) => svg(circle(36, 36, 14, "#c98d4e") + circle(64, 40, 10, "#a5713b") + `<path d="M18 84 Q36 58 54 84" fill="${C.green}"/>` + `<path d="M52 84 Q64 62 78 84" fill="${C.purple}"/>`, s),
  message: (s) => svg(rect(16, 24, 68, 42, C.robotBlue, 10) + `<path d="M34 66 L42 82 L52 66" fill="${C.robotBlue}"/>` + circle(36, 44, 5, "#fff", null, 0) + circle(50, 44, 5, "#fff", null, 0) + circle(64, 44, 5, "#fff", null, 0), s),
  admin: (s) => svg(`<path d="M50 12 L82 24 L82 52 Q82 76 50 90 Q18 76 18 52 L18 24 Z" fill="${C.purple}"/>` + `<path d="M36 50 L46 60 L66 40" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, s),
  profile: (s) => svg(circle(50, 34, 18, "#c98d4e") + `<path d="M18 84 Q50 50 82 84" fill="${C.green}"/>`, s),
  plus: (s) => svg(circle(50, 50, 30, C.green) + `<path d="M50 32 L50 68 M32 50 L68 50" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`, s),
  send: (s) => svg(`<path d="M14 50 L86 18 L58 86 L48 58 Z" fill="${C.robotBlue}"/>` + `<path d="M48 58 L86 18" stroke="#fff" stroke-width="4"/>`, s),
  refresh: (s) => svg(`<path d="M76 50 A26 26 0 1 1 68 30" stroke="${C.robotBlue}" stroke-width="7" fill="none" stroke-linecap="round"/>` + `<path d="M68 18 L70 34 L54 34" fill="none" stroke="${C.robotBlue}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`, s),
  trophyCup: (s) => ICONS.trophy(s),
  balloon: (s) => svg(`<ellipse cx="50" cy="38" rx="24" ry="28" fill="${C.pink}"/>` + `<path d="M50 66 Q54 74 50 80 Q46 86 50 92" stroke="${C.dark}" stroke-width="3" fill="none"/>` + circle(42, 30, 7, "#ffb3cf", null, 0), s),
  gift: (s) => svg(rect(20, 40, 60, 44, C.purple, 6) + rect(14, 32, 72, 12, C.pink, 5) + rect(44, 32, 12, 52, C.yellow) + `<path d="M50 32 Q38 16 30 26 Q36 34 50 32 Q62 16 70 26 Q64 34 50 32 Z" fill="${C.yellow}"/>`, s),
  medal: (s) => svg(`<path d="M38 14 L50 40 L62 14" stroke="${C.robotBlue}" stroke-width="8" fill="none"/>` + circle(50, 62, 24, C.yellow, C.orange, 3) + `<path d="M50 48 L54 58 L64 58 L56 64 L59 74 L50 68 L41 74 L44 64 L36 58 L46 58 Z" fill="${C.orange}"/>`, s),
  brainPart: (s) => svg(`<path d="M34 28 Q22 30 24 44 Q16 52 26 62 Q26 74 40 74 L60 74 Q74 74 74 62 Q84 52 76 44 Q78 30 64 28 Q50 20 34 28 Z" fill="${C.pink}"/>` + `<path d="M50 24 L50 74" stroke="#d14d84" stroke-width="3"/><path d="M34 42 Q44 44 46 52 M66 40 Q56 44 54 54" stroke="#d14d84" stroke-width="3" fill="none"/>`, s),
};

function sparkleSmall(x: number, y: number) {
  return `<path d="M${x} ${y} l3 6 l6 3 l-6 3 l-3 6 l-3 -6 l-6 -3 l6 -3 Z" fill="${C.yellow}"/>`;
}

/* Composite pictograms used by quiz options (scenario answers). */
const COMPOSITES: Record<string, (s: number) => string> = {
  screenAllDay: (s) => svg(rect(22, 26, 56, 40, C.dark, 8) + rect(27, 31, 46, 30, "#aee1ff", 4) + sad(50, 80, 12) + `<text x="50" y="22" font-size="13" fill="${C.red}" font-weight="bold" text-anchor="middle">ALL DAY!</text>`, s),
  screenBreaks: (s) => svg(rect(22, 24, 40, 30, C.dark, 6) + rect(26, 28, 32, 22, "#aee1ff", 3) + circle(76, 66, 12, C.green, null, 0) + smile(76, 66, 10) + `<path d="M60 70 Q70 60 64 52" stroke="${C.green}" stroke-width="3" fill="none"/>`, s),
  robotThink: (s) => svg(rect(28, 30, 44, 34, C.robotBlue, 8) + eye(42, 44, 5) + eye(58, 44, 5) + `<path d="M64 20 Q78 14 82 28 Q84 38 72 38" stroke="${C.purple}" stroke-width="4" fill="none"/>` + `<text x="76" y="18" font-size="12" fill="${C.purple}" font-weight="bold" text-anchor="middle">?</text>`, s),
  robotCode: (s) => svg(rect(28, 34, 44, 32, C.robotBlue, 8) + eye(42, 48, 5) + eye(58, 48, 5) + `<text x="24" y="30" font-size="18" fill="${C.purple}" font-weight="bold" text-anchor="middle">{ }</text>`, s),
  personal: (s) => svg(rect(26, 20, 48, 34, "#fff", 6, C.robotDark, 3) + `<line x1="34" y1="32" x2="66" y2="32" stroke="#c9d4e0" stroke-width="4"/><line x1="34" y1="42" x2="58" y2="42" stroke="#c9d4e0" stroke-width="4"/>` + lockMini(50, 72), s),
  shout: (s) => svg(rect(26, 24, 48, 30, "#fff", 6, C.robotDark, 3) + `<line x1="34" y1="36" x2="66" y2="36" stroke="#c9d4e0" stroke-width="4"/>` + `<path d="M30 66 Q50 84 70 66" stroke="${C.red}" stroke-width="4" fill="none"/>` + `<text x="50" y="80" font-size="14" fill="${C.red}" font-weight="bold" text-anchor="middle">SHARE!</text>`, s),
  tech: (s) => svg(rect(42, 34, 14, 54, "#a5713b", 6) + rect(22, 18, 46, 22, "#7f8c9b", 6) + `<text x="50" y="12" font-size="12" fill="${C.green}" font-weight="bold" text-anchor="middle">TECHNOLOGY</text>`, s),
  itTech: (s) => svg(rect(24, 30, 52, 40, C.dark, 8) + rect(29, 35, 42, 30, "#aee1ff", 4) + `<text x="50" y="20" font-size="12" fill="${C.orange}" font-weight="bold" text-anchor="middle">IT</text>`, s),
  itInfo: (s) => svg(rect(24, 22, 52, 40, C.dark, 8) + rect(29, 27, 42, 30, "#aee1ff", 4) + heartMini(50, 42) + `<text x="50" y="80" font-size="11" fill="${C.green}" font-weight="bold" text-anchor="middle">INFO</text>`, s),
  itWood: (s) => svg(rect(42, 34, 14, 54, "#a5713b", 6) + rect(22, 18, 46, 22, "#7f8c9b", 6) + rect(64, 64, 24, 20, "#c98d4e", 4), s),
  tellAdult: (s) => svg(circle(34, 34, 14, "#c98d4e") + circle(34, 34, 14, "#c98d4e") + `<path d="M16 78 Q34 52 52 78" fill="${C.green}"/>` + `<path d="M56 44 L78 62" stroke="${C.orange}" stroke-width="5" stroke-linecap="round"/>` + `<text x="72" y="40" font-size="16" font-weight="bold" fill="${C.orange}">!</text>`, s),
  tellStranger: (s) => svg(circle(36, 34, 14, "#5f6b7a") + sad(36, 40, 10) + `<path d="M18 80 Q36 56 54 80" fill="#5f6b7a"/>` + `<path d="M58 40 L82 58" stroke="${C.red}" stroke-width="5" stroke-linecap="round"/>` + `<text x="74" y="36" font-size="14" fill="${C.red}" font-weight="bold" text-anchor="middle">?</text>`, s),
  deviceStore: (s) => svg(rect(30, 14, 40, 60, C.dark, 8) + rect(34, 20, 32, 44, "#aee1ff", 4) + heartMini(50, 42) + `<text x="50" y="88" font-size="11" fill="${C.green}" font-weight="bold" text-anchor="middle">PHOTOS!</text>`, s),
  deviceEat: (s) => svg(rect(30, 20, 40, 52, C.dark, 8) + rect(34, 26, 32, 40, "#aee1ff", 4) + `<path d="M40 82 Q50 70 60 82 Z" fill="${C.red}"/>` + `<text x="50" y="16" font-size="11" fill="${C.red}" font-weight="bold" text-anchor="middle">EAT?</text>`, s),
  peopleCode: (s) => svg(circle(30, 32, 13, "#c98d4e") + `<path d="M14 78 Q30 54 46 78" fill="${C.green}"/>` + `<text x="66" y="60" font-size="18" fill="${C.purple}" font-weight="bold" text-anchor="middle">{ }</text>`, s),
  robotsCode: (s) => svg(rect(26, 34, 40, 30, C.robotBlue, 8) + eye(40, 48, 4) + eye(56, 48, 4) + `<text x="72" y="76" font-size="14" fill="${C.dark}" font-weight="bold" text-anchor="middle">robot?</text>`, s),
  pairDevices: (s) => svg(rect(14, 30, 32, 40, C.dark, 6) + rect(18, 34, 24, 28, "#aee1ff", 3) + rect(56, 20, 26, 44, C.dark, 6) + rect(60, 26, 18, 32, "#aee1ff", 3), s),
  pairNotDevices: (s) => svg(rect(16, 34, 30, 40, "#c98d4e", 6) + circle(66, 52, 16, C.red), s),
  kindYes: (s) => svg(circle(50, 50, 30, C.green) + smile(50, 54, 16) + eye(40, 42, 5) + eye(60, 42, 5), s),
  kindNo: (s) => svg(circle(50, 50, 30, "#9aa3b2") + sad(50, 56, 12) + eye(40, 44, 5) + eye(60, 44, 5) + `<line x1="28" y1="28" x2="72" y2="72" stroke="${C.red}" stroke-width="6" stroke-linecap="round"/>`, s),
  itLong: (s) => svg(rect(12, 38, 76, 26, C.robotBlue, 8) + `<text x="50" y="56" font-size="13" fill="#fff" font-weight="bold" text-anchor="middle">INFORMATION</text>`, s),
  itTea: (s) => svg(`<path d="M30 40 L66 40 L62 68 Q50 76 38 68 Z" fill="#fff" stroke="${C.robotDark}" stroke-width="3"/>` + `<path d="M66 44 Q78 46 74 56 Q72 60 64 58" stroke="${C.robotDark}" stroke-width="3" fill="none"/>` + `<path d="M42 32 Q44 26 40 22 M52 32 Q54 26 50 22" stroke="#c9d4e0" stroke-width="3" fill="none"/>` + `<text x="50" y="88" font-size="11" fill="${C.red}" font-weight="bold" text-anchor="middle">ICE TEA?</text>`, s),
  input: (s) => svg(rect(16, 36, 32, 28, C.robotBlue, 6) + `<path d="M50 50 L64 50" stroke="${C.dark}" stroke-width="5"/><path d="M58 42 L68 50 L58 58" stroke="${C.dark}" stroke-width="5" fill="none"/>`, s),
  output: (s) => svg(rect(52, 36, 32, 28, C.green, 6) + `<path d="M36 50 L48 50" stroke="${C.dark}" stroke-width="5"/><path d="M44 42 L50 50 L44 58" stroke="${C.dark}" stroke-width="5" fill="none"/>`, s),
  ipo3: (s) => ICONS.ipo(s),
  water3: (s) => svg(`<path d="M50 18 Q70 44 62 62 Q50 76 38 62 Q30 44 50 18 Z" fill="#5bc8f5"/>` + circle(56, 48, 5, "#aee1ff", null, 0) + circle(44, 58, 4, "#aee1ff", null, 0), s),
  ictPOS: (s) => svg(rect(24, 30, 52, 34, "#9aa3b2", 6) + rect(30, 36, 28, 20, "#aee1ff", 3) + rect(64, 36, 10, 22, C.dark, 3) + `<line x1="34" y1="64" x2="34" y2="76" stroke="${C.dark}" stroke-width="4"/><line x1="60" y1="64" x2="60" y2="76" stroke="${C.dark}" stroke-width="4"/>` + `<text x="50" y="24" font-size="11" fill="${C.green}" font-weight="bold" text-anchor="middle">SHOP TILL</text>`, s),
  ictToy: (s) => svg(circle(50, 56, 22, C.red) + `<path d="M18 56 A32 32 0 0 1 82 56" fill="#fff" opacity="0.35"/>` + circle(50, 56, 5, "#fff", null, 0), s),
  move: (s) => svg(circle(30, 50, 18, C.dark) + circle(30, 50, 7, "#9aa3b2", null, 0) + `<path d="M52 40 L72 40 M52 50 L76 50 M52 60 L72 60" stroke="${C.robotDark}" stroke-width="5" stroke-linecap="round"/>` + `<path d="M70 34 L80 40 L70 46" fill="${C.robotDark}"/>`, s),
  sleep: (s) => svg(`<path d="M24 62 Q24 40 44 40 Q56 40 60 48 Q76 44 78 58 Q88 62 82 72 L28 72 Q20 70 24 62 Z" fill="#9aa3b2"/>` + `<text x="50" y="30" font-size="16" fill="${C.purple}" font-weight="bold" text-anchor="middle">z Z z</text>`, s),
  msgAB: (s) => svg(rect(20, 36, 26, 26, C.red, 6) + rect(54, 36, 26, 26, C.robotBlue, 6) + text(33, 56, "A", 20, "#fff") + text(67, 56, "B", 20, "#fff"), s),
  msgBA: (s) => svg(rect(20, 36, 26, 26, C.robotBlue, 6) + rect(54, 36, 26, 26, C.red, 6) + text(33, 56, "B", 20, "#fff") + text(67, 56, "A", 20, "#fff"), s),
  pickSym: (s) => svg(circle(28, 44, 12, C.yellow, null, 0) + `<path d="M50 32 L60 56 L40 56 Z" fill="${C.green}"/>` + rect(66, 32, 20, 24, C.pink, 5) + `<text x="50" y="86" font-size="12" fill="${C.dark}" font-weight="bold" text-anchor="middle">symbol = letter</text>`, s),
  singSong: (s) => svg(`<text x="38" y="46" font-size="26" fill="${C.purple}" font-weight="bold">&#9835;</text>` + `<text x="62" y="58" font-size="20" fill="${C.pink}" font-weight="bold">&#9834;</text>` + `<path d="M30 70 Q50 58 70 70" stroke="${C.dark}" stroke-width="4" fill="none"/>`, s),
  oceanDeep: (s) => svg(rect(14, 14, 72, 72, "#276fb8", 12) + `<path d="M30 40 Q40 30 50 40 Q60 50 70 40" stroke="#aee1ff" stroke-width="4" fill="none"/>` + `<path d="M30 58 Q40 48 50 58 Q60 68 70 58" stroke="#aee1ff" stroke-width="4" fill="none"/>` + circle(66, 30, 7, C.orange, null, 0), s),
  pocketDeep: (s) => svg(rect(34, 40, 32, 40, "#7f8c9b", 8) + rect(40, 54, 20, 18, "#6e7a8a", 4) + `<path d="M40 40 Q50 30 60 40" stroke="#6e7a8a" stroke-width="4" fill="none"/>`, s),
  connect: (s) => svg(circle(26, 40, 11, C.robotBlue) + circle(70, 40, 11, C.green) + circle(48, 70, 11, C.orange) + `<line x1="34" y1="44" x2="60" y2="44" stroke="${C.dark}" stroke-width="4"/><line x1="48" y1="50" x2="48" y2="60" stroke="${C.dark}" stroke-width="4"/>`, s),
  eat: (s) => svg(circle(50, 58, 22, "#9aa3b2") + `<path d="M30 50 Q50 30 70 50" stroke="#6e7a8a" stroke-width="5" fill="none"/>` + `<path d="M36 58 Q50 74 64 58" stroke="#6e7a8a" stroke-width="4" fill="none"/>`, s),
  followCode: (s) => svg(rect(28, 30, 44, 36, C.robotBlue, 8) + eye(42, 46, 5) + eye(58, 46, 5) + `<text x="22" y="26" font-size="16" fill="${C.purple}" font-weight="bold" text-anchor="middle">{ }</text>`, s),
  getBored: (s) => svg(rect(28, 30, 44, 36, "#9aa3b2", 8) + sad(50, 52, 12) + eye(42, 44, 5) + eye(58, 44, 5) + `<text x="50" y="24" font-size="14" fill="${C.red}" font-weight="bold" text-anchor="middle">bored</text>`, s),
  learnOnline: (s) => svg(rect(20, 22, 60, 42, C.dark, 8) + rect(25, 27, 50, 32, "#aee1ff", 4) + `<path d="M36 40 Q44 32 52 40 M56 36 L66 46" stroke="${C.robotDark}" stroke-width="4" fill="none"/>` + rect(36, 68, 28, 10, C.green, 4), s),
  learnNever: (s) => svg(rect(20, 22, 60, 42, "#9aa3b2", 8) + rect(25, 27, 50, 32, "#e8ecf1", 4) + `<line x1="24" y1="20" x2="76" y2="68" stroke="${C.red}" stroke-width="6" stroke-linecap="round"/>`, s),
  footprint: (s) => svg(`<ellipse cx="40" cy="42" rx="14" ry="18" fill="${C.purple}"/>` + circle(32, 26, 6, C.purple, null, 0) + circle(44, 24, 6, C.purple, null, 0) + circle(52, 30, 5, C.purple, null, 0) + `<ellipse cx="68" cy="66" rx="10" ry="13" fill="#b28add"/>` + circle(62, 54, 5, "#b28add", null, 0) + circle(72, 52, 5, "#b28add", null, 0), s),
  vanish: (s) => svg(`<text x="50" y="46" font-size="20" fill="#c9d4e0" font-weight="bold" text-anchor="middle">POOF!</text>` + `<path d="M30 62 Q50 52 70 62" stroke="#c9d4e0" stroke-width="4" fill="none"/>` + `<path d="M34 74 Q50 66 66 74" stroke="#e8ecf1" stroke-width="4" fill="none"/>`, s),
  trueOpt: (s) => svg(circle(50, 50, 30, C.green) + `<path d="M34 50 L46 62 L68 40" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>`, s),
  falseOpt: (s) => svg(circle(50, 50, 30, C.red) + `<path d="M38 38 L62 62 M62 38 L38 62" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`, s),
  robotsHelp: (s) => svg(rect(14, 56, 72, 26, "#9aa3b2", 6) + rect(30, 30, 40, 26, C.robotBlue, 7) + eye(42, 42, 4) + eye(58, 42, 4) + `<path d="M24 50 Q50 38 76 50" stroke="${C.orange}" stroke-width="4" fill="none"/>`, s),
  robotsNowhere: (s) => svg(rect(28, 30, 44, 36, "#9aa3b2", 8) + sad(50, 52, 12) + eye(42, 44, 5) + eye(58, 44, 5) + `<line x1="26" y1="24" x2="74" y2="76" stroke="${C.red}" stroke-width="6" stroke-linecap="round"/>`, s),
  techTalk: (s) => svg(rect(30, 14, 40, 60, C.dark, 8) + rect(34, 20, 32, 44, "#aee1ff", 4) + `<path d="M40 34 Q50 26 60 34" stroke="${C.robotDark}" stroke-width="3" fill="none"/>` + `<path d="M40 46 Q50 38 60 46" stroke="${C.robotDark}" stroke-width="3" fill="none"/>` + `<path d="M20 84 Q50 70 80 84" stroke="${C.green}" stroke-width="4" fill="none"/>`, s),
  techNothing: (s) => svg(`<circle cx="50" cy="50" r="30" fill="#9aa3b2"/>` + sad(50, 56, 12) + eye(40, 44, 5) + eye(60, 44, 5), s),
  robotsAssist: (s) => svg(rect(30, 26, 40, 30, C.robotBlue, 8) + eye(42, 40, 4) + eye(58, 40, 4) + `<line x1="50" y1="56" x2="50" y2="72" stroke="${C.robotDark}" stroke-width="8"/>` + `<path d="M28 80 L72 80" stroke="${C.orange}" stroke-width="7" stroke-linecap="round"/>` + circle(24, 56, 8, C.orange, null, 0), s),
  robotsSleep: (s) => svg(rect(28, 36, 44, 32, "#9aa3b2", 8) + sad(50, 56, 12) + eye(42, 48, 5) + eye(58, 48, 5) + `<text x="50" y="26" font-size="14" fill="${C.purple}" font-weight="bold" text-anchor="middle">z Z</text>`, s),
  chassis: (s) => svg(rect(22, 36, 56, 32, C.robotBlue, 10, C.robotDark, 3) + circle(34, 76, 11, C.dark) + circle(66, 76, 11, C.dark) + rect(34, 24, 32, 12, C.robotDark, 4), s),
  wheelPart: (s) => svg(circle(50, 50, 26, C.dark) + circle(50, 50, 10, "#9aa3b2", null, 0) + `<line x1="50" y1="28" x2="50" y2="72" stroke="#5f6b7a" stroke-width="4"/><line x1="28" y1="50" x2="72" y2="50" stroke="#5f6b7a" stroke-width="4"/>`, s),
  brushPart: (s) => ICONS.toolBrush(s),
};
function heartMini(x: number, y: number, s2 = 16, fill = C.pink) {
  return `<path d="M${x} ${y + 8} C${x - 12} ${y - 2} ${x - 8} ${y - 12} ${x} ${y - 4} C${x + 8} ${y - 12} ${x + 12} ${y - 2} ${x} ${y + 8} Z" fill="${fill}"/>`;
}
function lockMini(x: number, y: number) {
  return `<path d="M${x - 7} ${y} L${x - 7} ${y - 4} Q${x - 7} ${y - 10} ${x} ${y - 10} Q${x + 7} ${y - 10} ${x + 7} ${y - 10} L${x + 7} ${y}" stroke="${C.dark}" stroke-width="3.5" fill="none"/>` + `<rect x="${x - 9}" y="${y}" width="18" height="14" rx="3" fill="${C.orange}"/>`;
}
ICONS.lockMini = () => lockMini(50, 50);

export function icon(key: string, size = 80) {
  const fn = ICONS[key] || COMPOSITES[key];
  if (fn) return fn(size);
  // graceful fallback: letter tile
  const label = String(key).replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "?";
  return svg(rect(16, 16, 68, 68, "#c9d4e0", 14) + text(50, 64, label, 34, C.dark), size);
}

export function hasIcon(key: string) {
  return !!(ICONS[key] || COMPOSITES[key]);
}

/* Build-a-Bot assembler: draws a robot from chosen parts. */
export function botSVG(parts: string[], size = 260) {
  const has = (k: string) => parts.includes(k);
  let inner = "";
  // body (always)
  inner += rect(28, 40, 44, 44, has("body") ? C.robotBlue : "#c9d4e0", 12, C.robotDark, 3);
  // battery slot
  if (has("battery")) inner += rect(42, 66, 16, 12, C.green, 3) + `<path d="M50 68 L46 74 L50 74 L48 78 L54 72 L50 72 Z" fill="${C.yellow}"/>`;
  // head + face
  inner += rect(34, 12, 32, 26, C.robotDark, 8);
  inner += `<line x1="50" y1="0" x2="50" y2="12" stroke="${C.robotDark}" stroke-width="4"/>`;
  inner += circle(50, 0, 5, has("brain") ? C.yellow : "#9aa3b2");
  if (has("brain")) inner += rect(42, 20, 16, 10, C.green, 3);
  // sensors: eyes / ears
  if (has("sensorEye")) {
    inner += circle(42, 25, 6, "#5bc8f5", "#fff", 2) + circle(58, 25, 6, "#5bc8f5", "#fff", 2);
  } else {
    inner += eye(42, 25, 5) + eye(58, 25, 5);
  }
  if (has("sensorEar")) inner += circle(30, 25, 6, C.purple, "#fff", 2) + circle(70, 25, 6, C.purple, "#fff", 2);
  // mouth
  inner += smile(50, 33, 10);
  // arms
  if (has("robotArm")) {
    inner += `<line x1="28" y1="50" x2="12" y2="66" stroke="${C.orange}" stroke-width="9" stroke-linecap="round"/>`;
    inner += circle(11, 68, 7, C.red);
    inner += `<line x1="72" y1="50" x2="88" y2="66" stroke="${C.orange}" stroke-width="9" stroke-linecap="round"/>`;
    inner += circle(89, 68, 7, C.red);
    // tools attach to right arm
    if (has("toolBrush")) inner += `<g transform="translate(84,70) scale(0.3)">${ICONS.toolBrush(100)}</g>`;
    if (has("toolPen")) inner += `<g transform="translate(84,70) scale(0.3)">${ICONS.toolPen(100)}</g>`;
    if (has("toolWater")) inner += `<g transform="translate(84,70) scale(0.3)">${ICONS.toolWater(100)}</g>`;
    if (has("toolLight")) inner += `<g transform="translate(84,70) scale(0.3)">${ICONS.toolLight(100)}</g>`;
  }
  // wheels / legs
  if (has("wheels")) {
    inner += circle(38, 92, 9, C.dark) + circle(62, 92, 9, C.dark) + circle(38, 92, 3.5, "#9aa3b2", null, 0) + circle(62, 92, 3.5, "#9aa3b2", null, 0);
  } else {
    inner += rect(36, 84, 10, 14, C.robotDark, 4) + rect(54, 84, 10, 14, C.robotDark, 4);
  }
  // bell on head
  if (has("toolBell")) inner += `<g transform="translate(62,2) scale(0.16)">${ICONS.toolBell(100)}</g>`;
  return svg(inner, size);
}

export { C as COLORS };

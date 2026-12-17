/* Selah Coding and Robotics - shared Robot Maze core engine.
 * Implements CAPS Foundation Phase coding rules:
 *  - Grade R (+G1 T1): slide until obstacle, absolute arrows, no turns, no loops
 *  - Grade 1 T2+: block-by-block absolute arrows; loops only after packing whole code
 *  - Grade 2+: turn left/right cards with forward (heading-based)
 *  - Grade 3: + IF-statement decisions; abbreviations on card labels
 */
import { CARD_TOKENS } from "@/data/caps";
import { sfx } from "@/lib/audio";
import { toast } from "@/lib/toast";

const DIRS: Record<string, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};
const ABS: Record<string, string> = {
  U: "up",
  D: "down",
  L: "left",
  R: "right",
};
const TURNDEG: Record<string, number> = { TL: -90, TR: 90, TA: 180 };

type Token = string;
type ProgramItem = Token | { loop: true; times: number; inner: Token[] };

interface MazeData {
  grid: string[];
  slide?: boolean;
  facing?: string | null;
  tray?: string[];
  loopWand?: boolean;
  maxCards?: number;
  optimal?: number;
  ifRule?: { cond: string; then: string };
  [key: string]: unknown;
}

interface MazeHandlers {
  onWin?: (result: MazeResult) => void;
  onFail?: (() => void) | null;
  fixedProgram?: string[] | null;
  fixedTray?: string[] | null;
  pickMode?: boolean;
}

export interface MazeResult {
  stars: number;
  collected: number;
  total: number;
  cards: number;
}

export interface MazeApi {
  run: () => void;
  cardHTML: (token: string) => string;
  enableCardPick: (fn: (index: number) => void) => void;
  disableCardPick: () => void;
  replaceCard: (index: number, token: string) => void;
  isExecuting: () => boolean;
}

interface GridInfo {
  W: number;
  H: number;
  walls: Set<string>;
  puddles: Set<string>;
  bones: Set<string>;
  goals: Set<string>;
  stars: Set<string>;
  start: { x: number; y: number };
}

function parseGrid(rows: string[]): GridInfo {
  const cells = rows.map((r) => r.trim().split(/\s+/));
  const info: GridInfo = {
    W: cells[0].length,
    H: cells.length,
    walls: new Set(),
    puddles: new Set(),
    bones: new Set(),
    goals: new Set(),
    stars: new Set(),
    start: { x: 0, y: 0 },
  };
  for (let y = 0; y < info.H; y++) {
    for (let x = 0; x < info.W; x++) {
      const c = cells[y][x];
      if (c === "S") info.start = { x, y };
      else if (c === "#") info.walls.add(`${x},${y}`);
      else if (c === "~") info.puddles.add(`${x},${y}`);
      else if (c === "B") info.bones.add(`${x},${y}`);
      else if (c === "H") info.goals.add(`${x},${y}`);
      else if (c === "*") info.stars.add(`${x},${y}`);
    }
  }
  return info;
}

function botSVGSmall(facing: string | null) {
  const rotMap: Record<string, number> = {
    up: 0,
    right: 90,
    down: 180,
    left: 270,
  };
  const rot = facing ? rotMap[facing] : 0;
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><g transform="rotate(${rot} 50 50)">
    <line x1="50" y1="16" x2="50" y2="30" stroke="#2d6da8" stroke-width="4"/>
    <circle cx="50" cy="13" r="5" fill="#ffd23f"/>
    <rect x="26" y="30" width="48" height="36" rx="12" fill="#4ba3e3" stroke="#2d6da8" stroke-width="3"/>
    <path d="M44 40 L56 40" stroke="#2d6da8" stroke-width="4" stroke-linecap="round"/>
    <circle cx="38" cy="46" r="5" fill="#fff"/><circle cx="62" cy="46" r="5" fill="#fff"/>
    <rect x="22" y="48" width="6" height="12" rx="3" fill="#2d6da8"/>
    <rect x="72" y="48" width="6" height="12" rx="3" fill="#2d6da8"/>
    <rect x="36" y="68" width="28" height="12" rx="5" fill="#2d6da8"/>
  </g></svg>`;
}

export function createMaze(
  containerEl: HTMLElement,
  d: MazeData,
  handlers: MazeHandlers = {}
): MazeApi {
  const onWin = handlers.onWin || (() => {});
  const onFail = handlers.onFail || null;
  const fixedProgram = handlers.fixedProgram || null;
  const fixedTray = handlers.fixedTray || d.tray || ["U", "D", "L", "R"];
  const pickMode = !!handlers.pickMode;

  const g = parseGrid(d.grid);
  const slide = !!d.slide;
  const tray = fixedTray;
  const ifRule = d.ifRule || { cond: "blocked", then: "TL" };
  let facing: string | null = d.facing || null;
  let pos = { ...g.start };
  let program: ProgramItem[] = fixedProgram ? [...fixedProgram] : [];
  const collected = new Set<string>();
  let executing = false;
  let solved = false;
  let pickHandler: ((index: number) => void) | null = null;

  containerEl.innerHTML = `
    <div class="mazewrap">
      <div class="mazebox">
        <div class="gridtbl" data-ref="grid"></div>
      </div>
      <div style="flex:1;min-width:280px;max-width:430px;">
        <div class="program" data-ref="prog"></div>
        <div class="tray" data-ref="tray"></div>
        <div class="ctrls">
          ${!pickMode && d.loopWand ? `<button class="wandbtn" data-ref="wand">Magic Loop Wand</button>` : ""}
          <button class="bigbtn green" data-ref="go">GO!</button>
          <button class="iconbtn" data-ref="reset">Retry robot</button>
          ${!fixedProgram ? `<button class="iconbtn" data-ref="clear"><span class="lbl">Clear</span></button>` : ""}
        </div>
      </div>
    </div>
  `;

  const gridEl = containerEl.querySelector<HTMLElement>('[data-ref="grid"]')!;
  const progEl = containerEl.querySelector<HTMLElement>('[data-ref="prog"]')!;
  const trayEl = containerEl.querySelector<HTMLElement>('[data-ref="tray"]')!;
  const goBtn = containerEl.querySelector<HTMLButtonElement>('[data-ref="go"]')!;
  const resetBtn = containerEl.querySelector<HTMLButtonElement>(
    '[data-ref="reset"]'
  )!;
  const clearBtn = containerEl.querySelector<HTMLButtonElement>(
    '[data-ref="clear"]'
  );
  const wandBtn = containerEl.querySelector<HTMLButtonElement>(
    '[data-ref="wand"]'
  );

  gridEl.style.gridTemplateColumns = `repeat(${g.W}, var(--cell, 52px))`;
  for (let y = 0; y < g.H; y++) {
    for (let x = 0; x < g.W; x++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.x = String(x);
      cell.dataset.y = String(y);
      const k = `${x},${y}`;
      if (g.walls.has(k)) cell.classList.add("wall");
      if (g.puddles.has(k)) cell.classList.add("puddle");
      if (g.goals.has(k)) cell.classList.add("goal");
      if (g.stars.has(k)) cell.innerHTML = `<div class="gstar" data-star="${k}"></div>`;
      if (g.bones.has(k)) cell.innerHTML = `<div class="gbone"><span></span></div>`;
      gridEl.appendChild(cell);
    }
  }
  const bot = document.createElement("div");
  bot.className = "bot";
  bot.innerHTML = botSVGSmall(facing || "right");
  gridEl.appendChild(bot);

  function cellAt(x: number, y: number) {
    return gridEl.querySelector<HTMLElement>(
      `.cell[data-x="${x}"][data-y="${y}"]`
    );
  }

  function placeBot(instant = true) {
    const cell = cellAt(pos.x, pos.y);
    if (!cell) return;
    const off = 5;
    if (instant) bot.style.transition = "none";
    bot.style.left = cell.offsetLeft + off + "px";
    bot.style.top = cell.offsetTop + off + "px";
    if (instant)
      requestAnimationFrame(() => {
        bot.style.transition = "";
      });
  }

  /* ---- card visuals ---- */
  function tokenColor(t: string) {
    if (t === "IF") return "#7b4bd6";
    if (["U", "R"].includes(t)) return "#22a06b";
    if (["D", "L"].includes(t)) return "#f59f0a";
    if (t === "F") return "#e8443f";
    if (t === "B") return "#f59f0a";
    if (["TL", "TR", "TA"].includes(t)) return "#7b4bd6";
    if (t === "J") return "#4ba3e3";
    if (t === "P") return "#f06292";
    return "#3a3353";
  }

  function tokenLabel(t: string) {
    const def = CARD_TOKENS[t];
    if (!def) return t;
    if (slide || ["U", "D", "L", "R"].includes(t)) return def.label;
    return def.abbrev || def.label;
  }

  function cardHTML(t: string) {
    const ARROW = `<path d="M50 16 L76 48 L60 48 L60 76 L40 76 L40 48 L24 48 Z" fill="#fff"/>`;
    if (t === "IF")
      return `<div style="font-size:0.6rem;text-align:center;line-height:1.2;font-weight:800;">IF wall<br/>${
        ifRule.then === "TL"
          ? "turn LEFT"
          : ifRule.then === "TR"
            ? "turn RIGHT"
            : "turn around"
      }</div>`;
    if (t === "P")
      return `<div style="font-size:0.6rem;text-align:center;line-height:1.2;font-weight:800;">PICK<br/>UP</div>`;
    if (t === "J")
      return `<div style="font-size:0.6rem;text-align:center;line-height:1.2;font-weight:800;">JUMP!</div>`;
    if (t === "U" || t === "F")
      return `<svg viewBox="0 0 100 100">${ARROW}</svg>`;
    if (t === "D" || t === "B")
      return `<svg viewBox="0 0 100 100">${ARROW.replace(
        `<path d="M50 16 L76 48 L60 48 L60 76 L40 76 L40 48 L24 48 Z" fill="#fff"/>`,
        `<path d="M50 16 L76 48 L60 48 L60 76 L40 76 L40 48 L24 48 Z" fill="#fff" transform="rotate(180 50 50)"/>`
      )}</svg>`;
    if (t === "L")
      return `<svg viewBox="0 0 100 100"><path d="M50 16 L76 48 L60 48 L60 76 L40 76 L40 48 L24 48 Z" fill="#fff" transform="rotate(270 50 50)"/></svg>`;
    if (t === "R")
      return `<svg viewBox="0 0 100 100"><path d="M50 16 L76 48 L60 48 L60 76 L40 76 L40 48 L24 48 Z" fill="#fff" transform="rotate(90 50 50)"/></svg>`;
    if (t === "TL")
      return `<svg viewBox="0 0 100 100"><path d="M50 22 L64 44 L56 44 L56 72 L44 72 L44 44 L36 44 Z" fill="#fff"/><path d="M50 22 Q28 30 28 54" stroke="#fff" stroke-width="6" fill="none" stroke-dasharray="5 7"/></svg>`;
    if (t === "TR")
      return `<svg viewBox="0 0 100 100"><path d="M50 22 L36 44 L44 44 L44 72 L56 72 L56 44 L64 44 Z" fill="#fff"/><path d="M50 22 Q72 30 72 54" stroke="#fff" stroke-width="6" fill="none" stroke-dasharray="5 7"/></svg>`;
    if (t === "TA")
      return `<svg viewBox="0 0 100 100"><path d="M50 20 L36 42 L44 42 L44 70 L56 70 L56 42 L64 42 Z" fill="#fff" transform="rotate(180 50 50)"/><path d="M26 54 Q50 10 74 54" stroke="#fff" stroke-width="6" fill="none" stroke-dasharray="5 7"/></svg>`;
    return `<svg viewBox="0 0 100 100">${ARROW}</svg>`;
  }

  /* ---- program strip ---- */
  function renderProgram() {
    progEl.innerHTML = "";
    if (!program.length) {
      progEl.innerHTML = `<span class="emptyhint">Tap cards below to pack your code!</span>`;
      return;
    }
    program.forEach((item, i) => {
      const el = document.createElement("button");
      el.className = "pcard";
      el.dataset.idx = String(i);
      if (typeof item !== "string" && item.loop) {
        el.style.background = "linear-gradient(135deg,#7b4bd6,#f06292)";
        const innerHtml = item.inner
          .map(
            (t) =>
              `<span class="pcard" style="background:${tokenColor(
                t
              )};width:40px;height:40px;">${cardHTML(t)}</span>`
          )
          .join("");
        el.classList.add("loopblock");
        el.innerHTML = `<div class="inner">${innerHtml}<span class="times">x${item.times}</span></div>`;
        el.title = "Loop: repeats the cards inside";
      } else {
        const token = item as string;
        el.style.background = tokenColor(token);
        el.innerHTML =
          cardHTML(token) + `<span class="plbl">${tokenLabel(token)}</span>`;
      }
      el.addEventListener("click", () => {
        if (executing) return;
        if (pickHandler) {
          pickHandler(i);
          return;
        }
        sfx.tap();
        program.splice(i, 1);
        renderProgram();
      });
      progEl.appendChild(el);
    });
  }

  /* ---- tray ---- */
  function renderTray() {
    trayEl.innerHTML = "";
    for (const t of tray) {
      const b = document.createElement("button");
      b.className = "tcard" + (t === "IF" ? " ifcard" : "");
      b.style.background = tokenColor(t);
      b.innerHTML = cardHTML(t) + `<span class="tlbl">${tokenLabel(t)}</span>`;
      b.addEventListener("click", () => {
        if (executing || solved) return;
        if (program.length >= (d.maxCards || 12)) {
          progEl.style.animation = "shake 0.35s";
          setTimeout(() => {
            progEl.style.animation = "";
          }, 400);
          return;
        }
        sfx.tap();
        program.push(t);
        renderProgram();
      });
      trayEl.appendChild(b);
    }
  }

  /* ---- execution ---- */
  const wait = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms));

  function blockedCell(x: number, y: number) {
    if (x < 0 || y < 0 || x >= g.W || y >= g.H) return true;
    const k = `${x},${y}`;
    return g.walls.has(k) || g.puddles.has(k);
  }

  function collectAt(x: number, y: number) {
    const k = `${x},${y}`;
    if (g.stars.has(k) && !collected.has(k)) {
      collected.add(k);
      sfx.collect();
      const el = gridEl.querySelector(`[data-star="${k}"]`);
      if (el) el.remove();
    }
    if (g.bones.has(k)) {
      const el = cellAt(x, y)?.querySelector(".gbone");
      if (el) el.remove();
    }
  }

  function applyTurn(f: string, deg: number) {
    const order = ["up", "right", "down", "left"];
    let i = order.indexOf(f);
    i = (i + ((deg / 90) % 4) + 4) % 4;
    return order[i];
  }

  async function doStep(t: string) {
    if (t === "IF") {
      const [dx, dy] = DIRS[facing || "right"];
      if (blockedCell(pos.x + dx, pos.y + dy)) {
        sfx.turn();
        if (ifRule.then === "TL") facing = applyTurn(facing || "right", -90);
        else if (ifRule.then === "TR")
          facing = applyTurn(facing || "right", 90);
        else facing = applyTurn(facing || "right", 180);
        bot.innerHTML = botSVGSmall(facing);
        await wait(440);
      }
      return;
    }
    if (TURNDEG[t] !== undefined) {
      sfx.turn();
      facing = applyTurn(facing || "right", TURNDEG[t]);
      bot.innerHTML = botSVGSmall(facing);
      await wait(440);
      return;
    }
    if (t === "J") {
      const [dx, dy] = DIRS[facing || "right"];
      if (
        g.puddles.has(`${pos.x + dx},${pos.y + dy}`) &&
        !blockedCell(pos.x + 2 * dx, pos.y + 2 * dy)
      ) {
        sfx.whoosh();
        pos = { x: pos.x + 2 * dx, y: pos.y + 2 * dy };
        placeBot(false);
        collectAt(pos.x, pos.y);
        await wait(320);
      } else {
        sfx.bump();
        await wait(280);
      }
      return;
    }
    if (t === "P") {
      if (g.bones.has(`${pos.x},${pos.y}`)) {
        sfx.collect();
        const el = cellAt(pos.x, pos.y)?.querySelector(".gbone");
        if (el) el.remove();
        await wait(300);
      } else {
        sfx.tap();
        await wait(200);
      }
      return;
    }
    let dx = 0;
    let dy = 0;
    if (ABS[t]) [dx, dy] = DIRS[ABS[t]];
    else if (t === "F" || t === "B") {
      const v = DIRS[facing || "right"];
      dx = t === "B" ? -v[0] : v[0];
      dy = t === "B" ? -v[1] : v[1];
    } else return;

    if (slide) {
      let moved = false;
      while (!blockedCell(pos.x + dx, pos.y + dy)) {
        pos = { x: pos.x + dx, y: pos.y + dy };
        moved = true;
        collectAt(pos.x, pos.y);
        placeBot(false);
        sfx.step();
        await wait(150);
        if (g.goals.has(`${pos.x},${pos.y}`)) break;
      }
      if (!moved) sfx.bump();
      await wait(160);
    } else {
      if (blockedCell(pos.x + dx, pos.y + dy)) {
        sfx.bump();
        bot.style.animation = "shake 0.3s";
        setTimeout(() => {
          bot.style.animation = "";
        }, 350);
        await wait(300);
        return;
      }
      pos = { x: pos.x + dx, y: pos.y + dy };
      placeBot(false);
      sfx.step();
      collectAt(pos.x, pos.y);
      await wait(300);
    }
  }

  async function resetRobot() {
    pos = { ...g.start };
    collected.clear();
    facing = d.facing || null;
    bot.innerHTML = botSVGSmall(facing || "right");
    gridEl.querySelectorAll(".gstar").forEach((el) => el.remove());
    gridEl.querySelectorAll(".gbone").forEach((el) => el.remove());
    for (const k of g.stars) {
      const [x, y] = k.split(",").map(Number);
      const cell = cellAt(x, y);
      if (cell) cell.innerHTML = `<div class="gstar" data-star="${k}"></div>`;
    }
    for (const k of g.bones) {
      const [x, y] = k.split(",").map(Number);
      const cell = cellAt(x, y);
      if (cell) cell.innerHTML = `<div class="gbone"><span></span></div>`;
    }
    placeBot(true);
    collectAt(pos.x, pos.y);
  }

  async function run() {
    if (executing || solved || !program.length) return;
    executing = true;
    goBtn.disabled = true;
    await resetRobot();
    await wait(350);

    const seq: { t: string; ref: ProgramItem }[] = [];
    for (const item of program) {
      if (typeof item !== "string" && item.loop) {
        for (let i = 0; i < item.times; i++)
          for (const t of item.inner) seq.push({ t, ref: item });
      } else seq.push({ t: item as string, ref: item });
    }
    let reachedGoal = false;
    for (let i = 0; i < seq.length; i++) {
      const topIdx = program.indexOf(seq[i].ref);
      const cardEl = progEl.querySelector<HTMLElement>(
        `.pcard[data-idx="${topIdx}"]`
      );
      if (cardEl) cardEl.classList.add("active");
      await doStep(seq[i].t);
      if (cardEl) cardEl.classList.remove("active");
      if (g.goals.has(`${pos.x},${pos.y}`)) {
        reachedGoal = true;
        break;
      }
    }
    executing = false;
    goBtn.disabled = false;
    if (reachedGoal) {
      solved = true;
      const allStars = collected.size >= g.stars.size;
      const cardCount = program.length;
      let stars = 1;
      if (allStars && cardCount <= (d.optimal || 99)) stars = 3;
      else if (allStars) stars = 2;
      sfx.great();
      onWin({
        stars,
        collected: collected.size,
        total: g.stars.size,
        cards: cardCount,
      });
    } else {
      sfx.oops();
      if (onFail) onFail();
      else
        toast(
          "Robo did not reach the house. Look at the map and try again!"
        );
    }
  }

  /* ---- magic loop wand (Grade 1 T2+ : loops AFTER packing whole code) ---- */
  function magicWand() {
    if (executing || solved) return;
    let bestStart = -1;
    let bestLen = 0;
    let curStart = -1;
    let curLen = 0;
    let prev: string | null = null;
    program.forEach((item, i) => {
      if (typeof item === "string" && item === prev) {
        curLen++;
      } else {
        curStart = i;
        curLen = 1;
      }
      prev = typeof item === "string" ? item : null;
      if (curLen > bestLen) {
        bestLen = curLen;
        bestStart = curStart;
      }
    });
    if (bestLen < 2) {
      toast(
        "Pack 2 or more of the SAME card next to each other, then tap the wand!"
      );
      return;
    }
    sfx.whoosh();
    const inner = program.splice(bestStart, bestLen) as string[];
    program.splice(bestStart, 0, { loop: true, times: bestLen, inner });
    renderProgram();
    toast(`Whoosh! ${bestLen} cards became 1 loop block!`);
  }

  goBtn.addEventListener("click", () => {
    void run();
  });
  resetBtn.addEventListener("click", () => {
    if (executing) return;
    void resetRobot();
    sfx.tap();
  });
  if (clearBtn)
    clearBtn.addEventListener("click", () => {
      if (executing) return;
      program = [];
      solved = false;
      renderProgram();
      sfx.tap();
    });
  if (wandBtn) wandBtn.addEventListener("click", magicWand);

  renderTray();
  renderProgram();
  requestAnimationFrame(() => placeBot(true));

  /* public API (used by Bug Hunter) */
  return {
    run: () => {
      void run();
    },
    cardHTML: (t: string) => cardHTML(t),
    enableCardPick(fn) {
      pickHandler = fn;
    },
    disableCardPick() {
      pickHandler = null;
    },
    replaceCard(idx, token) {
      program[idx] = token;
      renderProgram();
      sfx.good();
    },
    isExecuting: () => executing,
  };
}

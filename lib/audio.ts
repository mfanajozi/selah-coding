/* Selah Coding and Robotics - audio: tap-to-hear narration (Web Speech API) + fun synth sounds. */

let muted = false;
try {
  muted = localStorage.getItem("selah_muted") === "1";
} catch {
  // Ignore storage access errors (private mode / SSR).
}

let audioCtx: AudioContext | null = null;

function ctx(): AudioContext | null {
  if (!audioCtx) {
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      audioCtx = Ctor ? new Ctor() : null;
    } catch {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType = "sine",
  vol = 0.15,
  delay = 0
) {
  const ac = ctx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  tap() {
    tone(520, 0.08, "triangle", 0.12);
  },
  good() {
    tone(523, 0.12, "sine", 0.16);
    tone(659, 0.12, "sine", 0.16, 0.1);
    tone(784, 0.2, "sine", 0.16, 0.2);
  },
  great() {
    tone(523, 0.1, "sine", 0.16);
    tone(659, 0.1, "sine", 0.16, 0.08);
    tone(784, 0.1, "sine", 0.16, 0.16);
    tone(1047, 0.28, "sine", 0.18, 0.24);
  },
  oops() {
    tone(220, 0.18, "sawtooth", 0.1);
    tone(180, 0.22, "sawtooth", 0.1, 0.12);
  },
  step() {
    tone(340, 0.05, "square", 0.06);
  },
  bump() {
    tone(140, 0.15, "square", 0.12);
  },
  collect() {
    tone(880, 0.09, "sine", 0.14);
    tone(1175, 0.12, "sine", 0.14, 0.07);
  },
  turn() {
    tone(440, 0.06, "triangle", 0.08);
  },
  whoosh() {
    tone(300, 0.16, "triangle", 0.08);
    tone(480, 0.14, "triangle", 0.06, 0.06);
  },
  levelUp() {
    [523, 659, 784, 1047, 1319].forEach((f, i) =>
      tone(f, 0.16, "sine", 0.16, i * 0.1)
    );
  },
};

/* Speech narration */
let voices: SpeechSynthesisVoice[] = [];

function loadVoices() {
  try {
    voices = window.speechSynthesis ? speechSynthesis.getVoices() : [];
  } catch {
    voices = [];
  }
}

if (typeof window !== "undefined" && window.speechSynthesis) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}

function pickVoice(): SpeechSynthesisVoice | null {
  if (!voices.length) loadVoices();
  const en = voices.filter((v) => /^en(-|_)?/i.test(v.lang));
  // Prefer a friendly female/child-ish English voice if present.
  const pref = en.find((v) =>
    /female|samantha|karen|zira|google uk english female|google us english/i.test(
      v.name
    )
  );
  return pref || en[0] || voices[0] || null;
}

export function speak(
  text: string,
  { rate = 0.92, pitch = 1.15 }: { rate?: number; pitch?: number } = {}
) {
  if (muted || !window.speechSynthesis || !text) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) u.voice = v;
    u.lang = v ? v.lang : "en-ZA";
    u.rate = rate;
    u.pitch = pitch;
    speechSynthesis.speak(u);
  } catch {
    // Speech is a progressive enhancement.
  }
}

export function stopSpeaking() {
  try {
    if (window.speechSynthesis) speechSynthesis.cancel();
  } catch {
    // Ignore.
  }
}

export function isMuted() {
  return muted;
}

export function setMuted(m: boolean) {
  muted = m;
  try {
    localStorage.setItem("selah_muted", m ? "1" : "0");
    if (m) stopSpeaking();
  } catch {
    // Ignore.
  }
}

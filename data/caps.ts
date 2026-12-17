/* Selah Coding and Robotics - CAPS Foundation Phase Coding & Robotics framework data.
 * Source: DBE CAPS Coding and Robotics (Foundation Phase) & DBE FP Training Manual 2025.
 * Strands and weighting (Grade R-2: 60 min/week; Grade 3: 120 min/week):
 *   Patterns 15% | Coding 50% | Robotics 30% | Digital Concepts 5%
 */

import type { Competency, MasteryRung, Strand, StrandKey } from "@/lib/types";

export const STRANDS: Record<StrandKey, Strand> = {
  patterns: {
    key: "patterns",
    name: "Patterns",
    kidName: "Pattern Party",
    weight: "15%",
    color: "#22a06b",
    colorSoft: "#d9f3e5",
    icon: "pattern",
    blurb: "Find, copy, extend and make patterns.",
  },
  coding: {
    key: "coding",
    name: "Coding",
    kidName: "Coding Blocks",
    weight: "50%",
    color: "#e8443f",
    colorSoft: "#fde3e1",
    icon: "code",
    blurb: "Give step-by-step instructions to solve problems.",
  },
  robotics: {
    key: "robotics",
    name: "Robotics",
    kidName: "Robot World",
    weight: "30%",
    color: "#7b4bd6",
    colorSoft: "#ece4fb",
    icon: "robot",
    blurb: "Learn what robots are and make them move.",
  },
  digital: {
    key: "digital",
    name: "Digital Concepts",
    kidName: "Smart Screens",
    weight: "5%",
    color: "#f59f0a",
    colorSoft: "#fef0d7",
    icon: "digital",
    blurb: "Be safe and smart in the digital world.",
  },
};

/* CAPS competencies with kid-friendly names for the child UI + formal text for teachers. */
export const COMPETENCIES: Record<string, Competency> = {
  C1: { strand: "coding", formal: "Apply computational thinking skills to develop a set of logical instructions to solve a problem", kid: "Think-it-through: break a problem into small steps", icon: "bulb" },
  C2: { strand: "coding", formal: "Present a simple coding solution using symbolic or written statements representing sequences of commands, single repetition, and conditional constructs", kid: "Pack out a code to solve a problem", icon: "cards" },
  C3: { strand: "coding", formal: "Interpret and execute a given symbolic or written set of commands", kid: "Read code and act it out", icon: "play" },
  C4: { strand: "coding", formal: "Debug a given symbolic or written set of instructions", kid: "Bug hunter: find and fix the mistake", icon: "bug" },
  C5: { strand: "coding", formal: "Evaluate a given solution towards potential improvement", kid: "Make my code shorter and better", icon: "sparkle" },
  C6: { strand: "patterns", formal: "Recognise and interpret patterns in symbolic sets of data or visualisations", kid: "Pattern spotter: say what comes next", icon: "pattern" },
  C7: { strand: "patterns", formal: "Create or complete a pattern to represent a data set", kid: "Pattern maker: finish and build patterns", icon: "blocks" },
  R1: { strand: "robotics", formal: "Explain what a robot is in simple terms", kid: "Say what a robot is", icon: "robot" },
  R2: { strand: "robotics", formal: "Identify different types of robots", kid: "Spot robots and non-robots", icon: "robotTypes" },
  R3: { strand: "robotics", formal: "Outline the different components of a robot", kid: "Name the parts of a robot", icon: "gear" },
  R4: { strand: "robotics", formal: "Present an understanding of how robots affect the world", kid: "Tell how robots help people", icon: "globe" },
  R5: { strand: "robotics", formal: "Design a simple artefact based on a set of design specifications", kid: "Design and build my own robot", icon: "wrench" },
  R6: { strand: "robotics", formal: "Mimic the operations of a robot", kid: "Be a robot: follow the code", icon: "mimic" },
  R7: { strand: "robotics", formal: "Create, test, and execute a set of robotic instructions", kid: "Code a robot and test it", icon: "codeRobot" },
  D1: { strand: "digital", formal: "Outline the concept of technology and purpose of information technology (IT)", kid: "Know technology and IT around me", icon: "hammer" },
  D2: { strand: "digital", formal: "Recognise that he or she is living as a citizen in a digital world", kid: "Be safe and kind on screens", icon: "shield" },
  D3: { strand: "digital", formal: "Demonstrate an understanding of the concept of a computing device", kid: "Know what a computing device is", icon: "device" },
  D4: { strand: "digital", formal: "Identify the common uses of ICT in the real world", kid: "See where we use ICT", icon: "ict" },
  D5: { strand: "digital", formal: "Differentiate between the components of an ICT system", kid: "Name the parts of an ICT system", icon: "network" },
  D6: { strand: "digital", formal: "Explain how the adaptation of technology impacted the world we work and live in", kid: "Tell how technology changed our lives", icon: "impact" },
  D7: { strand: "digital", formal: "Present a basic understanding of the concept of input, processing and output", kid: "Input - Process - Output magic", icon: "ipo" },
  D8: { strand: "digital", formal: "Interpret a pattern to represent or communicate a message or image", kid: "Decode secret symbol messages", icon: "decode" },
  D9: { strand: "digital", formal: "Create a pattern to represent or communicate a message or image", kid: "Encode my own secret message", icon: "encode" },
};

/* Mastery ladder fed by stars across the grade worlds. */
export const MASTERY_LADDER: MasteryRung[] = [
  { key: "novice", name: "Novice", kid: "Curious Cub", minPct: 0, icon: "cub", color: "#4ba3e3", desc: "Just starting the journey" },
  { key: "explorer", name: "Explorer", kid: "Code Explorer", minPct: 0.25, icon: "compass", color: "#22a06b", desc: "25% of all stars" },
  { key: "builder", name: "Builder", kid: "Robot Builder", minPct: 0.5, icon: "wrench", color: "#f59f0a", desc: "50% of all stars" },
  { key: "master", name: "Robo Master", kid: "Robo Master", minPct: 0.8, icon: "trophy", color: "#e8443f", desc: "80% of all stars" },
];

export function masteryLevelFor(stars: number, maxStars: number): MasteryRung {
  const pct = maxStars > 0 ? stars / maxStars : 0;
  let lvl = MASTERY_LADDER[0];
  for (const l of MASTERY_LADDER) if (pct >= l.minPct) lvl = l;
  return lvl;
}

/* Card tokens used by the maze engine, per grade rule set. */
export const CARD_TOKENS: Record<string, { label: string; abbrev?: string; arrow: string; kind: string }> = {
  // Absolute direction arrows (Grade R & Grade 1; turns implied by arrow direction)
  U: { label: "Up", arrow: "up", kind: "absolute" },
  D: { label: "Down", arrow: "down", kind: "absolute" },
  L: { label: "Left", arrow: "left", kind: "absolute" },
  R: { label: "Right", arrow: "right", kind: "absolute" },
  // Relative moves + turns (Grade 2+; heading-based)
  F: { label: "Forward", abbrev: "Fwd", arrow: "fwd", kind: "relative" },
  B: { label: "Back", abbrev: "Bak", arrow: "back", kind: "relative" },
  TL: { label: "Turn Left", abbrev: "TL", arrow: "turnL", kind: "turn" },
  TR: { label: "Turn Right", abbrev: "TR", arrow: "turnR", kind: "turn" },
  TA: { label: "Turn Around", abbrev: "TA", arrow: "turnA", kind: "turn" },
  // Extra instructions as required by the problem (Grade 1+)
  J: { label: "Jump", abbrev: "Jmp", arrow: "jump", kind: "action" },
  P: { label: "Pick Up", abbrev: "PkUp", arrow: "pickup", kind: "action" },
};

import type { Skill } from "../types";

export const skills: Skill[] = [
  {
    id: "equip-assembly",
    title: "Equipment assembly & pre-dive safety check",
    category: "Confined Water",
    description: "Set up your gear and complete a full BWRAF check with your buddy.",
  },
  {
    id: "mask-clear",
    title: "Mask removal, replacement & clearing",
    category: "Confined Water",
    description: "Remove, replace, and clear a fully flooded mask underwater.",
  },
  {
    id: "reg-recovery",
    title: "Regulator recovery & clearing",
    category: "Confined Water",
    description: "Recover a displaced regulator and clear it before breathing normally.",
  },
  {
    id: "air-sharing",
    title: "Alternate air source use",
    category: "Confined Water",
    description: "Share air with a buddy using a primary and alternate second stage.",
  },
  {
    id: "hover",
    title: "Neutral buoyancy hover",
    category: "Confined Water",
    description: "Hold a stationary mid-water hover using breath control alone.",
  },
  {
    id: "cesa",
    title: "Controlled Emergency Swimming Ascent (CESA)",
    category: "Confined Water",
    description: "Simulate an out-of-air ascent while exhaling continuously.",
  },
  {
    id: "navigation",
    title: "Underwater navigation",
    category: "Open Water",
    description: "Navigate a square or triangular pattern using a compass.",
  },
  {
    id: "open-water-dive-1",
    title: "Open water training dive 1",
    category: "Open Water",
    description: "Complete your first supervised open water dive.",
  },
  {
    id: "open-water-dive-2",
    title: "Open water training dive 2",
    category: "Open Water",
    description: "Complete your second supervised open water dive.",
  },
  {
    id: "open-water-dive-3",
    title: "Open water training dive 3",
    category: "Open Water",
    description: "Complete your third supervised open water dive.",
  },
  {
    id: "open-water-dive-4",
    title: "Open water training dive 4",
    category: "Open Water",
    description: "Complete your fourth supervised open water dive.",
  },
  {
    id: "swim-test",
    title: "200m/yard continuous swim",
    category: "Fitness",
    description: "Swim 200 metres (or 300m snorkeling) without stopping, any style.",
  },
  {
    id: "float-test",
    title: "10-minute float or tread",
    category: "Fitness",
    description: "Float or tread water for 10 minutes without support.",
  },
];

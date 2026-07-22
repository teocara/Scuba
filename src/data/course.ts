import type { Module } from "../types";

export const modules: Module[] = [
  {
    id: "physics-physiology",
    title: "Diving Physics & Physiology",
    emoji: "🌊",
    summary: "How pressure, gas, and your body behave underwater.",
    lessons: [
      {
        id: "pressure",
        title: "Pressure Underwater",
        paragraphs: [
          "At the surface, you're under 1 atmosphere (atm) of pressure from the air above you. Water is much denser than air, so pressure builds fast as you descend: every 10 metres (33 feet) of seawater adds another full atmosphere.",
          "At 10m you're under 2 atm, at 20m you're under 3 atm, and so on. This matters because gas volume and pressure are inversely related (Boyle's Law) — as pressure increases, gas compresses into a smaller volume, and as pressure decreases on ascent, it expands again.",
        ],
      },
      {
        id: "equalizing",
        title: "Air Spaces and Equalization",
        paragraphs: [
          "Your body has air-filled spaces — ears, sinuses, and the mask you're wearing — that compress as pressure increases with depth. If you don't equalize, this can cause pain or injury (a 'squeeze').",
          "Equalize early and often on descent, before you feel pressure or pain: pinch your nose and gently blow, swallow, or wiggle your jaw. Never force it, and never dive with a cold or blocked sinuses.",
        ],
      },
      {
        id: "nitrogen",
        title: "Nitrogen and Decompression Sickness",
        paragraphs: [
          "The air you breathe is about 78% nitrogen. Under pressure, your body absorbs more nitrogen than it does at the surface, dissolving it into your tissues and blood.",
          "If you ascend too quickly, that dissolved nitrogen can form bubbles in your body — this is decompression sickness ('the bends'). Ascending slowly and respecting no-decompression limits gives nitrogen time to leave your body safely through normal breathing.",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        question: "Approximately how much pressure are you under at 10 metres (33 ft) depth in seawater?",
        options: ["1 atm", "2 atm", "3 atm", "4 atm"],
        correctIndex: 1,
      },
      {
        id: "q2",
        question: "Why must divers equalize their ears and mask on descent?",
        options: [
          "To look for their buddy",
          "Air spaces compress as pressure increases with depth",
          "To clear condensation",
          "It's not actually necessary",
        ],
        correctIndex: 1,
      },
      {
        id: "q3",
        question: "Which gas, absorbed under pressure, can cause decompression sickness if a diver ascends too fast?",
        options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Helium"],
        correctIndex: 2,
      },
      {
        id: "q4",
        question: "Boyle's Law: as pressure on a gas increases, its volume...",
        options: ["Increases", "Decreases", "Stays the same", "Becomes liquid"],
        correctIndex: 1,
      },
      {
        id: "q5",
        question: "The most common cause of a lung over-expansion injury is:",
        options: [
          "Breathing too fast",
          "Holding your breath while ascending",
          "Diving in cold water",
          "Using too much weight",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: "equipment",
    title: "Dive Equipment",
    emoji: "🤿",
    summary: "Your gear, what it does, and how to check it.",
    lessons: [
      {
        id: "bcd-weights",
        title: "BCD & Weight Systems",
        paragraphs: [
          "Your Buoyancy Control Device (BCD) is an inflatable vest that lets you adjust buoyancy by adding or releasing air — fine control underwater, positive floatation at the surface.",
          "Weights offset the buoyancy of your body, wetsuit, and gear so you can descend and stay neutrally buoyant. Weighting is personal — too little and you can't descend or stay down; too much and you'll struggle with buoyancy and waste air.",
        ],
      },
      {
        id: "regulator",
        title: "Regulator & Air Supply",
        paragraphs: [
          "Your regulator's first stage reduces high tank pressure down to a safer intermediate pressure. The second stage (mouthpiece) delivers air to you on demand, matched to ambient pressure so it feels natural to breathe.",
          "Most regulators include an alternate second stage ('octopus') for sharing air with a buddy in an emergency, and a submersible pressure gauge (SPG) so you always know how much air remains.",
        ],
      },
      {
        id: "exposure",
        title: "Mask, Fins & Exposure Protection",
        paragraphs: [
          "A well-fitting mask, fins suited to your conditions, and the right exposure suit (wetsuit, semi-dry, or drysuit) round out your basic kit. A wetsuit works by trapping a thin layer of water that your body warms — fit matters more than thickness alone.",
          "Before every dive, run through a full pre-dive safety check with your buddy: BCD, weights, releases, air, and final okay (often remembered as 'BWRAF').",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        question: "What does BCD stand for?",
        options: [
          "Basic Compressed Device",
          "Buoyancy Control Device",
          "Breathing Control Depth",
          "Backup Compressed Diver",
        ],
        correctIndex: 1,
      },
      {
        id: "q2",
        question: "What is the main job of a regulator's first stage?",
        options: [
          "Deliver air directly to your mouth",
          "Reduce tank pressure to a safer intermediate pressure",
          "Track your remaining air",
          "Inflate your BCD",
        ],
        correctIndex: 1,
      },
      {
        id: "q3",
        question: "What should you and your buddy do before every dive?",
        options: [
          "Skip straight into the water to save time",
          "A full pre-dive safety check of each other's gear",
          "Only check your own gear",
          "Only check air pressure",
        ],
        correctIndex: 1,
      },
      {
        id: "q4",
        question: "How does a wetsuit keep you warm?",
        options: [
          "It keeps you completely dry",
          "It heats water electrically",
          "It traps a thin layer of water that your body warms",
          "It doesn't provide any warmth",
        ],
        correctIndex: 2,
      },
      {
        id: "q5",
        question: "What tells you how much air remains in your tank?",
        options: ["Your dive computer's depth reading", "The submersible pressure gauge (SPG)", "Your BCD inflator", "Your compass"],
        correctIndex: 1,
      },
    ],
  },
  {
    id: "dive-planning",
    title: "Dive Planning & Dive Tables",
    emoji: "📋",
    summary: "No-decompression limits, tables, computers, and repetitive dives.",
    lessons: [
      {
        id: "ndl",
        title: "No-Decompression Limits",
        paragraphs: [
          "A no-decompression limit (NDL) is the maximum time you can spend at a given depth and still ascend directly to the surface (with a safety stop) without required decompression stops.",
          "Deeper dives have shorter NDLs, because your body absorbs nitrogen faster under greater pressure. Staying within your NDL, tracked by a table or dive computer, is central to avoiding decompression sickness.",
        ],
      },
      {
        id: "tables-computers",
        title: "Using Tables & Dive Computers",
        paragraphs: [
          "Dive tables let you plan bottom time and required surface intervals by hand, using your planned depth and time. Dive computers do the same calculation continuously and in real time, adjusting as your actual depth and time change.",
          "Whichever you use, always plan before you dive, and always dive conservatively — end a dive with margin left in your no-decompression limit, not right at the edge of it.",
        ],
      },
      {
        id: "repetitive",
        title: "Repetitive Dives & Surface Intervals",
        paragraphs: [
          "Nitrogen doesn't fully leave your body the moment you surface — some 'residual nitrogen' remains. A surface interval is the time between dives that lets this excess nitrogen off-gas before your next dive.",
          "Because of this residual nitrogen, repetitive dives should generally be planned deepest-first, then progressively shallower, with adequate surface intervals in between.",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        question: "What is a 'no-decompression limit'?",
        options: [
          "The maximum depth you're certified for",
          "The max time at a depth before decompression stops are required",
          "The amount of air left in your tank",
          "How long you can hold your breath",
        ],
        correctIndex: 1,
      },
      {
        id: "q2",
        question: "Compared to shallower dives, deeper dives generally allow:",
        options: ["More bottom time", "Less bottom time", "The same bottom time", "Unlimited bottom time"],
        correctIndex: 1,
      },
      {
        id: "q3",
        question: "What is a 'safety stop'?",
        options: [
          "A required stop to check your buddy's gear",
          "A precautionary stop, typically 3-5 minutes around 5m",
          "A stop only needed on night dives",
          "The same thing as a decompression stop",
        ],
        correctIndex: 1,
      },
      {
        id: "q4",
        question: "A surface interval mainly gives your body time to:",
        options: [
          "Warm back up",
          "Off-gas residual nitrogen from the previous dive",
          "Refill your tank",
          "Rest your legs",
        ],
        correctIndex: 1,
      },
      {
        id: "q5",
        question: "When planning multiple dives in a day, you should generally plan:",
        options: [
          "Shallowest dive first, then progressively deeper",
          "Deepest dive first, then progressively shallower",
          "Depth order doesn't matter",
          "Always the same depth each time",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: "underwater-skills",
    title: "Underwater Skills & Buoyancy",
    emoji: "🧜",
    summary: "Buoyancy control, mask skills, and safe ascents/descents.",
    lessons: [
      {
        id: "buoyancy",
        title: "Buoyancy Control",
        paragraphs: [
          "Good buoyancy control is the core skill of diving — it protects the reef, saves air, and keeps you comfortable. Use your BCD for coarse adjustments and your breathing for fine adjustments (inhale to rise slightly, exhale to sink slightly).",
          "A quick way to check your weighting: at the surface, with an empty BCD and a normal breath held, you should float roughly at eye level. Too high means overweighted; sinking means underweighted.",
        ],
      },
      {
        id: "mask-reg-skills",
        title: "Mask & Regulator Skills",
        paragraphs: [
          "Clearing a flooded mask: tilt your head back slightly, press the top of the mask frame against your forehead, and exhale steadily through your nose to push water out the bottom edge.",
          "Regulator recovery: if your second stage comes out of your mouth, stay calm, sweep an arm back to find the hose, and either purge it briefly or clear it by exhaling before breathing normally again.",
        ],
      },
      {
        id: "ascents-descents",
        title: "Descents & Ascents",
        paragraphs: [
          "Descend at a controlled rate, equalizing early and often, and staying oriented with your buddy. Never descend faster than you can equalize comfortably.",
          "Ascend slowly — no faster than about 18 metres (60 feet) per minute, slower still for the last few metres — followed by a safety stop. A slow ascent is one of the simplest and most effective ways to reduce decompression sickness risk.",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        question: "What's a quick surface check for correct weighting?",
        options: [
          "You should float high out of the water",
          "With empty BCD and a normal breath held, you float roughly at eye level",
          "You should sink immediately",
          "Weighting can't be checked at the surface",
        ],
        correctIndex: 1,
      },
      {
        id: "q2",
        question: "To clear a flooded mask, you should:",
        options: [
          "Remove it and swim to the surface",
          "Tilt your head back, press the top of the mask, and exhale through your nose",
          "Hold your breath and shake your head",
          "Ask your buddy to clear it for you",
        ],
        correctIndex: 1,
      },
      {
        id: "q3",
        question: "For fine buoyancy adjustments while diving, you should primarily use:",
        options: ["Your fins", "Your BCD inflator only", "Your breathing", "Your weight belt"],
        correctIndex: 2,
      },
      {
        id: "q4",
        question: "A safe ascent rate is roughly:",
        options: [
          "As fast as possible to save air",
          "No faster than about 18m (60ft) per minute",
          "100m per minute",
          "There is no recommended limit",
        ],
        correctIndex: 1,
      },
      {
        id: "q5",
        question: "If your regulator is knocked out of your mouth, you should:",
        options: [
          "Panic and swim to the surface",
          "Stay calm, sweep for the hose, clear it, and resume breathing",
          "Hold your breath until you find your buddy",
          "Switch to your buddy's primary regulator immediately",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: "environment",
    title: "Environment & Marine Life",
    emoji: "🐠",
    summary: "Diving responsibly around reefs, wildlife, and currents.",
    lessons: [
      {
        id: "reef",
        title: "Respecting the Reef",
        paragraphs: [
          "Coral is a living animal, and even a light touch or a fin kick can damage it — some corals take decades to recover. Maintain neutral buoyancy, keep your gear streamlined, and give reefs plenty of clearance.",
          "Never stand on coral, take 'souvenirs', or feed fish — feeding disrupts natural behavior and can make wildlife dependent on or aggressive toward divers.",
        ],
      },
      {
        id: "marine-life",
        title: "Marine Life Awareness",
        paragraphs: [
          "Most marine life is harmless if left alone; nearly all diver injuries from sea life happen because something was touched or provoked. Learn to recognize local hazards — fire coral, jellyfish, sea urchins, and territorial species — and give them space.",
          "The rule of thumb: look, don't touch. Keep your hands to yourself and maintain good buoyancy so you're not accidentally brushing against things.",
        ],
      },
      {
        id: "currents",
        title: "Currents & Conditions",
        paragraphs: [
          "If you're caught in a current, don't fight it head-on — that wastes air and energy fast. Signal your buddy, stay calm, and either swim across the current at an angle or, on a drift dive, let it carry you and surface to be picked up.",
          "Reduced visibility calls for staying closer to your buddy, moving slowly, and being ready to end the dive if conditions become unsafe.",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        question: "To protect coral reefs while diving, you should:",
        options: [
          "Hold onto coral for stability",
          "Maintain neutral buoyancy and avoid touching",
          "Stand on sandy patches between coral heads only",
          "Touch coral gently, it's fine",
        ],
        correctIndex: 1,
      },
      {
        id: "q2",
        question: "If caught in a current, the best approach is usually to:",
        options: [
          "Swim directly against it as hard as possible",
          "Stay calm and swim across it at an angle, or drift and signal for pickup",
          "Drop your weights immediately",
          "Remove your fins to swim faster",
        ],
        correctIndex: 1,
      },
      {
        id: "q3",
        question: "Most diver injuries from marine life happen because:",
        options: [
          "Animals actively hunt divers",
          "Something was touched or provoked",
          "Diving gear attracts predators",
          "They are unavoidable",
        ],
        correctIndex: 1,
      },
      {
        id: "q4",
        question: "Best practice when you encounter marine life is to:",
        options: ["Feed it to get closer", "Touch it gently to identify it", "Observe without touching or feeding", "Chase it for a photo"],
        correctIndex: 2,
      },
      {
        id: "q5",
        question: "In reduced visibility, you should:",
        options: [
          "Swim faster to finish the dive quickly",
          "Stay closer to your buddy and move slowly",
          "Separate to cover more ground",
          "Visibility doesn't change your approach",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: "emergencies",
    title: "Emergency Procedures",
    emoji: "🚨",
    summary: "Out-of-air response, rescue basics, and DCS first response.",
    lessons: [
      {
        id: "out-of-air",
        title: "Out-of-Air Emergencies",
        paragraphs: [
          "If you're low on air, signal your buddy immediately and begin ending the dive with a normal, controlled ascent well before your tank is empty — don't wait for a true emergency.",
          "If you do run out of air with a buddy nearby, use their alternate air source ('octopus') and ascend together, sharing air. If no buddy is available and you're near the surface, a Controlled Emergency Swimming Ascent (CESA) — swimming up while continuously exhaling a small stream of air — is the trained fallback.",
        ],
      },
      {
        id: "rescue-basics",
        title: "Assisting a Panicked Diver",
        paragraphs: [
          "A panicked diver can be dangerous to approach directly — they may grab at your mask or regulator. Keep something buoyant (like your extended arm with a fin, or their own BCD) between you, and talk to them calmly to help them regain control.",
          "Establish positive buoyancy for both of you as a first priority, then guide them slowly toward the surface or boat, watching for signs of continued panic.",
        ],
      },
      {
        id: "dcs",
        title: "Recognizing & Responding to DCS",
        paragraphs: [
          "Decompression sickness (DCS) symptoms can include joint pain, dizziness, fatigue, numbness or tingling, and skin rashes or mottling, usually appearing within a few hours of diving (sometimes longer).",
          "If DCS is suspected: stop diving, keep the person still and lying down, administer 100% oxygen if available, keep them hydrated, and seek emergency medical care immediately — DCS is a medical emergency, not something to 'wait out'.",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        question: "If you notice you're running low on air, you should first:",
        options: [
          "Keep diving until it's completely empty",
          "Signal your buddy and begin ending the dive with a controlled ascent",
          "Immediately bolt to the surface",
          "Remove your weight belt",
        ],
        correctIndex: 1,
      },
      {
        id: "q2",
        question: "CESA stands for:",
        options: [
          "Certified Emergency Scuba Ascent",
          "Controlled Emergency Swimming Ascent",
          "Combined Emergency Safety Alert",
          "Chest Expansion Safety Adjustment",
        ],
        correctIndex: 1,
      },
      {
        id: "q3",
        question: "Which of these can be a symptom of decompression sickness?",
        options: ["Improved vision", "Joint pain and dizziness", "Increased appetite", "Faster reflexes"],
        correctIndex: 1,
      },
      {
        id: "q4",
        question: "First response for suspected DCS includes:",
        options: [
          "Getting back in the water to decompress",
          "100% oxygen and urgent medical care",
          "A hot shower and rest at home",
          "Waiting 24 hours to see if it passes",
        ],
        correctIndex: 1,
      },
      {
        id: "q5",
        question: "When approaching a panicked diver, you should:",
        options: [
          "Grab their mask to calm them",
          "Keep something buoyant between you and avoid unsafe contact",
          "Swim away and let them handle it alone",
          "Pull them up as fast as possible",
        ],
        correctIndex: 1,
      },
    ],
  },
];

export const totalLessonCount = modules.reduce((sum, m) => sum + m.lessons.length, 0);

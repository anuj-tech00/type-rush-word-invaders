import { Difficulty, PracticeMode, TestDuration } from '../types';

const EASY_WORDS = [
  'time', 'light', 'clear', 'wind', 'road', 'fast', 'mind', 'blue', 'hand', 'word',
  'play', 'star', 'sound', 'calm', 'open', 'move', 'line', 'page', 'book', 'home',
  'tree', 'rain', 'song', 'warm', 'cool', 'flow', 'step', 'jump', 'glow', 'soft',
  'fire', 'gold', 'deep', 'true', 'wave', 'ring', 'bird', 'hill', 'lake', 'path',
  'note', 'key', 'type', 'run', 'pace', 'peak', 'zone', 'rest', 'gain', 'plan',
  'task', 'work', 'team', 'idea', 'hope', 'care', 'kind', 'pure', 'neat', 'safe',
  'ship', 'sail', 'port', 'moon', 'dawn', 'dusk', 'noon', 'week', 'year', 'hour',
  'leaf', 'seed', 'root', 'sand', 'rock', 'snow', 'mist', 'beam', 'lamp', 'door',
  'wall', 'roof', 'desk', 'coat', 'shoe', 'bell', 'coin', 'gift', 'map', 'view',
  'look', 'find', 'keep', 'make', 'give', 'take', 'hold', 'turn', 'read', 'sing',
];

const MEDIUM_WORDS = [
  'rhythm', 'horizon', 'balance', 'compass', 'velocity', 'cascade', 'lantern', 'signal',
  'precision', 'momentum', 'whisper', 'circuit', 'journal', 'captain', 'meadow', 'canvas',
  'harbor', 'pattern', 'crystal', 'journey', 'engine', 'chapter', 'gallery', 'gravity',
  'resolve', 'feather', 'archive', 'orbit', 'vector', 'timber', 'surface', 'motion',
  'current', 'insight', 'clarity', 'focus', 'craft', 'steady', 'anchor', 'bridge',
  'summit', 'beacon', 'energy', 'matrix', 'sprint', 'reflex', 'syntax', 'fabric',
  'bronze', 'silver', 'quartz', 'copper', 'cobalt', 'velvet', 'forest', 'canyon',
  'island', 'valley', 'stream', 'glacier', 'planet', 'rocket', 'shield', 'charge',
  'switch', 'toggle', 'cursor', 'window', 'screen', 'carbon', 'oxygen', 'photon',
  'prism', 'pulse', 'spark', 'tempo', 'chord', 'signal', 'buffer', 'module',
];

const HARD_WORDS = [
  'architecture', 'synchronization', 'perseverance', 'extraordinary', 'equilibrium',
  'algorithmic', 'oscillation', 'magnificent', 'transparency', 'phenomenon',
  'acceleration', 'characteristic', 'deterministic', 'jurisdiction', 'kaleidoscope',
  'simultaneously', 'sophisticated', 'bibliography', 'infrastructure', 'unpredictable',
  'circumference', 'configuration', 'quintessential', 'interdisciplinary', 'approximation',
  'metamorphosis', 'compatibility', 'comprehensive', 'consciousness', 'articulation',
  'bioluminescence', 'chronological', 'constellation', 'differentiate', 'electromagnetic',
  'entrepreneurial', 'idiosyncrasy', 'juxtaposition', 'luminosity', 'neuroscience',
  'optimization', 'parallelism', 'reconnaissance', 'reproducibility', 'sustainability',
  'thermodynamics', 'verisimilitude', 'vulnerability', 'wavelength', 'zenith',
];

const EASY_PARAGRAPHS = [
  'A quiet morning brings clear air and a fresh start. Set your hands on the home row, relax your shoulders, and keep your eyes on the next word. Smooth motion builds real speed faster than force ever could.',
  'Good habits grow one small step at a time. When you type with a calm beat, every letter lands right where you expect it. Stay steady, breathe out, and watch your rhythm come together across the line.',
  'Bright stars filled the dark sky above the still lake. A cool breeze moved through the tall pines along the shore as night turned slowly toward dawn. Every sound felt crisp and close in the open air.',
  'The best way to learn a skill is to practice a little each day. Short focused sessions beat long tired runs. Keep your posture tall, let your wrists float gently, and enjoy seeing your pace climb.',
  'Sunlight spilled across the wooden table where an open notebook rested beside a warm cup of tea. Simple tools often inspire the finest work because they keep the mind free to think and create.',
  'A clean road stretched far ahead through green hills and golden fields. Every turn revealed a new view under wide blue clouds. Traveling light made it easy to notice each small detail along the way.',
  'Words flow best when you trust your hands. Look ahead to the coming letters rather than staring at the key you just pressed. Accuracy first creates a strong base that carries your speed higher.',
];

const MEDIUM_PARAGRAPHS = [
  'Precision typing feels remarkably similar to playing an acoustic instrument. Once finger trajectories settle into muscle memory, conscious effort fades into a quiet rhythm where each phrase arrives effortlessly on screen before hesitation can interrupt momentum.',
  'Modern engineers design interfaces that reduce friction between intention and execution. Clear contrast, predictable feedback, and calm spacing allow people to sustain deep focus during demanding work sessions without draining visual attention.',
  'During the autumn crossing, silver fog rolled across the northern harbor just as cargo vessels prepared for departure. Sailors relied on rhythmic bell buoys and crisp radar sweeps to navigate narrow channels until bright daylight cleared the horizon.',
  'Consistency quietly outperforms intensity in nearly every discipline. Spending fifteen deliberate minutes refining tricky key combinations builds stronger neural pathways than chasing reckless bursts full of frantic corrections and awkward pauses.',
  'Architectural light shapes how we interpret space throughout the day. Tall south-facing windows translate drifting cloud cover into subtle gradients across concrete walls, giving quiet interiors a steady sense of time and movement.',
  'When solving complex technical puzzles, experienced builders break uncertain ideas into small verifiable steps. Rapid feedback loops expose hidden assumptions early, turning intimidating projects into manageable sequences of clear decisions.',
  'Sound design transforms ordinary digital interactions into tactile experiences. A crisp mechanical click confirms registration immediately, rewarding steady cadence while signaling stray keystrokes before minor errors cascade across an entire paragraph.',
];

const HARD_PARAGRAPHS = [
  'High-velocity keyboard mastery demands balancing cognitive lookahead with disciplined motor restraint. Top performers process entire syntactic chunks several characters ahead of the active caret, preventing micro-stutters around punctuation clusters, capitalized proper nouns, and uncommon consonant transitions.',
  'Distributed consensus protocols solve a deceptively formidable challenge: enabling independent nodes across unreliable networks to agree upon an immutable ledger of events despite packet reordering, intermittent latency spikes, and sudden hardware failures—all without forfeiting responsiveness.',
  'Throughout the twentieth century, typographic craft evolved from meticulously cast lead alloys to scalable Bezier outlines rendered at astonishing pixel densities. Yet core legibility principles endured unchanged: balanced x-height proportions, deliberate tracking, and rhythmic whitespace.',
  'Quantum interference patterns reveal behaviors fundamentally incompatible with classical intuition. Whenever an isolated particle traverses multiple indistinguishable pathways simultaneously, probability amplitudes reinforce or annihilate one another until direct measurement collapses the superposition.',
  'Sustainable software architecture prioritizes clarity over premature abstraction. Unnecessary indirection obscures data lineage, complicates debugging under production pressure, and erodes team velocity—whereas well-scoped modules evolve gracefully as real-world requirements shift.',
  'Bioluminescent organisms thriving inside the midnight ocean zone synthesize specialized luciferin compounds catalyzed by oxygen-sensitive enzymes. This remarkably efficient cold-light chemistry dissipates virtually zero thermal energy while enabling communication, camouflage, and predation.',
  'Extraordinary craftsmanship emerges where analytical rigor meets aesthetic restraint. Removing superfluous ornamentation amplifies focal hierarchy, ensuring every visible numeral, hairline border, and micro-interaction serves an unmistakable purpose inside the user journey.',
];

const ENDLESS_SENTENCES: Record<Difficulty, string[]> = {
  easy: [
    'Keep your hands light and let each letter land with ease.',
    'A calm rhythm carries you farther than a frantic sprint.',
    'Look one word ahead so your fingers stay ready to move.',
    'Blue lights drifted softly across the quiet night skyline.',
    'Small daily wins turn steady effort into lasting skill.',
    'Fresh rain washed the city streets until they shone like glass.',
    'Every clear line brings you one step closer to your goal.',
    'Breathe evenly and trust the path your hands already know.',
    'Early dawn painted warm gold ribbons along the horizon.',
    'Clean accuracy builds real speed without extra stress.',
    'Cool wind rippled across the open harbor before sunrise.',
    'Focused practice sharpens timing faster than long drills.',
  ],
  medium: [
    'Steady cadence turns complex passages into an effortless stream of keystrokes.',
    'Neon reflections shimmered across the rain-soaked avenue as midnight traffic thinned.',
    'Experienced typists glance ahead across full phrases to avoid sudden hesitation.',
    'Clear visual contrast keeps fatigue low even during demanding endurance sessions.',
    'Precision under pressure separates reactive speed from true mechanical control.',
    'Every deliberate correction reinforces cleaner muscle memory for tomorrow.',
    'Subtle audio clicks confirm each press before your eyes leave the upcoming word.',
    'Balanced posture unlocks smoother reaches toward the upper and lower keyboard rows.',
    'Momentum compounds quickly when you resist chasing reckless bursts of speed.',
    'Consistent evening practice transforms unfamiliar patterns into automatic reflexes.',
    'Digital instruments feel remarkable when latency disappears behind crisp motion.',
    'Small gains in accuracy routinely deliver larger jumps in net typing velocity.',
  ],
  hard: [
    'Extraordinary typing precision requires synchronizing rapid visual lookahead with disciplined motor restraint.',
    'Distributed architectures negotiate intermittent packet loss without sacrificing predictable response latency.',
    'Uncommon consonant transitions challenge even seasoned competitors when fatigue begins creeping inward.',
    'Deterministic timing loops ensure every animation frame renders smoothly beneath intense input velocity.',
    'Maintaining ninety-eight percent accuracy across escalating complexity separates finalists from contenders.',
    'Bioluminescent deep-sea organisms generate astonishing cold-light patterns through oxygen-sensitive chemistry.',
    'Sophisticated typographic proportion balances x-height clarity against subtle tracking across dark surfaces.',
    'Perseverance transforms awkward punctuation clusters into fluid rhythmic sequences under competitive clocks.',
  ],
};

const wordBanks: Record<Difficulty, string[]> = {
  easy: EASY_WORDS,
  medium: MEDIUM_WORDS,
  hard: HARD_WORDS,
};

const paragraphBanks: Record<Difficulty, string[]> = {
  easy: EASY_PARAGRAPHS,
  medium: MEDIUM_PARAGRAPHS,
  hard: HARD_PARAGRAPHS,
};

let lastParagraphIndex: Record<Difficulty, number> = {
  easy: -1,
  medium: -1,
  hard: -1,
};

let lastSentenceIndex: Record<Difficulty, number> = {
  easy: -1,
  medium: -1,
  hard: -1,
};

function randomInt(max: number): number {
  return Math.floor(Math.random() * max);
}

function targetWordCountForDuration(duration: TestDuration, difficulty: Difficulty): number {
  const base = duration === 15 ? 40 : duration === 30 ? 78 : duration === 60 ? 130 : 225;
  if (difficulty === 'easy') return Math.round(base * 1.08);
  if (difficulty === 'hard') return Math.round(base * 0.88);
  return base;
}

export function generateEndlessSentence(difficulty: Difficulty): string {
  const pool = ENDLESS_SENTENCES[difficulty];
  let idx = randomInt(pool.length);
  let guard = 0;
  while (idx === lastSentenceIndex[difficulty] && guard < 10) {
    idx = randomInt(pool.length);
    guard++;
  }
  lastSentenceIndex[difficulty] = idx;
  return pool[idx];
}

export function generateInitialEndlessText(difficulty: Difficulty): string {
  const sentences: string[] = [];
  for (let i = 0; i < 4; i++) {
    sentences.push(generateEndlessSentence(difficulty));
  }
  return sentences.join(' ');
}

export function generatePracticeText(
  mode: PracticeMode,
  difficulty: Difficulty,
  duration: TestDuration
): string {
  if (mode === 'words') {
    const bank = wordBanks[difficulty];
    const count = targetWordCountForDuration(duration, difficulty);
    const words: string[] = [];
    let prev = '';
    for (let i = 0; i < count; i++) {
      let pick = bank[randomInt(bank.length)];
      let guard = 0;
      while (pick === prev && guard < 6) {
        pick = bank[randomInt(bank.length)];
        guard++;
      }
      prev = pick;
      words.push(pick);
    }
    return words.join(' ');
  }

  const bank = paragraphBanks[difficulty];
  const paragraphsNeeded = duration === 120 ? 3 : duration === 60 ? 2 : 1;
  const chosen: string[] = [];
  const usedIndices = new Set<number>();

  for (let i = 0; i < paragraphsNeeded; i++) {
    let idx = randomInt(bank.length);
    let guard = 0;
    while (
      (usedIndices.has(idx) || (i === 0 && idx === lastParagraphIndex[difficulty])) &&
      guard < 12
    ) {
      idx = randomInt(bank.length);
      guard++;
    }
    usedIndices.add(idx);
    if (i === 0) {
      lastParagraphIndex[difficulty] = idx;
    }
    chosen.push(bank[idx]);
  }

  return chosen.join(' ');
}

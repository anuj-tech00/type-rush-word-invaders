import {
  ChallengeDefinition,
  Difficulty,
  PersonalizedRecommendation,
  StoredAppData,
  WeakKeyAnalysis,
} from '../types';

const TARGETED_LEXICON = [
  'about', 'above', 'across', 'action', 'active', 'adjust', 'advance', 'affect', 'against', 'always',
  'anchor', 'answer', 'around', 'balance', 'beacon', 'beauty', 'before', 'beyond', 'bridge', 'bright',
  'broken', 'budget', 'bundle', 'butter', 'camera', 'canvas', 'carbon', 'careful', 'cascade', 'castle',
  'center', 'chance', 'change', 'charge', 'choose', 'circle', 'clarity', 'clever', 'climber', 'clouds',
  'cobalt', 'coffee', 'column', 'combine', 'common', 'compass', 'complex', 'concept', 'confirm', 'connect',
  'control', 'copper', 'corner', 'correct', 'courage', 'create', 'crystal', 'curious', 'current', 'custom',
  'damage', 'dancer', 'danger', 'decide', 'deeply', 'define', 'degree', 'deliver', 'demand', 'depend',
  'design', 'detail', 'develop', 'device', 'dialog', 'direct', 'double', 'driven', 'dynamic', 'eager',
  'effort', 'energy', 'engine', 'enough', 'ensure', 'entire', 'equal', 'escape', 'evenly', 'exact',
  'example', 'excess', 'excite', 'expand', 'expect', 'expert', 'explore', 'express', 'extend', 'extra',
  'fabric', 'factor', 'faster', 'fellow', 'filter', 'finger', 'finish', 'flight', 'flower', 'fluent',
  'follow', 'forest', 'forget', 'format', 'future', 'galaxy', 'garden', 'gather', 'gentle', 'glacier',
  'global', 'golden', 'grace', 'gravity', 'growth', 'guiding', 'harbor', 'hazard', 'health', 'height',
  'hidden', 'higher', 'hollow', 'honest', 'horizon', 'humble', 'impact', 'improve', 'income', 'index',
  'inform', 'injure', 'inside', 'inspire', 'instant', 'intent', 'invest', 'island', 'jacket', 'jigsaw',
  'journey', 'joyful', 'judge', 'jungle', 'junior', 'justice', 'keeper', 'kernel', 'keyboard', 'kindle',
  'kinetic', 'kingdom', 'knight', 'knotted', 'known', 'ladder', 'lantern', 'launch', 'layout', 'leader',
  'league', 'lesson', 'letter', 'level', 'library', 'light', 'linear', 'liquid', 'listen', 'little',
  'logic', 'longer', 'lounge', 'luminous', 'luxury', 'magnet', 'manage', 'manner', 'margin', 'market',
  'master', 'matrix', 'matter', 'meadow', 'measure', 'memory', 'mental', 'method', 'middle', 'mirror',
  'mobile', 'modern', 'module', 'moment', 'motion', 'museum', 'mutual', 'narrow', 'native', 'nature',
  'nearby', 'needle', 'nested', 'neural', 'nickel', 'nimbus', 'notice', 'number', 'object', 'obtain',
  'ocean', 'office', 'offset', 'online', 'option', 'orange', 'orbit', 'origin', 'output', 'oxygen',
  'packet', 'paddle', 'palace', 'panels', 'parade', 'parent', 'parser', 'path', 'pattern', 'pause',
  'pencil', 'people', 'pepper', 'perfect', 'period', 'permit', 'person', 'phrase', 'photon', 'pickle',
  'picture', 'pillar', 'planet', 'plasma', 'player', 'pleasure', 'pocket', 'poetry', 'polish', 'portal',
  'powder', 'power', 'praise', 'precise', 'prefix', 'prepare', 'press', 'pretty', 'prism', 'profit',
  'prompt', 'proper', 'proton', 'public', 'pulse', 'puzzle', 'python', 'quality', 'quantum', 'quarter',
  'quartz', 'queens', 'queries', 'quick', 'quiet', 'quiver', 'quota', 'radial', 'radius', 'random',
  'rapid', 'rarity', 'rather', 'reader', 'reason', 'recall', 'recent', 'record', 'reduce', 'refine',
  'reflex', 'region', 'reject', 'relate', 'relief', 'remain', 'remote', 'remove', 'render', 'repair',
  'repeat', 'report', 'require', 'rescue', 'resolve', 'result', 'return', 'reveal', 'review', 'rhythm',
  'ribbon', 'ripple', 'rocket', 'rotate', 'router', 'rubber', 'runner', 'rustic', 'sacred', 'safety',
  'sample', 'scaled', 'scheme', 'school', 'screen', 'script', 'scroll', 'search', 'season', 'second',
  'secret', 'sector', 'secure', 'select', 'senior', 'sensor', 'series', 'server', 'settle', 'shadow',
  'shared', 'shield', 'signal', 'silent', 'silver', 'simple', 'single', 'sketch', 'smooth', 'socket',
  'source', 'spark', 'sphere', 'spiral', 'spirit', 'splash', 'sprint', 'square', 'stable', 'static',
  'steady', 'stream', 'street', 'strict', 'strike', 'string', 'strong', 'studio', 'submit', 'subtle',
  'sudden', 'summer', 'summit', 'supply', 'surely', 'switch', 'symbol', 'syntax', 'system', 'tackle',
  'talent', 'target', 'temple', 'tender', 'tennis', 'tether', 'theory', 'thirsty', 'thread', 'thrive',
  'through', 'ticket', 'timber', 'timing', 'toggle', 'tonight', 'torque', 'toward', 'travel', 'triple',
  'trophy', 'tunnel', 'typing', 'unique', 'unlock', 'update', 'upload', 'urgent', 'useful', 'valley',
  'value', 'vapor', 'vector', 'velvet', 'verify', 'vessel', 'viable', 'victor', 'violet', 'virtual',
  'vision', 'visual', 'volume', 'voyage', 'wander', 'warmth', 'wealth', 'weapon', 'weekly', 'weight',
  'whisper', 'widget', 'window', 'winter', 'wisdom', 'wonder', 'wooden', 'worker', 'worthy', 'writer',
  'yellow', 'yield', 'zephyr', 'zigzag', 'zipper', 'zodiac', 'zones',
];

const SENTENCE_TEMPLATES = [
  (a: string, b: string, c: string, d: string) =>
    `Keep your rhythm steady as you type ${a}, ${b}, ${c}, and ${d} cleanly.`,
  (a: string, b: string, c: string, d: string) =>
    `Focus every finger movement on ${a} and ${b}, then transition smoothly through ${c} toward ${d}.`,
  (a: string, b: string, c: string, d: string) =>
    `A ${a} mind turns tricky ${b} patterns into effortless ${c} and crisp ${d}.`,
  (a: string, b: string, c: string, d: string) =>
    `Slow down slightly for ${a} and ${b} so ${c} and ${d} land with exact precision.`,
  (a: string, b: string, c: string, d: string) =>
    `Repeat ${a}, ${b}, ${c}, and ${d} without rushing backspaces to strengthen weak muscle memory.`,
];

export function scoreWordForWeakTargets(
  word: string,
  focusKeys: string[],
  focusBigrams: string[]
): number {
  let score = 0;
  for (const key of focusKeys) {
    if (key.length === 1 && word.includes(key)) {
      const count = word.split(key).length - 1;
      score += count * 4;
    }
  }
  for (const bg of focusBigrams) {
    if (bg.length === 2 && word.includes(bg)) {
      score += 7;
    }
  }
  return score;
}

export function buildPersonalizedPassage(
  focusKeys: string[],
  focusBigrams: string[]
): string {
  const ranked = TARGETED_LEXICON.map((word) => ({
    word,
    score: scoreWordForWeakTargets(word, focusKeys, focusBigrams),
  }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.word.localeCompare(b.word));

  const topPool = ranked.slice(0, 64).map((e) => e.word);
  if (topPool.length < 16) {
    return '';
  }

  // Deterministic-feeling shuffle using current pool so every launch feels fresh
  const shuffled = [...topPool].sort(() => Math.random() - 0.5);
  const sentences: string[] = [];
  for (let i = 0; i < 4; i++) {
    const baseIdx = (i * 4) % shuffled.length;
    const a = shuffled[baseIdx % shuffled.length];
    const b = shuffled[(baseIdx + 1) % shuffled.length];
    const c = shuffled[(baseIdx + 2) % shuffled.length];
    const d = shuffled[(baseIdx + 3) % shuffled.length];
    const tmpl = SENTENCE_TEMPLATES[i % SENTENCE_TEMPLATES.length];
    sentences.push(tmpl(a, b, c, d));
  }
  return sentences.join(' ');
}

export function getRecommendedDifficulty(store: StoredAppData): {
  difficulty: Difficulty;
  reason: string;
} {
  const recent = store.sessions.slice(0, 8);
  if (recent.length === 0) {
    return {
      difficulty: store.settings.defaultDifficulty,
      reason: 'Complete a session to receive a data-backed difficulty recommendation.',
    };
  }
  const avgWpm = Math.round(recent.reduce((s, r) => s + r.wpm, 0) / recent.length);
  const avgAcc = Math.round(recent.reduce((s, r) => s + r.accuracy, 0) / recent.length);

  if (avgAcc < 91 || avgWpm < 36) {
    return {
      difficulty: 'easy',
      reason: `Based on your last ${recent.length} run${recent.length === 1 ? '' : 's'} (${avgWpm} WPM · ${avgAcc}% acc), Easy drills will tighten clean key accuracy fastest.`,
    };
  }
  if (avgWpm >= 62 && avgAcc >= 95) {
    return {
      difficulty: 'hard',
      reason: `Your recent ${avgWpm} WPM at ${avgAcc}% accuracy shows strong control—Hard passages will raise your ceiling.`,
    };
  }
  return {
    difficulty: 'medium',
    reason: `At ${avgWpm} WPM and ${avgAcc}% accuracy across recent runs, Medium offers the best pace-to-precision challenge.`,
  };
}

export function buildPersonalizedRecommendation(
  store: StoredAppData,
  analysis: WeakKeyAnalysis
): PersonalizedRecommendation {
  const { difficulty, reason } = getRecommendedDifficulty(store);

  if (!analysis.hasTelemetry || analysis.weakestKeys.length === 0) {
    return {
      hasEnoughData: false,
      recommendedDifficulty: difficulty,
      difficultyReason: reason,
      focusKeys: [],
      focusBigrams: [],
      summary:
        'No real typing mistakes have been recorded yet. Finish a Practice Arena or Challenge session so TYPE RUSH can detect your weak keys and generate targeted drills.',
      passage: '',
    };
  }

  const keysWithMisses = analysis.weakestKeys.filter((k) => k.misses > 0);
  if (keysWithMisses.length === 0) {
    return {
      hasEnoughData: false,
      recommendedDifficulty: difficulty,
      difficultyReason: reason,
      focusKeys: [],
      focusBigrams: [],
      summary:
        'Impressive—zero missed keys logged so far! Keep running faster or harder passages to uncover edge-case key combinations.',
      passage: '',
    };
  }

  const focusKeys = keysWithMisses
    .filter((k) => /^[a-z]$/.test(k.key))
    .slice(0, 5)
    .map((k) => k.key);

  const focusBigrams = analysis.difficultBigrams
    .filter((b) => b.misses > 0 && /^[a-z]{2}$/.test(b.bigram))
    .slice(0, 4)
    .map((b) => b.bigram);

  const passage = buildPersonalizedPassage(
    focusKeys.length > 0 ? focusKeys : ['e', 't', 'r'],
    focusBigrams
  );

  const keysLabel = focusKeys.map((k) => k.toUpperCase()).join(', ');
  const bigramsLabel =
    focusBigrams.length > 0 ? ` and combinations like ${focusBigrams.join(', ').toUpperCase()}` : '';

  return {
    hasEnoughData: Boolean(passage),
    recommendedDifficulty: difficulty,
    difficultyReason: reason,
    focusKeys,
    focusBigrams,
    summary:
      focusKeys.length > 0
        ? `Targeted drill built directly from your recorded errors on ${keysLabel}${bigramsLabel}.`
        : 'Targeted drill built from your most frequently mistyped characters.',
    passage,
  };
}

export function createPersonalizedChallenge(
  rec: PersonalizedRecommendation
): ChallengeDefinition {
  const keysStr = rec.focusKeys.map((k) => k.toUpperCase()).join(' · ');
  return {
    id: `personalized-${Date.now()}`,
    category: 'weak-keys',
    title: 'Weak Keys Drill',
    subtitle: keysStr ? `Focus: ${keysStr}` : 'Personalized Practice',
    description: rec.summary,
    difficulty: rec.recommendedDifficulty,
    mode: 'paragraph',
    duration: 60,
    customPassage: rec.passage,
    focusKeys: rec.focusKeys,
    xpBonus: 160,
  };
}

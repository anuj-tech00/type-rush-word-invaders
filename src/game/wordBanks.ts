import { AchievementDef, BossDefinition, CampaignLevel, Difficulty } from './types';

export const WORD_BANKS: Record<Difficulty, string[]> = {
  easy: [
    'star', 'moon', 'ship', 'beam', 'nova', 'flux', 'orb', 'warp', 'void', 'ion',
    'glow', 'dash', 'fire', 'bolt', 'wing', 'core', 'dock', 'fuel', 'gold', 'halo',
    'jump', 'keys', 'lock', 'mars', 'neon', 'pace', 'peak', 'ping', 'quad', 'race',
    'ring', 'scan', 'shot', 'skip', 'spin', 'sync', 'tail', 'task', 'time', 'type',
    'unit', 'wave', 'wind', 'wire', 'word', 'zero', 'zone', 'zoom', 'apex', 'atom',
    'aura', 'blue', 'burn', 'calm', 'chip', 'code', 'cold', 'cool', 'crew', 'dark',
    'data', 'dawn', 'deep', 'drop', 'echo', 'edge', 'epic', 'fast', 'flow', 'fury',
    'gate', 'grid', 'grip', 'heat', 'helm', 'high', 'hold', 'hope', 'hull', 'hunt',
    'iron', 'jets', 'keen', 'kick', 'land', 'lane', 'last', 'lead', 'lens', 'lift',
    'line', 'link', 'loop', 'lost', 'main', 'mark', 'mass', 'mind', 'mode', 'move',
    'near', 'next', 'node', 'open', 'path', 'play', 'port', 'pure', 'push', 'rail',
    'rank', 'rays', 'read', 'rise', 'rock', 'safe', 'save', 'seek', 'sail', 'side',
    'slow', 'snap', 'snow', 'soar', 'soft', 'solo', 'song', 'soon', 'soul', 'spot',
    'stay', 'step', 'sun', 'swap', 'tank', 'team', 'test', 'text', 'tide', 'true',
    'turn', 'twin', 'vast', 'view', 'volt', 'wake', 'wall', 'west', 'wide', 'will',
  ],
  medium: [
    'pulsar', 'nebula', 'meteor', 'photon', 'plasma', 'quasar', 'rocket', 'shield',
    'signal', 'sector', 'thruster', 'vector', 'vortex', 'beacon', 'cobalt', 'comet',
    'corona', 'cosmos', 'crater', 'cyborg', 'defend', 'energy', 'engine', 'escape',
    'galaxy', 'gravity', 'harbor', 'hazard', 'helium', 'impact', 'launch', 'legacy',
    'linear', 'magnet', 'matrix', 'module', 'motion', 'nimbus', 'optics', 'orange',
    'orbital', 'oxygen', 'packet', 'patrol', 'planet', 'portal', 'powder', 'prisma',
    'proton', 'python', 'quartz', 'radial', 'radius', 'ranger', 'reactor', 'reflex',
    'remote', 'render', 'rescue', 'rhythm', 'ribbon', 'ripple', 'runner', 'saturn',
    'scanner', 'screen', 'script', 'sensor', 'shadow', 'silver', 'sniper', 'socket',
    'source', 'sphere', 'spiral', 'sprint', 'static', 'steady', 'stream', 'strike',
    'string', 'studio', 'summit', 'switch', 'syntax', 'system', 'target', 'temple',
    'tether', 'theory', 'thread', 'thrive', 'timber', 'timing', 'toggle', 'torque',
    'tracer', 'travel', 'triple', 'trophy', 'tunnel', 'turret', 'typing', 'unique',
    'unlock', 'update', 'upload', 'urgent', 'valley', 'velvet', 'verify', 'vessel',
    'violet', 'vision', 'visual', 'volume', 'voyage', 'wander', 'weapon', 'wisdom',
  ],
  hard: [
    'asteroid', 'hyperdrive', 'starlight', 'chronicles', 'commander', 'constellation',
    'cybernetic', 'deflection', 'equilibrium', 'accelerator', 'algorithmic', 'antimatter',
    'atmosphere', 'calibration', 'catastrophe', 'convergence', 'coordinates', 'cryogenics',
    'cybernetics', 'decryption', 'destination', 'diagnostics', 'dimensional', 'dreadnought',
    'electromagnetic', 'encryption', 'expedition', 'frequencies', 'generation', 'gravitational',
    'holographic', 'hypersonic', 'illumination', 'infrastructure', 'interception', 'interstellar',
    'kaleidoscope', 'labyrinth', 'lighthouse', 'luminosity', 'magnetosphere', 'navigation',
    'optimization', 'oscillation', 'overclocked', 'parallelism', 'perseverance', 'phenomenon',
    'photovoltaic', 'precision', 'probability', 'programming', 'progression', 'projection',
    'quadrant', 'quantumleap', 'radiance', 'reconnaissance', 'reflector', 'regenerator',
    'resonance', 'revolution', 'satellite', 'singularity', 'spacecraft', 'spectrometer',
    'stabilizer', 'stratosphere', 'subroutine', 'supernova', 'synchronizer', 'telemetry',
    'temperature', 'terminology', 'thermodynamics', 'trajectory', 'transceiver', 'transmission',
    'turbulence', 'velocity', 'wavelength', 'xenosphere', 'zenithpoint',
  ],
};

export const BOSS_WORDS: string[] = [
  'hyperdrive', 'supernova', 'constellation', 'singularity', 'dreadnought',
  'interstellar', 'magnetosphere', 'electromagnetic', 'synchronization', 'thermodynamics',
  'gravitational', 'antimatter', 'oscillation', 'trajectory', 'reconnaissance',
  'holographic', 'stabilizer', 'catastrophe', 'acceleration', 'equilibrium',
  'transceiver', 'perseverance', 'cybernetics', 'hypersonic', 'kaleidoscope',
  'illuminator', 'cryptography', 'infrastructure', 'determination', 'parallelism',
  'observatory', 'atmospheric', 'stratosphere', 'bioluminescence', 'chronometer',
  'interceptor', 'optimization', 'coordinates', 'transmission', 'subspace',
];

export const CAMPAIGN_LEVELS: CampaignLevel[] = [
  {
    id: 1,
    name: 'Orbital Watch',
    sector: 'Sector 01 · Outer Rim',
    difficulty: 'easy',
    wordsRequired: 12,
    baseSpeed: 54,
    spawnIntervalMs: 2200,
    maxActiveWords: 4,
    xpReward: 120,
  },
  {
    id: 2,
    name: 'Nebula Drift',
    sector: 'Sector 02 · Violet Belt',
    difficulty: 'easy',
    wordsRequired: 16,
    baseSpeed: 68,
    spawnIntervalMs: 1850,
    maxActiveWords: 5,
    xpReward: 170,
  },
  {
    id: 3,
    name: 'Ion Crossfire',
    sector: 'Sector 03 · Relay Gate',
    difficulty: 'medium',
    wordsRequired: 18,
    baseSpeed: 74,
    spawnIntervalMs: 1750,
    maxActiveWords: 5,
    xpReward: 240,
  },
  {
    id: 4,
    name: 'Pulsar Trench',
    sector: 'Sector 04 · Binary Core',
    difficulty: 'medium',
    wordsRequired: 22,
    baseSpeed: 88,
    spawnIntervalMs: 1500,
    maxActiveWords: 6,
    xpReward: 320,
  },
  {
    id: 5,
    name: 'Shadow Armada',
    sector: 'Sector 05 · Dark Rift',
    difficulty: 'hard',
    wordsRequired: 22,
    baseSpeed: 86,
    spawnIntervalMs: 1600,
    maxActiveWords: 5,
    xpReward: 420,
  },
  {
    id: 6,
    name: 'Nova Citadel',
    sector: 'Sector 06 · Event Horizon',
    difficulty: 'hard',
    wordsRequired: 26,
    baseSpeed: 102,
    spawnIntervalMs: 1380,
    maxActiveWords: 6,
    xpReward: 600,
  },
];

export const BOSSES: BossDefinition[] = [
  {
    id: 'boss-vortex',
    name: 'Vortex Cruiser',
    designation: 'MK-I Shield Dreadnought',
    difficulty: 'easy',
    maxHp: 8,
    wordSpeed: 42,
    spawnIntervalMs: 2800,
    accentColor: '#38bdf8',
    xpReward: 260,
  },
  {
    id: 'boss-eclipse',
    name: 'Eclipse Titan',
    designation: 'MK-II Plasma Leviathan',
    difficulty: 'medium',
    maxHp: 12,
    wordSpeed: 52,
    spawnIntervalMs: 2350,
    accentColor: '#a855f7',
    xpReward: 420,
  },
  {
    id: 'boss-singularity',
    name: 'Singularity Core',
    designation: 'MK-III Omega Mothership',
    difficulty: 'hard',
    maxHp: 16,
    wordSpeed: 64,
    spawnIntervalMs: 2050,
    accentColor: '#f43f5e',
    xpReward: 680,
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-kill',
    title: 'First Contact',
    description: 'Destroy at least 5 invader words in a single mission.',
    icon: 'rocket',
    xpReward: 80,
  },
  {
    id: 'combo-10',
    title: 'Hot Streak',
    description: 'Reach a 10x consecutive word combo without losing a target.',
    icon: 'flame',
    xpReward: 150,
  },
  {
    id: 'wpm-60',
    title: 'Laser Reflex',
    description: 'Achieve 60 WPM or higher in any completed mission.',
    icon: 'zap',
    xpReward: 160,
  },
  {
    id: 'wpm-85',
    title: 'Hypersonic Ace',
    description: 'Reach 85 WPM or higher with 92%+ accuracy.',
    icon: 'star',
    xpReward: 280,
  },
  {
    id: 'accuracy-97',
    title: 'Deadeye Gunner',
    description: 'Finish a mission with 97%+ accuracy (15+ words destroyed).',
    icon: 'target',
    xpReward: 190,
  },
  {
    id: 'boss-slayer',
    title: 'Boss Slayer',
    description: 'Defeat any Dreadnought Boss in Boss Battle mode.',
    icon: 'skull',
    xpReward: 250,
  },
  {
    id: 'campaign-3',
    title: 'Sector Commander',
    description: 'Clear Sector 03 in Campaign Mode.',
    icon: 'shield',
    xpReward: 220,
  },
  {
    id: 'campaign-6',
    title: 'Galactic Champion',
    description: 'Complete all 6 Campaign sectors.',
    icon: 'trophy',
    xpReward: 500,
  },
  {
    id: 'time-attack-25',
    title: '60s Blitz',
    description: 'Destroy 25 or more words during Time Attack.',
    icon: 'award',
    xpReward: 220,
  },
  {
    id: 'survival-2000',
    title: 'Star Survivor',
    description: 'Score 2,000+ points in Survival Mode.',
    icon: 'sparkles',
    xpReward: 240,
  },
];

export function pickWord(
  difficulty: Difficulty,
  activeWords: string[],
  options?: { isBoss?: boolean; focusKeys?: string[] }
): string {
  const takenLower = new Set(activeWords.map((w) => w.toLowerCase()));
  const takenFirst = new Set(activeWords.map((w) => w[0]?.toLowerCase() ?? ''));

  const pool = options?.isBoss ? BOSS_WORDS : WORD_BANKS[difficulty];

  // Prioritize words containing the user's real weak keys if Practice weak-key mode is active
  let candidates = pool;
  if (options?.focusKeys && options.focusKeys.length > 0 && !options.isBoss) {
    const targeted = pool.filter((w) =>
      options.focusKeys!.some((k) => w.toLowerCase().includes(k))
    );
    if (targeted.length >= 6) {
      candidates = targeted;
    }
  }

  // Prefer unique first letter so player target-locking feels super crisp & fair
  const uniqueStartPool = candidates.filter(
    (w) => !takenLower.has(w.toLowerCase()) && !takenFirst.has(w[0].toLowerCase())
  );
  if (uniqueStartPool.length > 0) {
    return uniqueStartPool[Math.floor(Math.random() * uniqueStartPool.length)];
  }

  const unusedPool = candidates.filter((w) => !takenLower.has(w.toLowerCase()));
  if (unusedPool.length > 0) {
    return unusedPool[Math.floor(Math.random() * unusedPool.length)];
  }

  return candidates[Math.floor(Math.random() * candidates.length)];
}

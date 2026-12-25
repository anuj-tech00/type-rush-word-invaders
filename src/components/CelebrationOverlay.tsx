import {
  Award,
  Flame,
  Infinity as InfinityIcon,
  Rocket,
  Shield,
  Sparkles,
  Target,
  Timer,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  AchievementDefinition,
  AchievementToastEvent,
  LevelUpEvent,
} from '../types';

export function AchievementIcon({
  name,
  className = 'w-5 h-5',
}: {
  name: AchievementDefinition['icon'];
  className?: string;
}) {
  switch (name) {
    case 'zap':
      return <Zap className={className} />;
    case 'target':
      return <Target className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'infinity':
      return <InfinityIcon className={className} />;
    case 'timer':
      return <Timer className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'rocket':
    default:
      return <Rocket className={className} />;
  }
}

const TIER_STYLES: Record<AchievementDefinition['tier'], string> = {
  bronze: 'text-amber-300 bg-amber-500/15 border-amber-400/35',
  silver: 'text-slate-100 bg-slate-400/15 border-slate-300/35',
  gold: 'text-yellow-300 bg-yellow-500/15 border-yellow-400/40',
  apex: 'text-sky-300 bg-sky-500/20 border-sky-400/45',
};

interface CelebrationOverlayProps {
  toasts: AchievementToastEvent[];
  onDismissToast: (toastId: string) => void;
  levelUp: LevelUpEvent | null;
  onDismissLevelUp: () => void;
}

export function CelebrationOverlay({
  toasts,
  onDismissToast,
  levelUp,
  onDismissLevelUp,
}: CelebrationOverlayProps) {
  return (
    <>
      {/* Achievement Unlock Notification Stack */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
          aria-live="polite"
        >
          {toasts.map(({ toastId, achievement }) => (
            <div
              key={toastId}
              className="pointer-events-auto toast-slide-in glass-panel rounded-2xl p-4 flex items-start gap-3.5 shadow-[0_18px_40px_-10px_rgba(139,92,246,0.5)]"
              style={{ borderColor: 'rgba(139, 92, 246, 0.5)' }}
            >
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                  TIER_STYLES[achievement.tier]
                }`}
              >
                <AchievementIcon name={achievement.icon} className="w-5 h-5" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-violet-300">
                  Achievement Unlocked
                </div>
                <div className="font-display text-base font-semibold text-slate-50 truncate">
                  {achievement.title}
                </div>
                <div className="text-xs text-slate-400 mt-0.5 leading-snug">
                  {achievement.description}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-sky-300 mt-1.5">
                  +{achievement.xpReward} XP bonus
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDismissToast(toastId)}
                aria-label="Dismiss notification"
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Level-Up Celebration Modal */}
      {levelUp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030612]/72 backdrop-blur-md">
          <div
            className="level-up-pop relative glass-panel rounded-3xl p-8 md:p-10 max-w-md w-full text-center space-y-5 shadow-[0_24px_80px_-12px_rgba(139,92,246,0.55)]"
            style={{ borderColor: 'rgba(56, 189, 248, 0.45)' }}
          >
            <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full border-2 border-violet-400/70 ring-expand"
              />
              <div
                aria-hidden="true"
                className="absolute inset-2 rounded-full bg-gradient-to-br from-violet-600/35 to-sky-500/35 blur-md"
              />
              <div className="relative w-20 h-20 rounded-full btn-primary-glow flex items-center justify-center">
                <Trophy className="w-9 h-9 text-white" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium tracking-wider text-sky-300">
                Rank Promotion
              </div>
              <h2 className="font-display text-4xl font-bold text-slate-50 tracking-tight">
                Level {levelUp.newLevel}
              </h2>
              <p className="font-display text-lg font-medium text-gradient-brand">
                {levelUp.newTitle}
              </p>
              <p className="text-xs text-slate-400 pt-1">
                Promoted from Level {levelUp.previousLevel} · Keep pushing your velocity!
              </p>
            </div>

            <button
              type="button"
              onClick={onDismissLevelUp}
              className="btn-primary-glow w-full py-3 rounded-xl text-sm font-semibold text-white cursor-pointer"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </>
  );
}

import { useEffect, useState } from 'react';
import {
  Briefcase,
  Check,
  Film,
  Lock,
  Play,
  RotateCcw,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BirthdayConfig,
  GameProgress,
} from './types/game';
import {
  createDefaultBirthdayConfig,
  LEVELS,
} from './data/gameContent';
import { STAGE_MAPS_3D, WorldHotspot3D } from './data/gameMaps';
import { soundFx } from './utils/soundFx';
import { Game3DCanvas } from './components/Game3DCanvas';
import { IntroStoryScene } from './components/IntroStoryScene';
import { QuestionModal } from './components/QuestionModal';
import { PuzzleModal } from './components/PuzzleModal';
import { FinalVaultOverlay } from './components/FinalVaultView';

const STORAGE_PROGRESS_KEY = 'case_file_009_progress_v1';
const STORAGE_LETTERS_KEY = 'case_file_009_letters_v1';

const INITIAL_PROGRESS: GameProgress = {
  started: false,
  unlockedLevel: 0,
  currentLevel: 0,
  inspectedHotspots: [],
  solvedPuzzles: [],
  answeredQuestions: [],
  inventory: [],
  crateOpened: false,
  openedEnvelopes: [],
  revealTriggered: false,
};

export default function App() {
  const [progress, setProgress] = useState<GameProgress>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PROGRESS_KEY);
      if (saved) {
        return { ...INITIAL_PROGRESS, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore invalid localStorage payload
    }
    return INITIAL_PROGRESS;
  });

  const [birthdayConfig] = useState<BirthdayConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LETTERS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as BirthdayConfig;
        const isOldPlaceholder =
          !parsed.letters ||
          parsed.letters.length < 20 ||
          parsed.letters[0]?.friendName === '[FRIEND_NAME_01]';
        if (!isOldPlaceholder) {
          return parsed;
        }
      }
    } catch {
      // Ignore invalid localStorage payload
    }
    return createDefaultBirthdayConfig();
  });

  const [muted, setMuted] = useState(false);
  const [tasksCollapsed, setTasksCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight < 520 : false
  );
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [portraitTipDismissed, setPortraitTipDismissed] = useState(false);
  const [activeDialogue, setActiveDialogue] = useState<{
    speaker: string;
    text: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [puzzleModalLevel, setPuzzleModalLevel] = useState<number | null>(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [crateTrayOpen, setCrateTrayOpen] = useState(false);
  const [showIntroStory, setShowIntroStory] = useState(false);
  const [pendingReset, setPendingReset] = useState(false);

  // Detect portrait mobile vs landscape/desktop cleanly
  useEffect(() => {
    const checkOrientation = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setIsPortraitMobile(w < 640 && h > w);
      if (h < 500) {
        setTasksCollapsed(true);
      }
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LETTERS_KEY, JSON.stringify(birthdayConfig));
    } catch {
      // Ignore storage quota errors
    }
  }, [birthdayConfig]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const activeLevelDef = LEVELS.find((l) => l.index === progress.currentLevel) || null;
  const activeStageMap = STAGE_MAPS_3D[progress.currentLevel];

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    soundFx.setMuted(nextMuted);
    if (!nextMuted && progress.started && !progress.revealTriggered) {
      soundFx.startRain();
    }
  };

  const handleStartGame = (resetFirst = false) => {
    soundFx.playSuccess();
    if (!muted) {
      soundFx.startRain();
    }
    const isFreshStart =
      resetFirst || (progress.unlockedLevel === 0 && progress.inspectedHotspots.length === 0);
    if (isFreshStart) {
      setPendingReset(resetFirst);
      setShowIntroStory(true);
    } else {
      setProgress((prev) => ({ ...prev, started: true }));
    }
  };

  const handleCompleteIntroStory = () => {
    setShowIntroStory(false);
    if (pendingReset) {
      setPendingReset(false);
      setProgress({ ...INITIAL_PROGRESS, started: true });
    } else {
      setProgress((prev) => ({ ...prev, started: true }));
    }
  };

  const handleTriggerWorldObject = (obj: WorldHotspot3D) => {
    if (obj.requiresHotspotId && !progress.inspectedHotspots.includes(obj.requiresHotspotId)) {
      soundFx.playError();
      showToast('Locked — complete the previous task first.');
      return;
    }
    if (obj.requiresPuzzle && !progress.solvedPuzzles.includes(progress.currentLevel)) {
      soundFx.playError();
      showToast('Locked — complete the interactive task station first.');
      return;
    }

    if (obj.kind === 'crate') {
      soundFx.playSuccess();
      setProgress((prev) => ({ ...prev, crateOpened: true }));
      setCrateTrayOpen(true);
      return;
    }

    if (obj.kind === 'puzzle') {
      if (progress.solvedPuzzles.includes(progress.currentLevel)) {
        showToast('Task already completed.');
        return;
      }
      soundFx.playClick();
      setPuzzleModalLevel(progress.currentLevel);
      return;
    }

    if (obj.kind === 'terminal') {
      if (!activeLevelDef) return;
      const allCluesDone = activeLevelDef.hotspots.every((h) =>
        progress.inspectedHotspots.includes(h.id)
      );
      const puzzleNeeded = activeLevelDef.puzzleType !== 'none';
      const puzzleDone = !puzzleNeeded || progress.solvedPuzzles.includes(activeLevelDef.index);
      if (!allCluesDone || !puzzleDone) {
        soundFx.playError();
        showToast('Terminal locked — finish all tasks in your checklist first.');
        return;
      }
      if (progress.answeredQuestions.includes(activeLevelDef.index)) {
        showToast('Checkpoint already verified.');
        return;
      }
      soundFx.playClick();
      setQuestionModalOpen(true);
      return;
    }

    const hotspot = activeLevelDef?.hotspots.find((h) => h.id === obj.id);
    if (!hotspot) return;

    soundFx.playClick();
    setActiveDialogue({
      speaker: hotspot.dialogueSpeaker || 'INVESTIGATION NOTE',
      text: hotspot.dialogueText,
    });

    setProgress((prev) => {
      const nextInspected = prev.inspectedHotspots.includes(hotspot.id)
        ? prev.inspectedHotspots
        : [...prev.inspectedHotspots, hotspot.id];
      let nextInv = prev.inventory;
      if (
        hotspot.grantsItem &&
        !prev.inventory.some((item) => item.id === hotspot.grantsItem!.id)
      ) {
        soundFx.playPickup();
        nextInv = [...prev.inventory, hotspot.grantsItem];
      }
      return {
        ...prev,
        inspectedHotspots: nextInspected,
        inventory: nextInv,
      };
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!progress.started) return;
      if (e.key.toLowerCase() === 'i' && !questionModalOpen && puzzleModalLevel === null) {
        setInventoryOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setActiveDialogue(null);
        setInventoryOpen(false);
        setQuestionModalOpen(false);
        setPuzzleModalLevel(null);
        setCrateTrayOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [progress.started, questionModalOpen, puzzleModalLevel]);

  const anyModalOpen =
    Boolean(activeDialogue) ||
    questionModalOpen ||
    puzzleModalLevel !== null ||
    inventoryOpen ||
    crateTrayOpen;

  const currentStageTitle =
    progress.currentLevel === 6
      ? 'STAGE 06 · The Secret Vault'
      : activeLevelDef
      ? `${activeLevelDef.code} · ${activeLevelDef.title}`
      : 'Detective Headquarters';

  const completedCount = activeStageMap
    ? activeStageMap.objects.filter(
        (obj) =>
          progress.inspectedHotspots.includes(obj.id) ||
          (obj.kind === 'puzzle' && progress.solvedPuzzles.includes(progress.currentLevel)) ||
          (obj.kind === 'terminal' && progress.answeredQuestions.includes(progress.currentLevel)) ||
          (obj.kind === 'crate' && progress.revealTriggered)
      ).length
    : 0;
  const totalStageTasks = activeStageMap ? activeStageMap.objects.length : 0;

  return (
    <div className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-[#0d0f14] text-[#F5F5F5] select-none">
      {/* FULL-SCREEN TITLE SCREEN (Fits comfortably in both short mobile landscape & desktop) */}
      {showIntroStory ? (
        <IntroStoryScene onComplete={handleCompleteIntroStory} />
      ) : !progress.started ? (
        <div className="relative flex h-full w-full items-center justify-center overflow-y-auto py-4">
          <img
            src="/src/assets/images/detective_office_rain_1796757908050.jpg"
            alt="Detective Headquarters interior at night"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d0f14] via-[#0d0f14]/65 to-[#0d0f14]/85" />

          <div className="relative z-10 mx-auto my-auto max-w-xl px-6 text-center">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.3em] text-[#C5A15A] sm:text-xs">
              3D Detective Mystery
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-wider text-[#F5F5F5] drop-shadow-lg sm:mt-4 sm:text-6xl">
              CASE FILE #009
            </h1>
            <p className="mt-1 font-display text-sm italic text-[#E8DDC5]/85 sm:mt-2 sm:text-lg">
              The Unknown Message
            </p>

            <div className="mt-4 flex flex-col items-center gap-2 sm:mt-8 sm:gap-3">
              <button
                type="button"
                onClick={() => handleStartGame(false)}
                className="inline-flex w-60 items-center justify-center gap-2 rounded-lg bg-[#C5A15A] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#17191E] shadow-2xl transition-transform hover:scale-105 hover:bg-[#d8b772] sm:w-64 sm:py-3.5 sm:text-sm"
              >
                <Play className="h-4 w-4 fill-current" />
                {progress.unlockedLevel > 0 ? 'Continue Case' : 'Start Game'}
              </button>

              {progress.unlockedLevel > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => handleStartGame(true)}
                    className="inline-flex w-60 items-center justify-center gap-2 rounded-lg border border-white/20 bg-[#17191E]/90 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#E8DDC5] hover:border-[#C5A15A] sm:w-64 sm:py-2.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    New Game
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      if (!muted) soundFx.startRain();
                      setPendingReset(false);
                      setShowIntroStory(true);
                    }}
                    className="inline-flex w-60 items-center justify-center gap-2 rounded-lg border border-[#C5A15A]/35 bg-[#202B3A]/85 px-5 py-2 text-xs font-semibold text-[#E8DDC5] hover:border-[#C5A15A] sm:w-64 sm:py-2"
                  >
                    <Film className="h-3.5 w-3.5 text-[#C5A15A]" />
                    Watch Intro Story
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* FULL-SCREEN 3D VIDEO GAME VIEWPORT */
        <div className="relative h-full w-full">
          <Game3DCanvas
            levelIndex={progress.currentLevel}
            inspectedHotspots={progress.inspectedHotspots}
            isPuzzleSolved={progress.solvedPuzzles.includes(progress.currentLevel)}
            isQuestionAnswered={progress.answeredQuestions.includes(progress.currentLevel)}
            revealTriggered={progress.revealTriggered}
            modalOpen={anyModalOpen}
            onTriggerObject={handleTriggerWorldObject}
            onStatusToast={showToast}
          />

          {/* Top-Left Among Us Style Task List + Stage Checkpoints (Safe-area & mobile landscape responsive) */}
          <div
            style={{
              left: 'max(0.75rem, env(safe-area-inset-left))',
              top: 'max(0.75rem, env(safe-area-inset-top))',
            }}
            className="pointer-events-none fixed z-20 w-52 sm:w-64 lg:w-72"
          >
            <div className="pointer-events-auto rounded-lg border border-[#C5A15A]/45 bg-[#17191E]/92 px-3 py-2 shadow-xl sm:px-3.5 sm:py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-display text-xs font-bold tracking-wider text-[#C5A15A] sm:text-sm">
                  {currentStageTitle}
                </span>
                <button
                  type="button"
                  onClick={() => setTasksCollapsed((c) => !c)}
                  className="shrink-0 font-mono text-[10px] font-semibold text-[#E8DDC5]/90 hover:text-white"
                >
                  {tasksCollapsed ? `TASKS (${completedCount}/${totalStageTasks})` : 'HIDE'}
                </button>
              </div>

              {!tasksCollapsed && activeStageMap && (
                <ul className="mt-1.5 max-h-[34dvh] space-y-1 overflow-y-auto border-t border-white/10 pt-1.5 pr-1">
                  {activeStageMap.objects.map((obj) => {
                    const done =
                      progress.inspectedHotspots.includes(obj.id) ||
                      (obj.kind === 'puzzle' && progress.solvedPuzzles.includes(progress.currentLevel)) ||
                      (obj.kind === 'terminal' && progress.answeredQuestions.includes(progress.currentLevel)) ||
                      (obj.kind === 'crate' && progress.revealTriggered);
                    return (
                      <li
                        key={obj.id}
                        className={`flex items-center gap-2 text-[11px] ${
                          done ? 'text-emerald-400 line-through opacity-75' : 'text-[#E8DDC5]'
                        }`}
                      >
                        <span
                          className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
                            done
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                              : 'border-[#C5A15A]/60'
                          }`}
                        >
                          {done && <Check className="h-2.5 w-2.5" />}
                        </span>
                        <span className="truncate">{obj.label}</span>
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* Compact Stage Selector inside Top-Left Panel */}
              <div className="mt-2 flex items-center gap-1 border-t border-white/10 pt-1.5">
                {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
                  const unlocked = idx <= progress.unlockedLevel;
                  const active = idx === progress.currentLevel;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        soundFx.playClick();
                        setProgress((prev) => ({ ...prev, currentLevel: idx }));
                      }}
                      className={`flex h-5 flex-1 items-center justify-center rounded font-mono text-[10px] font-bold transition-colors sm:h-6 sm:text-[11px] ${
                        active
                          ? 'bg-[#C5A15A] text-[#17191E]'
                          : unlocked
                          ? 'bg-[#202B3A] text-[#E8DDC5] hover:bg-[#2d3c52]'
                          : 'cursor-not-allowed bg-white/5 text-white/25'
                      }`}
                    >
                      {unlocked ? idx : <Lock className="h-2.5 w-2.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Top-Right Compact Utility Controls (Safe-area aware, never overlaps Top-Left HUD) */}
          <div
            style={{
              right: 'max(0.75rem, env(safe-area-inset-right))',
              top: 'max(0.75rem, env(safe-area-inset-top))',
            }}
            className="fixed z-20 flex items-center gap-1.5 sm:gap-2"
          >
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setInventoryOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#C5A15A]/45 bg-[#17191E]/95 px-2.5 py-1.5 text-[11px] font-semibold text-[#F5F5F5] shadow-lg hover:border-[#C5A15A] sm:px-3 sm:py-2 sm:text-xs whitespace-nowrap"
            >
              <Briefcase className="h-3.5 w-3.5 text-[#C5A15A]" />
              Bag ({progress.inventory.length})
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-[#17191E]/95 text-[#E8DDC5] shadow-lg hover:border-[#C5A15A] sm:h-8 sm:w-8"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setProgress((prev) => ({ ...prev, started: false }))}
              className="rounded-lg border border-white/15 bg-[#17191E]/95 px-2.5 py-1.5 text-[11px] font-semibold text-[#E8DDC5] shadow-lg hover:border-[#C5A15A] sm:px-3 sm:py-2 sm:text-xs whitespace-nowrap"
            >
              Menu
            </button>
          </div>

          {/* Non-blocking Landscape Orientation Tip when held in narrow portrait */}
          {isPortraitMobile && !portraitTipDismissed && (
            <div className="fixed inset-x-4 bottom-28 z-30 flex items-center justify-between gap-3 rounded-lg border border-[#C5A15A]/60 bg-[#17191E]/95 px-3.5 py-2 text-xs text-[#E8DDC5] shadow-xl">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 shrink-0 rotate-90 text-[#C5A15A]" />
                <span>Rotate your phone to landscape mode for the best 3D view.</span>
              </div>
              <button
                type="button"
                onClick={() => setPortraitTipDismissed(true)}
                aria-label="Dismiss tip"
                className="shrink-0 text-[#C5A15A] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Bottom-Center Desktop Controls Bar (hidden on smaller screens to keep center clear) */}
          {!activeDialogue && (
            <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 hidden -translate-x-1/2 lg:block">
              <div className="rounded-lg border border-white/10 bg-[#17191E]/90 px-4 py-1.5 font-mono text-[11px] text-[#E8DDC5]/80 whitespace-nowrap">
                Click Floor / Drag Stick / WASD to Move &nbsp;·&nbsp; Click Beacon or Press [E] / USE
              </div>
            </div>
          )}

          {/* Floating In-Game Toast Alert */}
          {toastMsg && (
            <div className="pointer-events-none fixed bottom-24 left-1/2 z-30 -translate-x-1/2 px-3 sm:bottom-16">
              <div className="rounded-lg border border-[#A83A3A] bg-[#17191E]/95 px-4 py-2 text-center text-xs font-medium text-[#F5F5F5] shadow-xl">
                {toastMsg}
              </div>
            </div>
          )}

          {/* Final Level Overlays (20 Envelopes + Birthday Reveal Banner) */}
          {progress.currentLevel === 6 && (
            <FinalVaultOverlay
              birthdayConfig={birthdayConfig}
              trayOpen={crateTrayOpen}
              openedEnvelopes={progress.openedEnvelopes}
              revealTriggered={progress.revealTriggered}
              onCloseTray={() => setCrateTrayOpen(false)}
              onOpenTray={() => setCrateTrayOpen(true)}
              onOpenEnvelope={(idx) =>
                setProgress((prev) => ({
                  ...prev,
                  openedEnvelopes: prev.openedEnvelopes.includes(idx)
                    ? prev.openedEnvelopes
                    : [...prev.openedEnvelopes, idx],
                }))
              }
              onTriggerRevealComplete={() =>
                setProgress((prev) => ({ ...prev, revealTriggered: true }))
              }
            />
          )}
        </div>
      )}

      {/* Classic Video-Game Dialogue Box */}
      {activeDialogue && (
        <div
          className="fixed inset-x-0 bottom-3 z-40 mx-auto max-w-2xl px-3 sm:bottom-5 sm:px-4"
          role="dialog"
          aria-label="Investigation dialogue"
        >
          <div className="max-h-[58dvh] overflow-y-auto rounded-xl border-2 border-[#C5A15A] bg-[#17191E]/95 p-4 shadow-2xl sm:p-5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#C5A15A]">
              {activeDialogue.speaker}
            </p>
            <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#F5F5F5] sm:text-sm">
              {activeDialogue.text}
            </p>
            <div className="mt-3 flex justify-end sm:mt-4">
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setActiveDialogue(null);
                }}
                className="rounded-lg bg-[#C5A15A] px-4 py-2 text-xs font-bold text-[#17191E] hover:bg-[#d8b772]"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-Game Among Us Style Task Modal */}
      {puzzleModalLevel !== null && (
        <PuzzleModal
          levelIndex={puzzleModalLevel}
          onSolved={() => {
            setProgress((prev) => ({
              ...prev,
              solvedPuzzles: prev.solvedPuzzles.includes(puzzleModalLevel)
                ? prev.solvedPuzzles
                : [...prev.solvedPuzzles, puzzleModalLevel],
            }));
            setPuzzleModalLevel(null);
            showToast('Task completed!');
          }}
          onClose={() => setPuzzleModalLevel(null)}
        />
      )}

      {/* Question Checkpoint Modal */}
      {questionModalOpen && activeLevelDef?.question && (
        <QuestionModal
          question={activeLevelDef.question}
          onSuccess={() => {
            const lvl = activeLevelDef.index;
            setQuestionModalOpen(false);
            const nextStage = Math.min(6, lvl + 1);
            setProgress((prev) => ({
              ...prev,
              answeredQuestions: prev.answeredQuestions.includes(lvl)
                ? prev.answeredQuestions
                : [...prev.answeredQuestions, lvl],
              unlockedLevel: Math.max(prev.unlockedLevel, nextStage),
              currentLevel: nextStage,
            }));
          }}
          onClose={() => setQuestionModalOpen(false)}
        />
      )}

      {/* Inventory Modal */}
      {inventoryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[90dvh] w-full max-w-lg flex-col rounded-xl border border-[#C5A15A]/50 bg-[#17191E] p-4 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-xl font-bold text-[#C5A15A]">
                Evidence Bag
              </h2>
              <button
                type="button"
                onClick={() => setInventoryOpen(false)}
                aria-label="Close evidence bag"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#202B3A] text-[#F5F5F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {progress.inventory.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#E8DDC5]/70">
                No evidence collected yet. Walk up to glowing waypoints and press USE.
              </p>
            ) : (
              <div className="mt-4 min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
                {progress.inventory.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-white/10 bg-[#202B3A]/60 px-4 py-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#F5F5F5]">{item.name}</span>
                      <span className="font-mono text-[#C5A15A]">
                        {item.category} · Stage 0{item.levelIndex}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#E8DDC5]/80">{item.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

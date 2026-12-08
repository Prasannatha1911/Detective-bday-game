import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Mail,
  MailOpen,
  Sparkles,
  X,
} from 'lucide-react';
import { BirthdayConfig } from '../types/game';
import { soundFx } from '../utils/soundFx';

interface FinalVaultOverlayProps {
  birthdayConfig: BirthdayConfig;
  trayOpen: boolean;
  openedEnvelopes: number[];
  revealTriggered: boolean;
  onCloseTray: () => void;
  onOpenTray: () => void;
  onOpenEnvelope: (index: number) => void;
  onTriggerRevealComplete: () => void;
}

export const FinalVaultOverlay: React.FC<FinalVaultOverlayProps> = ({
  birthdayConfig,
  trayOpen,
  openedEnvelopes,
  revealTriggered,
  onCloseTray,
  onOpenTray,
  onOpenEnvelope,
  onTriggerRevealComplete,
}) => {
  const totalLetters = birthdayConfig.letters.length;
  const [activeLetterIndex, setActiveLetterIndex] = useState<number | null>(null);
  const [revealPhase, setRevealPhase] = useState<'none' | 'message' | 'blackout'>('none');

  const triggerCelebrationSequence = () => {
    if (revealTriggered || revealPhase !== 'none') return;
    setActiveLetterIndex(null);
    onCloseTray();
    setRevealPhase('message');
    soundFx.playSuspenseReveal();

    window.setTimeout(() => {
      setRevealPhase('blackout');
    }, 1700);

    window.setTimeout(() => {
      setRevealPhase('none');
      soundFx.stopRain();
      soundFx.playCelebrationFanfare();
      onTriggerRevealComplete();
    }, 3400);
  };

  useEffect(() => {
    if (openedEnvelopes.length >= totalLetters && !revealTriggered && activeLetterIndex === null && !trayOpen) {
      // Wait for user to close last letter or click finish
    }
  }, [openedEnvelopes.length, totalLetters, revealTriggered, activeLetterIndex, trayOpen]);

  const handleSelectEnvelope = (index: number) => {
    soundFx.playEnvelopeOpen();
    onOpenEnvelope(index);
    setActiveLetterIndex(index);
  };

  const handleCloseLetter = () => {
    soundFx.playClick();
    setActiveLetterIndex(null);
    if (openedEnvelopes.length >= totalLetters && !revealTriggered && revealPhase === 'none') {
      triggerCelebrationSequence();
    }
  };

  const activeLetter =
    activeLetterIndex !== null
      ? birthdayConfig.letters.find((l) => l.index === activeLetterIndex) || null
      : null;

  const discoveredCount = openedEnvelopes.length;

  return (
    <>
      {/* Celebratory Floating Banner inside the transformed Stage 6 Game World */}
      {revealTriggered && !trayOpen && activeLetterIndex === null && (
        <div className="pointer-events-none fixed inset-x-0 top-14 z-30 flex justify-center px-3 sm:top-20 sm:px-4">
          <div className="pointer-events-auto max-w-lg rounded-xl border border-[#C5A15A] bg-[#17191E]/94 px-4 py-3 text-center shadow-2xl sm:max-w-2xl sm:px-6 sm:py-4">
            <h2 className="font-display text-lg font-bold text-[#C5A15A] sm:text-3xl">
              HAPPY BIRTHDAY, {birthdayConfig.birthdayGirlName}!
            </h2>
            <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-[#E8DDC5] sm:mt-1.5 sm:text-sm">
              {birthdayConfig.personalMessage}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 sm:mt-3 sm:gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  onOpenTray();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C5A15A] px-3 py-1.5 text-xs font-bold text-[#17191E] hover:bg-[#d8b772] sm:px-4"
              >
                <MailOpen className="h-3.5 w-3.5" />
                Open All {totalLetters} Letters ({discoveredCount}/{totalLetters})
              </button>
              <button
                type="button"
                onClick={() => soundFx.playCelebrationFanfare()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5A15A]/60 bg-[#202B3A] px-3 py-1.5 text-xs font-semibold text-[#F5F5F5] hover:border-[#C5A15A]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#C5A15A]" />
                Replay Birthday Chime
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 20-Envelope Crate Inventory Modal */}
      {trayOpen && activeLetter === null && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[90dvh] w-full max-w-3xl flex-col rounded-xl border border-[#C5A15A]/55 bg-[#17191E] p-4 shadow-2xl sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#F5F5F5]">
                  The Final Secrets
                </h3>
                <p className="mt-0.5 text-xs text-[#E8DDC5]/80">
                  Inside the central wooden crate lie {totalLetters} sealed envelopes.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-bold tabular-nums text-[#C5A15A]">
                  LETTERS DISCOVERED: {discoveredCount}/{totalLetters}
                </span>
                {discoveredCount === totalLetters && !revealTriggered && (
                  <button
                    type="button"
                    onClick={triggerCelebrationSequence}
                    className="rounded-lg bg-[#C5A15A] px-3.5 py-2 text-xs font-bold text-[#17191E] hover:bg-[#d8b772]"
                  >
                    Reveal Final Secret
                  </button>
                )}
                <button
                  type="button"
                  onClick={onCloseTray}
                  aria-label="Close crate view"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#202B3A] text-[#F5F5F5] hover:border-[#C5A15A]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid min-h-0 flex-1 grid-cols-3 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-5 sm:gap-3">
              {birthdayConfig.letters.map((letter) => {
                const isOpened = openedEnvelopes.includes(letter.index);
                return (
                  <button
                    key={letter.index}
                    type="button"
                    onClick={() => handleSelectEnvelope(letter.index)}
                    className={`flex flex-col items-center justify-center rounded-lg border px-2 py-4 text-center transition-transform hover:-translate-y-0.5 ${
                      isOpened
                        ? 'border-[#C5A15A]/60 bg-[#202B3A] text-[#C5A15A]'
                        : 'border-[#C5A15A] bg-[#E8DDC5] text-[#17191E] hover:bg-[#f2e9d6]'
                    }`}
                  >
                    {isOpened ? (
                      <MailOpen className="h-5 w-5 text-[#C5A15A]" />
                    ) : (
                      <Mail className="h-5 w-5 text-[#17191E]" />
                    )}
                    <span className="mt-2 font-mono text-sm font-bold tabular-nums">
                      #{letter.paddedNumber}
                    </span>
                    <span className="mt-0.5 max-w-full truncate text-[11px] opacity-85">
                      {isOpened ? letter.friendName : 'Sealed'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Handwritten Parchment Letter Reader */}
      {activeLetter && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
        >
          <div className="parchment-surface flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-xl border-2 border-[#C5A15A] p-4 text-[#17191E] shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-[#17191E]/15 pb-4">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7c5c24]">
                  Envelope {activeLetter.paddedNumber} of {totalLetters} · Opened
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-[#17191E] sm:text-3xl">
                  From {activeLetter.friendName}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCloseLetter}
                aria-label="Close letter"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#17191E] text-[#E8DDC5] hover:bg-[#202B3A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto pr-2 sm:mt-5">
              <p className="font-letter whitespace-pre-line text-lg leading-relaxed text-[#231c14] sm:text-xl sm:leading-relaxed">
                {activeLetter.letterContent}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#17191E]/15 pt-4">
              <button
                type="button"
                onClick={() => {
                  const prev = activeLetter.index <= 1 ? totalLetters : activeLetter.index - 1;
                  handleSelectEnvelope(prev);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#202B3A] px-4 py-2 text-xs font-semibold text-[#F5F5F5] hover:bg-[#2b394d]"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              <button
                type="button"
                onClick={handleCloseLetter}
                className="rounded-lg border border-[#17191E]/25 bg-white/40 px-4 py-2 text-xs font-bold text-[#17191E] hover:bg-white/65"
              >
                {openedEnvelopes.length >= totalLetters && !revealTriggered
                  ? `Finish Reading (${totalLetters}/${totalLetters})`
                  : 'Back to Crate'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = activeLetter.index >= totalLetters ? 1 : activeLetter.index + 1;
                  handleSelectEnvelope(next);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#202B3A] px-4 py-2 text-xs font-semibold text-[#F5F5F5] hover:bg-[#2b394d]"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dramatic Fade-to-Black Suspense Overlay */}
      {(revealPhase === 'message' || revealPhase === 'blackout') && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center px-6 text-center transition-colors duration-1000 ${
            revealPhase === 'blackout' ? 'bg-black' : 'bg-black/90'
          }`}
        >
          <p
            className={`font-display text-3xl font-bold text-[#C5A15A] transition-opacity duration-700 sm:text-4xl ${
              revealPhase === 'blackout' ? 'opacity-20' : 'opacity-100'
            }`}
          >
            You have uncovered every secret.
          </p>
        </div>
      )}
    </>
  );
};

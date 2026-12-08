import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, HelpCircle, Lock, ShieldAlert, X } from 'lucide-react';
import { QuestionDefinition } from '../types/game';
import { validateAnswer } from '../data/gameContent';
import { soundFx } from '../utils/soundFx';

interface QuestionModalProps {
  question: QuestionDefinition;
  onSuccess: () => void;
  onClose: () => void;
}

export const QuestionModal: React.FC<QuestionModalProps> = ({
  question,
  onSuccess,
  onClose,
}) => {
  const [textValue, setTextValue] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<string>('');
  const [passwordSlots, setPasswordSlots] = useState<string[]>(['', '', '', '', '']);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [status, setStatus] = useState<'idle' | 'error' | 'success'>('idle');
  const [feedback, setFeedback] = useState('');

  const slotRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    setTextValue('');
    setSelectedChoice('');
    setPasswordSlots(['', '', '', '', '']);
    setHintRevealed(false);
    setStatus('idle');
    setFeedback('');
  }, [question.id]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (status === 'success') return;

    let candidate = '';
    if (question.type === 'numeric-4' || question.type === 'text') {
      candidate = textValue;
    } else if (question.type === 'yes-no' || question.type === 'single-choice') {
      candidate = selectedChoice;
    } else if (question.type === 'password-5') {
      candidate = passwordSlots.join('');
    }

    if (!candidate.trim()) {
      soundFx.playError();
      setStatus('error');
      setFeedback('Please provide an answer before submitting.');
      return;
    }

    const ok = validateAnswer(question.levelIndex, candidate);
    if (ok) {
      soundFx.playSuccess();
      setStatus('success');
      setFeedback(question.correctFeedback);
      window.setTimeout(() => {
        onSuccess();
      }, 1300);
    } else {
      soundFx.playError();
      setStatus('error');
      setFeedback(question.incorrectFeedback);
    }
  };

  const handleSlotChange = (idx: number, raw: string) => {
    const clean = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (!clean) {
      const next = [...passwordSlots];
      next[idx] = '';
      setPasswordSlots(next);
      setStatus('idle');
      return;
    }
    // Support pasting up to 5 chars across slots
    if (clean.length > 1) {
      const next = [...passwordSlots];
      for (let i = 0; i < 5; i++) {
        next[i] = clean[i] || '';
      }
      setPasswordSlots(next);
      const focusIdx = Math.min(4, clean.length);
      slotRefs.current[focusIdx]?.focus();
      setStatus('idle');
      return;
    }
    const next = [...passwordSlots];
    next[idx] = clean[0];
    setPasswordSlots(next);
    setStatus('idle');
    if (idx < 4) {
      slotRefs.current[idx + 1]?.focus();
    }
  };

  const handleSlotKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !passwordSlots[idx] && idx > 0) {
      slotRefs.current[idx - 1]?.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="question-modal-title"
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#C5A15A]/45 bg-[#17191E] p-4 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#C5A15A]">
              {question.numberLabel}
            </p>
            <h2
              id="question-modal-title"
              className="mt-1 font-display text-2xl font-bold text-[#F5F5F5]"
            >
              {question.prompt}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close question dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#202B3A] text-[#F5F5F5] transition-colors hover:border-[#C5A15A] focus-visible:outline-2 focus-visible:outline-[#C5A15A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {question.type === 'numeric-4' && (
            <div>
              <label htmlFor="numeric-4-input" className="block text-xs text-[#E8DDC5]/80">
                Enter 4-digit date (DDMM)
              </label>
              <input
                id="numeric-4-input"
                type="text"
                inputMode="numeric"
                maxLength={4}
                autoFocus
                value={textValue}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setTextValue(digits);
                  setStatus('idle');
                }}
                placeholder="DDMM"
                className="mt-2 w-full rounded-lg border border-[#C5A15A]/40 bg-[#202B3A] px-4 py-3.5 text-center font-mono text-2xl tracking-[0.45em] text-[#F5F5F5] placeholder:text-[#F5F5F5]/30 focus:border-[#C5A15A] focus:outline-none"
              />
            </div>
          )}

          {question.type === 'text' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="text-answer-input" className="block text-xs text-[#E8DDC5]/80">
                  Enter verified identity
                </label>
                <input
                  id="text-answer-input"
                  type="text"
                  autoFocus
                  value={textValue}
                  onChange={(e) => {
                    setTextValue(e.target.value);
                    setStatus('idle');
                  }}
                  placeholder={question.placeholder || 'Type answer'}
                  className="mt-2 w-full rounded-lg border border-[#C5A15A]/40 bg-[#202B3A] px-4 py-3 text-base text-[#F5F5F5] placeholder:text-[#F5F5F5]/35 focus:border-[#C5A15A] focus:outline-none"
                />
              </div>
              {question.hint && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setHintRevealed(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#C5A15A]/40 bg-[#202B3A] px-3.5 py-2 text-xs font-semibold text-[#C5A15A] transition-colors hover:bg-[#C5A15A]/15 whitespace-nowrap shrink-0"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    Show Hint
                  </button>
                  {hintRevealed && (
                    <span className="font-mono text-sm font-semibold tracking-widest text-[#E8DDC5]">
                      Clue: {question.hint}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {question.type === 'yes-no' && (
            <div className="grid grid-cols-2 gap-4">
              {(['YES', 'NO'] as const).map((option) => {
                const isSelected = selectedChoice === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setSelectedChoice(option);
                      setStatus('idle');
                    }}
                    className={`flex h-16 items-center justify-center rounded-lg border text-lg font-bold tracking-wider transition-all ${
                      isSelected
                        ? 'border-[#C5A15A] bg-[#C5A15A] text-[#17191E] shadow-lg'
                        : 'border-white/15 bg-[#202B3A] text-[#F5F5F5] hover:border-[#C5A15A]/60'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          )}

          {question.type === 'single-choice' && (
            <div className="space-y-2.5" role="radiogroup" aria-label={question.prompt}>
              {(question.options || []).map((option) => {
                const isSelected = selectedChoice === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      soundFx.playClick();
                      setSelectedChoice(option);
                      setStatus('idle');
                    }}
                    className={`flex w-full items-center justify-between rounded-lg border px-4 py-3.5 text-left text-sm font-medium transition-all ${
                      isSelected
                        ? 'border-[#C5A15A] bg-[#C5A15A]/20 text-[#F5F5F5]'
                        : 'border-white/15 bg-[#202B3A] text-[#E8DDC5] hover:border-[#C5A15A]/50'
                    }`}
                  >
                    <span>{option}</span>
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                        isSelected ? 'border-[#C5A15A]' : 'border-white/30'
                      }`}
                    >
                      {isSelected && <span className="h-2 w-2 rounded-full bg-[#C5A15A]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {question.type === 'password-5' && (
            <div>
              <p className="mb-3 text-xs text-[#E8DDC5]/80">
                Enter the 5-character vault sequence (5 slots exactly)
              </p>
              <div className="grid grid-cols-5 gap-2.5">
                {passwordSlots.map((char, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      slotRefs.current[idx] = el;
                    }}
                    type="text"
                    maxLength={5}
                    value={char}
                    autoFocus={idx === 0}
                    aria-label={`Password character ${idx + 1}`}
                    onChange={(e) => handleSlotChange(idx, e.target.value)}
                    onKeyDown={(e) => handleSlotKeyDown(idx, e)}
                    className="h-14 w-full rounded-lg border border-[#C5A15A]/45 bg-[#202B3A] text-center font-mono text-2xl font-bold uppercase text-[#F5F5F5] focus:border-[#C5A15A] focus:outline-none"
                  />
                ))}
              </div>
            </div>
          )}

          {status !== 'idle' && (
            <div
              className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${
                status === 'success'
                  ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
                  : 'border-[#A83A3A]/70 bg-[#A83A3A]/20 text-[#F5F5F5]'
              }`}
            >
              {status === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E8DDC5]" />
              )}
              <p className="whitespace-pre-line">{feedback}</p>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/15 bg-transparent px-4 py-2.5 text-sm font-medium text-[#E8DDC5] transition-colors hover:bg-white/5 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={status === 'success'}
              className="inline-flex items-center gap-2 rounded-lg bg-[#C5A15A] px-5 py-2.5 text-sm font-bold text-[#17191E] transition-colors hover:bg-[#d5b36d] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Lock className="h-4 w-4" />
              Verify Answer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

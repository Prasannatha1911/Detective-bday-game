import React, { useState } from 'react';
import { Check, Clock, FileSearch, FlaskConical, X, Zap } from 'lucide-react';
import { soundFx } from '../utils/soundFx';

interface PuzzleModalProps {
  levelIndex: number;
  onSolved: () => void;
  onClose: () => void;
}

export const PuzzleModal: React.FC<PuzzleModalProps> = ({
  levelIndex,
  onSolved,
  onClose,
}) => {
  // Stage 1: Among Us-style Book Slot Sorting
  const [bookOrder, setBookOrder] = useState<string[]>([]);
  // Stage 2: Among Us-style Wire Matching
  const [selectedLeftWire, setSelectedLeftWire] = useState<string | null>(null);
  const [connectedWires, setConnectedWires] = useState<string[]>([]);
  // Stage 3: Among Us-style Evidence Calibration
  const [pinnedTags, setPinnedTags] = useState<string[]>([]);
  // Stage 4: Among Us-style Sample Analyzer
  const [ingredients, setIngredients] = useState<string[]>([]);
  // Stage 5: Among Us-style Breaker Switches
  const [generators, setGenerators] = useState<number[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  const handleBookClick = (vol: string) => {
    soundFx.playClick();
    setErrorMsg('');
    const expected = ['Vol I: Origins', 'Vol II: Footsteps', 'Vol III: Cipher', 'Vol IV: Archive'];
    if (bookOrder.includes(vol)) return;
    const next = [...bookOrder, vol];
    if (expected[next.length - 1] !== vol) {
      soundFx.playError();
      setBookOrder([]);
      setErrorMsg('Sequence reset! Tap volumes in order: I → II → III → IV.');
      return;
    }
    setBookOrder(next);
    if (next.length === 4) {
      soundFx.playSuccess();
      window.setTimeout(onSolved, 450);
    }
  };

  const handleRightWireClick = (wireColor: string) => {
    if (!selectedLeftWire) {
      setErrorMsg('First tap a colored wire on the left side.');
      return;
    }
    setErrorMsg('');
    if (selectedLeftWire === wireColor) {
      soundFx.playPickup();
      const next = [...connectedWires, wireColor];
      setConnectedWires(next);
      setSelectedLeftWire(null);
      if (next.length === 3) {
        soundFx.playSuccess();
        window.setTimeout(onSolved, 450);
      }
    } else {
      soundFx.playError();
      setSelectedLeftWire(null);
      setErrorMsg('Wire mismatch! Connect matching signal colors.');
    }
  };

  const handleTagClick = (tag: string) => {
    soundFx.playClick();
    if (pinnedTags.includes(tag)) return;
    const next = [...pinnedTags, tag];
    setPinnedTags(next);
    if (next.length === 3) {
      soundFx.playSuccess();
      window.setTimeout(onSolved, 450);
    }
  };

  const handleToggleIngredient = (ing: string) => {
    soundFx.playClick();
    setErrorMsg('');
    setIngredients((prev) =>
      prev.includes(ing) ? prev.filter((x) => x !== ing) : [...prev, ing]
    );
  };

  const handleSynthesize = () => {
    const req = ['Roasted Semolina', 'Mustard Seeds', 'Curry Leaves'];
    if (req.every((r) => ingredients.includes(r)) && ingredients.length === 3) {
      soundFx.playSuccess();
      window.setTimeout(onSolved, 450);
    } else {
      soundFx.playError();
      setErrorMsg('Sample rejected! Select only Roasted Semolina, Mustard Seeds, and Curry Leaves.');
    }
  };

  const handleGenClick = (num: number) => {
    soundFx.playClick();
    setErrorMsg('');
    if (num !== generators.length + 1) {
      soundFx.playError();
      setGenerators([]);
      setErrorMsg('Breaker tripped! Flip switches in order: 01 → 02 → 03.');
      return;
    }
    const next = [...generators, num];
    setGenerators(next);
    if (next.length === 3) {
      soundFx.playSuccess();
      window.setTimeout(onSolved, 450);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border-2 border-[#C5A15A]/70 bg-[#17191E] p-4 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            {levelIndex === 1 && <Clock className="h-5 w-5 text-[#C5A15A]" />}
            {levelIndex === 2 && <FileSearch className="h-5 w-5 text-[#C5A15A]" />}
            {levelIndex === 4 && <FlaskConical className="h-5 w-5 text-[#C5A15A]" />}
            {levelIndex === 5 && <Zap className="h-5 w-5 text-[#C5A15A]" />}
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#C5A15A]">
                Interactive Task Panel
              </p>
              <h3 className="font-display text-xl font-bold text-[#F5F5F5]">
                {levelIndex === 1 && 'Sort Library Volumes'}
                {levelIndex === 2 && 'Fix Archive Wiring'}
                {levelIndex === 3 && 'Pin Evidence Wall'}
                {levelIndex === 4 && 'Analyze Food Sample'}
                {levelIndex === 5 && 'Restore Bunker Breakers'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#202B3A] text-[#F5F5F5] hover:border-[#C5A15A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {levelIndex === 1 && (
            <>
              <p className="text-sm text-[#E8DDC5]/85">
                Tap the volumes in ascending order (Vol I → Vol IV) to unlock the 3D chasm bridge.
              </p>
              <div className="grid grid-cols-2 gap-3">
                {['Vol III: Cipher', 'Vol I: Origins', 'Vol IV: Archive', 'Vol II: Footsteps'].map((vol) => {
                  const done = bookOrder.includes(vol);
                  return (
                    <button
                      key={vol}
                      type="button"
                      onClick={() => handleBookClick(vol)}
                      className={`rounded-lg border px-3 py-3.5 text-xs font-bold transition-transform active:scale-95 ${
                        done
                          ? 'border-[#C5A15A] bg-[#C5A15A] text-[#17191E]'
                          : 'border-white/15 bg-[#202B3A] text-[#F5F5F5] hover:border-[#C5A15A]'
                      }`}
                    >
                      {vol}
                    </button>
                  );
                })}
              </div>
              <p className="font-mono text-xs text-[#C5A15A]">Slots Filled: {bookOrder.length}/4</p>
            </>
          )}

          {levelIndex === 2 && (
            <>
              <p className="text-sm text-[#E8DDC5]/85">
                Tap a wire on the left, then tap its matching color on the right to decode Vamshi&apos;s archive log.
              </p>
              <div className="grid grid-cols-2 gap-6 rounded-lg border border-white/10 bg-[#121419] p-4">
                <div className="space-y-3">
                  {[
                    { id: 'GOLD', color: 'bg-[#C5A15A] text-[#17191E]' },
                    { id: 'BLUE', color: 'bg-sky-500 text-slate-950' },
                    { id: 'CRIMSON', color: 'bg-rose-500 text-white' },
                  ].map((w) => {
                    const done = connectedWires.includes(w.id);
                    const picked = selectedLeftWire === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        disabled={done}
                        onClick={() => {
                          soundFx.playClick();
                          setSelectedLeftWire(w.id);
                          setErrorMsg('');
                        }}
                        className={`w-full rounded-md px-3 py-2.5 font-mono text-xs font-bold transition-all ${w.color} ${
                          picked ? 'ring-2 ring-white scale-105' : ''
                        } ${done ? 'opacity-40' : ''}`}
                      >
                        {w.id} {done ? '✓' : '→'}
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-3">
                  {[
                    { id: 'BLUE', color: 'bg-sky-500 text-slate-950' },
                    { id: 'CRIMSON', color: 'bg-rose-500 text-white' },
                    { id: 'GOLD', color: 'bg-[#C5A15A] text-[#17191E]' },
                  ].map((w) => {
                    const done = connectedWires.includes(w.id);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        disabled={done}
                        onClick={() => handleRightWireClick(w.id)}
                        className={`w-full rounded-md px-3 py-2.5 font-mono text-xs font-bold transition-all ${w.color} ${
                          done ? 'opacity-40' : 'hover:brightness-110'
                        }`}
                      >
                        {done ? 'LINKED ✓' : `← ${w.id}`}
                      </button>
                    );
                  })}
                </div>
              </div>
              {connectedWires.length === 3 && (
                <p className="font-mono text-xs text-emerald-400">
                  DECODED MESSAGE: &quot;Missing you&quot;
                </p>
              )}
            </>
          )}

          {levelIndex === 3 && (
            <>
              <p className="text-sm text-[#E8DDC5]/85">
                Tap each recovered clue card to pin it onto the Secret Identity wall.
              </p>
              <div className="space-y-2.5">
                {['Codeword: MOMO', 'Candid Polaroids', 'Archive Thread Link'].map((tag) => {
                  const pinned = pinnedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleTagClick(tag)}
                      className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-xs font-bold ${
                        pinned
                          ? 'border-[#C5A15A] bg-[#C5A15A] text-[#17191E]'
                          : 'border-white/15 bg-[#202B3A] text-[#F5F5F5] hover:border-[#C5A15A]'
                      }`}
                    >
                      <span>{tag}</span>
                      {pinned && <Check className="h-4 w-4" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {levelIndex === 4 && (
            <>
              <p className="text-sm text-[#E8DDC5]/85">
                Load the 3 Upma ingredients into the sample tray, then press PROCESS.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  'Roasted Semolina',
                  'Chocolate Syrup',
                  'Mustard Seeds',
                  'Maple Glaze',
                  'Curry Leaves',
                  'Soda Water',
                ].map((ing) => {
                  const active = ingredients.includes(ing);
                  return (
                    <button
                      key={ing}
                      type="button"
                      onClick={() => handleToggleIngredient(ing)}
                      className={`rounded-lg border px-3 py-2.5 text-xs font-semibold ${
                        active
                          ? 'border-[#C5A15A] bg-[#C5A15A]/25 text-[#F5F5F5]'
                          : 'border-white/15 bg-[#202B3A] text-[#E8DDC5] hover:border-[#C5A15A]'
                      }`}
                    >
                      {ing}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleSynthesize}
                className="w-full rounded-lg bg-[#C5A15A] py-3 text-sm font-bold uppercase tracking-wider text-[#17191E] hover:bg-[#d8b772]"
              >
                Process Sample
              </button>
            </>
          )}

          {levelIndex === 5 && (
            <>
              <p className="text-sm text-[#E8DDC5]/85">
                Flip all 3 power breakers UP in sequence (01 → 02 → 03) to power the vault terminal.
              </p>
              <div className="grid grid-cols-3 gap-3">
                {[1, 2, 3].map((num) => {
                  const on = generators.includes(num);
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleGenClick(num)}
                      className={`flex flex-col items-center justify-center rounded-lg border py-5 font-mono text-sm font-bold transition-all ${
                        on
                          ? 'border-emerald-500 bg-emerald-950/75 text-emerald-300'
                          : 'border-white/15 bg-[#202B3A] text-[#F5F5F5] hover:border-[#C5A15A]'
                      }`}
                    >
                      <span>GEN-0{num}</span>
                      <span className="mt-1 text-[10px]">{on ? 'ONLINE' : 'OFFLINE'}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {errorMsg && (
            <p className="rounded-lg border border-[#A83A3A] bg-[#A83A3A]/20 px-3 py-2 text-xs text-[#F5F5F5]">
              {errorMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

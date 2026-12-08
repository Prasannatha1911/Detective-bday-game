import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, ChevronLeft, SkipForward } from 'lucide-react';
import { soundFx } from '../utils/soundFx';

interface IntroStorySceneProps {
  onComplete: () => void;
}

interface StorySlide {
  id: number;
  chapter: string;
  title: string;
  caption: string;
  durationMs: number;
}

const STORY_SLIDES: StorySlide[] = [
  {
    id: 0,
    chapter: '11:42 PM · ENCRYPTED DISPATCH',
    title: 'The Unknown Signal',
    caption:
      'Late into a stormy December night, a single encrypted message cut through the radio static—bearing no sender, only coordinates to a forgotten headquarters.',
    durationMs: 6800,
  },
  {
    id: 1,
    chapter: '11:54 PM · COBBLESTONE STREET',
    title: 'Into the Midnight Rain',
    caption:
      'With a brass flashlight in hand and a leather satchel at their side, the detective walked through the pouring rain toward the locked iron gates.',
    durationMs: 6800,
  },
  {
    id: 2,
    chapter: '11:58 PM · DETECTIVE HEADQUARTERS',
    title: 'An Unbolted Door',
    caption:
      'The heavy oak door swung open without a sound. Upstairs, a single warm lamp flickered behind the arched window—as if someone had been waiting.',
    durationMs: 6800,
  },
  {
    id: 3,
    chapter: '12:00 AM · STAGE 00',
    title: 'Case File #009',
    caption:
      'Resting on the mahogany desk lay a sealed envelope stamped #009. Six locked stages stand between tonight and the secret hidden inside.',
    durationMs: 7500,
  },
];

// Deterministic raindrop positions for smooth zero-flicker animation
const RAIN_DROPS = Array.from({ length: 28 }, (_, idx) => ({
  id: idx,
  left: ((idx * 37) % 98) + 1,
  delay: ((idx * 19) % 20) * 0.08,
  duration: 0.75 + (idx % 5) * 0.14,
}));

export const IntroStoryScene: React.FC<IntroStorySceneProps> = ({ onComplete }) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const currentSlide = STORY_SLIDES[slideIdx];
  const isLast = slideIdx === STORY_SLIDES.length - 1;

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => {
      if (slideIdx < STORY_SLIDES.length - 1) {
        soundFx.playClick();
        setSlideIdx((prev) => prev + 1);
      }
    }, currentSlide.durationMs);
    return () => window.clearTimeout(timer);
  }, [slideIdx, paused, currentSlide.durationMs]);

  const handleNext = () => {
    soundFx.playClick();
    if (isLast) {
      onComplete();
    } else {
      setSlideIdx((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (slideIdx === 0) return;
    soundFx.playClick();
    setPaused(true);
    setSlideIdx((prev) => Math.max(0, prev - 1));
  };

  return (
    <div className="relative flex h-[100dvh] w-[100dvw] flex-col justify-between overflow-hidden bg-[#090b10] text-[#F5F5F5] select-none">
      {/* Subtle Ambient Rain Layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-45">
        {RAIN_DROPS.map((drop) => (
          <motion.div
            key={drop.id}
            initial={{ y: '-12vh', opacity: 0 }}
            animate={{ y: '112vh', opacity: [0, 0.75, 0] }}
            transition={{
              repeat: Infinity,
              duration: drop.duration,
              delay: drop.delay,
              ease: 'linear',
            }}
            style={{ left: `${drop.left}%` }}
            className="absolute top-0 h-10 w-[1.5px] rotate-[10deg] bg-gradient-to-b from-transparent via-[#9cc2e6]/70 to-transparent"
          />
        ))}
      </div>

      {/* Top Cinematic Header Bar (safe-area aware) */}
      <div
        style={{
          paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
        className="relative z-20 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-[#C5A15A] sm:text-xs">
            Prologue · Case File #009
          </span>
          <div className="hidden items-center gap-1.5 sm:flex">
            {STORY_SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to scene ${i + 1}`}
                onClick={() => {
                  soundFx.playClick();
                  setPaused(true);
                  setSlideIdx(i);
                }}
                className={`h-1.5 rounded-full transition-all ${
                  i === slideIdx
                    ? 'w-7 bg-[#C5A15A]'
                    : i < slideIdx
                    ? 'w-3 bg-[#C5A15A]/55'
                    : 'w-3 bg-white/20'
                }`}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onComplete();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#17191E]/90 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#E8DDC5] hover:border-[#C5A15A] hover:text-white"
        >
          <span>Skip</span>
          <SkipForward className="h-3.5 w-3.5 text-[#C5A15A]" />
        </button>
      </div>

      {/* Center Animated Story Stage (scales cleanly in mobile landscape & desktop) */}
      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-3 py-2 sm:px-6">
        <div className="relative flex h-full max-h-[340px] w-full max-w-3xl items-center justify-center overflow-hidden rounded-xl border border-[#C5A15A]/30 bg-gradient-to-b from-[#121621] via-[#0e1118] to-[#080a0e] shadow-2xl sm:max-h-[400px]">
          <AnimatePresence mode="wait">
            {slideIdx === 0 && (
              <motion.svg
                key="scene-0"
                viewBox="0 0 800 380"
                className="h-full w-full"
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.65 }}
              >
                {/* Night Sky & Distant Noir Skyline */}
                <defs>
                  <radialGradient id="signalGlow" cx="50%" cy="55%" r="48%">
                    <stop offset="0%" stopColor="#C5A15A" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#090b10" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <rect width="800" height="380" fill="#0d111a" />
                <ellipse cx="400" cy="210" rx="310" ry="150" fill="url(#signalGlow)" />

                {/* Distant City Silhouettes */}
                <g fill="#151b28">
                  <rect x="30" y="130" width="75" height="250" />
                  <rect x="115" y="95" width="90" height="285" />
                  <rect x="220" y="150" width="68" height="230" />
                  <rect x="515" y="140" width="85" height="240" />
                  <rect x="615" y="85" width="95" height="295" />
                  <rect x="720" y="135" width="65" height="245" />
                </g>

                {/* Pulsing Radio Tower Signals */}
                <motion.circle
                  cx="400"
                  cy="140"
                  r="42"
                  fill="none"
                  stroke="#C5A15A"
                  strokeWidth="2"
                  initial={{ scale: 0.4, opacity: 0.9 }}
                  animate={{ scale: 2.8, opacity: 0 }}
                  transition={{ repeat: Infinity, duration: 2.4, ease: 'easeOut' }}
                  style={{ originX: '400px', originY: '140px' }}
                />
                <motion.circle
                  cx="400"
                  cy="140"
                  r="42"
                  fill="none"
                  stroke="#C5A15A"
                  strokeWidth="1.5"
                  initial={{ scale: 0.4, opacity: 0.8 }}
                  animate={{ scale: 2.8, opacity: 0 }}
                  transition={{ repeat: Infinity, duration: 2.4, delay: 1.1, ease: 'easeOut' }}
                  style={{ originX: '400px', originY: '140px' }}
                />

                {/* Incoming Encrypted Dispatch Terminal Card */}
                <motion.g
                  initial={{ y: 24, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.7, delay: 0.25 }}
                >
                  <rect x="235" y="110" width="330" height="175" rx="14" fill="#161b24" stroke="#C5A15A" strokeWidth="2.5" />
                  <rect x="255" y="132" width="290" height="106" rx="8" fill="#0b0f16" stroke="#2c3a4f" strokeWidth="1.5" />
                  <text x="400" y="166" textAnchor="middle" fill="#C5A15A" fontSize="14" fontFamily="monospace" fontWeight="bold">
                    INCOMING ENCRYPTED SIGNAL
                  </text>
                  <motion.text
                    x="400"
                    y="196"
                    textAnchor="middle"
                    fill="#F5F5F5"
                    fontSize="20"
                    fontFamily="Georgia, serif"
                    fontWeight="bold"
                    animate={{ opacity: [0.55, 1, 0.55] }}
                    transition={{ repeat: Infinity, duration: 1.8 }}
                  >
                    CASE FILE #009
                  </motion.text>
                  <text x="400" y="220" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="monospace">
                    LOC: OLD MANOR HQ · REPORT AT MIDNIGHT
                  </text>
                  <circle cx="275" cy="260" r="5" fill="#34d399" />
                  <text x="290" y="264" fill="#E8DDC5" fontSize="11" fontFamily="monospace">
                    TRACE LOCKED · READY TO DEPART
                  </text>
                </motion.g>
              </motion.svg>
            )}

            {slideIdx === 1 && (
              <motion.svg
                key="scene-1"
                viewBox="0 0 800 380"
                className="h-full w-full"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
              >
                <defs>
                  <radialGradient id="lampCone" cx="50%" cy="0%" r="90%">
                    <stop offset="0%" stopColor="#ffe09e" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#0b0e14" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="flashCone" x1="0%" y1="50%" x2="100%" y2="50%">
                    <stop offset="0%" stopColor="#fef08a" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <rect width="800" height="380" fill="#0b0e15" />

                {/* Distant Manor Iron Gates on the Right */}
                <g fill="#161b26" stroke="#2c3548" strokeWidth="2">
                  <rect x="615" y="130" width="22" height="175" />
                  <rect x="745" y="130" width="22" height="175" />
                  <path d="M637 165 Q691 115 745 165" fill="none" stroke="#C5A15A" strokeWidth="3" />
                  <line x1="665" y1="148" x2="665" y2="305" />
                  <line x1="691" y1="140" x2="691" y2="305" />
                  <line x1="717" y1="148" x2="717" y2="305" />
                </g>

                {/* Streetlamp & Warm Pool of Light */}
                <rect x="190" y="70" width="8" height="235" fill="#202836" />
                <circle cx="194" cy="70" r="11" fill="#ffe49e" />
                <polygon points="194,75 80,305 310,305" fill="url(#lampCone)" />

                {/* Wet Cobblestone Pavement */}
                <rect x="0" y="302" width="800" height="78" fill="#141822" />
                <ellipse cx="194" cy="316" rx="95" ry="10" fill="#C5A15A" opacity="0.16" />

                {/* Walking Detective Silhouette (Trench Coat + Fedora + Flashlight Beam) */}
                <motion.g
                  initial={{ x: 95 }}
                  animate={{ x: 470 }}
                  transition={{ duration: 6.0, ease: 'easeInOut' }}
                >
                  <motion.g
                    animate={{ y: [0, -4, 0, -4, 0] }}
                    transition={{ repeat: Infinity, duration: 0.9 }}
                  >
                    {/* Flashlight Cone */}
                    <polygon points="48,185 245,142 245,232" fill="url(#flashCone)" />
                    {/* Ground Shadow */}
                    <ellipse cx="16" cy="242" rx="34" ry="7" fill="#000" opacity="0.55" />
                    {/* Legs */}
                    <rect x="2" y="192" width="11" height="46" rx="5" fill="#171c26" />
                    <rect x="19" y="192" width="11" height="46" rx="5" fill="#1f2634" />
                    {/* Camel Trench Coat */}
                    <path d="M-8,122 L40,122 L48,200 L-16,200 Z" fill="#b8935c" />
                    <path d="M-6,122 L38,122 L44,148 L-12,148 Z" fill="#8f6e3e" />
                    <rect x="-10" y="160" width="52" height="7" fill="#2a1d17" />
                    {/* Head & Fedora */}
                    <circle cx="16" cy="100" r="17" fill="#f0cfb0" />
                    <ellipse cx="16" cy="88" rx="30" ry="5" fill="#1c202a" />
                    <rect x="1" y="68" width="30" height="20" rx="5" fill="#1c202a" />
                    <rect x="1" y="81" width="30" height="4.5" fill="#C5A15A" />
                    {/* Flashlight Arm */}
                    <rect x="28" y="138" width="22" height="10" rx="4" fill="#b8935c" transform="rotate(-12 28 138)" />
                  </motion.g>
                </motion.g>
              </motion.svg>
            )}

            {slideIdx === 2 && (
              <motion.svg
                key="scene-2"
                viewBox="0 0 800 380"
                className="h-full w-full"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
              >
                <defs>
                  <radialGradient id="doorGlow" cx="50%" cy="60%" r="55%">
                    <stop offset="0%" stopColor="#ffcf7d" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#0a0d14" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <rect width="800" height="380" fill="#0d1018" />

                {/* Headquarters Stone Facade */}
                <rect x="140" y="38" width="520" height="300" rx="8" fill="#171d29" stroke="#2c3648" strokeWidth="2" />

                {/* Upstairs Glowing Arched Detective Window */}
                <path d="M345 140 L345 88 A55 55 0 0 1 455 88 L455 140 Z" fill="#26364c" stroke="#C5A15A" strokeWidth="2.5" />
                <motion.path
                  d="M352 136 L352 90 A48 48 0 0 1 448 90 L448 136 Z"
                  fill="#ffcf7d"
                  animate={{ opacity: [0.3, 0.85, 0.7] }}
                  transition={{ duration: 2.2, repeat: Infinity, repeatType: 'reverse' }}
                />
                <line x1="400" y1="42" x2="400" y2="140" stroke="#171d29" strokeWidth="4" />
                <line x1="348" y1="100" x2="452" y2="100" stroke="#171d29" strokeWidth="4" />

                {/* Opening Oak Entrance Doorway */}
                <rect x="350" y="182" width="100" height="156" fill="#090b10" stroke="#C5A15A" strokeWidth="2" />
                <ellipse cx="400" cy="270" rx="140" ry="90" fill="url(#doorGlow)" />
                <motion.rect
                  x="352"
                  y="184"
                  width="96"
                  height="152"
                  fill="#4d3221"
                  stroke="#C5A15A"
                  strokeWidth="1.5"
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0.22 }}
                  transition={{ duration: 2.0, delay: 0.5, ease: 'easeInOut' }}
                  style={{ originX: '352px' }}
                />

                {/* Detective Stepping Into the Warm Light */}
                <motion.g
                  initial={{ x: 250, opacity: 0.9 }}
                  animate={{ x: 376, opacity: 1 }}
                  transition={{ duration: 2.8, delay: 0.7, ease: 'easeOut' }}
                >
                  <path d="M8,248 L40,248 L46,312 L2,312 Z" fill="#b8935c" />
                  <circle cx="24" cy="230" r="13" fill="#f0cfb0" />
                  <ellipse cx="24" cy="221" rx="22" ry="4" fill="#1c202a" />
                  <rect x="13" y="206" width="22" height="15" rx="3" fill="#1c202a" />
                </motion.g>

                <rect x="0" y="336" width="800" height="44" fill="#11151d" />
              </motion.svg>
            )}

            {slideIdx === 3 && (
              <motion.svg
                key="scene-3"
                viewBox="0 0 800 380"
                className="h-full w-full"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
              >
                <defs>
                  <radialGradient id="deskLamp" cx="35%" cy="35%" r="60%">
                    <stop offset="0%" stopColor="#ffe49e" stopOpacity="0.58" />
                    <stop offset="100%" stopColor="#141110" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <rect width="800" height="380" fill="#141110" />
                <ellipse cx="370" cy="215" rx="310" ry="165" fill="url(#deskLamp)" />

                {/* Mahogany Detective Desk Surface */}
                <rect x="85" y="215" width="630" height="165" rx="10" fill="#462b1b" stroke="#6b452c" strokeWidth="2.5" />

                {/* Brass Banker's Desk Lamp on Left */}
                <g transform="translate(175, 110)">
                  <rect x="-26" y="108" width="52" height="12" rx="4" fill="#C5A15A" />
                  <rect x="-5" y="40" width="10" height="70" fill="#C5A15A" />
                  <path d="M-32,42 Q0,10 38,42 Z" fill="#ffe49e" stroke="#C5A15A" strokeWidth="2.5" />
                </g>

                {/* Brass Key & Old Manor Photo */}
                <motion.g
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.8, delay: 0.4 }}
                >
                  <rect x="520" y="242" width="110" height="82" rx="4" fill="#e8ddc5" transform="rotate(8 575 283)" />
                  <rect x="530" y="250" width="90" height="58" fill="#2b374a" transform="rotate(8 575 283)" />
                  <circle cx="245" cy="285" r="14" fill="none" stroke="#C5A15A" strokeWidth="5" />
                  <rect x="257" y="282" width="38" height="6" rx="2" fill="#C5A15A" />
                  <rect x="282" y="288" width="6" height="9" fill="#C5A15A" />
                </motion.g>

                {/* Central Wax-Sealed Envelope (#009) */}
                <motion.g
                  initial={{ scale: 0.86, y: 18, opacity: 0 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  transition={{ duration: 0.75, delay: 0.25 }}
                >
                  <rect x="315" y="226" width="175" height="114" rx="6" fill="#E8DDC5" stroke="#C5A15A" strokeWidth="2.5" />
                  <polyline points="315,226 402,286 490,226" fill="none" stroke="#b99c6b" strokeWidth="2.5" />
                  <motion.circle
                    cx="402"
                    cy="284"
                    r="17"
                    fill="#9b2c2c"
                    stroke="#C5A15A"
                    strokeWidth="2"
                    animate={{ scale: [1, 1.08, 1] }}
                    transition={{ repeat: Infinity, duration: 2.2 }}
                    style={{ originX: '402px', originY: '284px' }}
                  />
                  <text x="402" y="288" textAnchor="middle" fill="#F5F5F5" fontSize="10" fontFamily="monospace" fontWeight="bold">
                    #009
                  </text>
                </motion.g>
              </motion.svg>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Narrative Caption & Controls (compact & mobile-landscape safe) */}
      <div
        style={{
          paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
        className="relative z-20 mx-auto w-full max-w-3xl"
      >
        <div className="rounded-xl border border-[#C5A15A]/45 bg-[#14171E]/95 px-4 py-3 shadow-2xl sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C5A15A] sm:text-xs">
              {currentSlide.chapter}
            </span>
            <span className="font-mono text-[10px] text-[#E8DDC5]/65 sm:text-xs">
              {slideIdx + 1} / {STORY_SLIDES.length}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.3 }}
            >
              <h2 className="mt-1 font-display text-base font-bold text-[#F5F5F5] sm:text-xl">
                {currentSlide.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#E8DDC5]/90 sm:text-sm">
                {currentSlide.caption}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
            <button
              type="button"
              disabled={slideIdx === 0}
              onClick={handlePrev}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#202B3A]/80 px-3 py-1.5 text-xs font-semibold text-[#E8DDC5] hover:border-[#C5A15A] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Back
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C5A15A] px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#17191E] shadow-lg transition-transform hover:scale-105 hover:bg-[#d8b772] sm:px-5 sm:py-2"
            >
              <span>{isLast ? 'Enter Headquarters' : 'Next'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

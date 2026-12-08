import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  FileText,
  FolderTree,
  ListChecks,
  X,
} from 'lucide-react';
import { BirthdayConfig } from '../types/game';
import { buildRobloxScripts } from '../data/robloxScripts';

interface RobloxCodeVaultProps {
  birthdayConfig: BirthdayConfig;
  onUpdateBirthdayConfig: (next: BirthdayConfig) => void;
  onClose: () => void;
}

export const RobloxCodeVault: React.FC<RobloxCodeVaultProps> = ({
  birthdayConfig,
  onUpdateBirthdayConfig,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'scripts' | 'setup' | 'letters'>('scripts');
  const scripts = useMemo(() => buildRobloxScripts(birthdayConfig), [birthdayConfig]);
  const [selectedId, setSelectedId] = useState<string>(scripts[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeScript = scripts.find((s) => s.id === selectedId) || scripts[0];

  const handleCopy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleLetterChange = (index: number, field: 'friendName' | 'letterContent', val: string) => {
    const updatedLetters = birthdayConfig.letters.map((l) =>
      l.index === index ? { ...l, [field]: val } : l
    );
    onUpdateBirthdayConfig({
      ...birthdayConfig,
      letters: updatedLetters,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Roblox Studio Luau Code and Setup"
    >
      <div className="flex h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-[#C5A15A]/50 bg-[#17191E] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#202B3A]/70 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F5F5F5]">
              Roblox Studio Luau Code &amp; Setup Vault
            </h2>
            <p className="text-xs text-[#E8DDC5]/80">
              15 complete, error-free Luau scripts + Command Bar world builder for CASE FILE #009
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-[#17191E] p-1">
              <button
                type="button"
                onClick={() => setActiveTab('scripts')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'scripts'
                    ? 'bg-[#C5A15A] text-[#17191E]'
                    : 'text-[#E8DDC5] hover:text-white'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Luau Scripts (15)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('setup')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'setup'
                    ? 'bg-[#C5A15A] text-[#17191E]'
                    : 'text-[#E8DDC5] hover:text-white'
                }`}
              >
                <ListChecks className="h-3.5 w-3.5" />
                Beginner Setup Guide
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('letters')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'letters'
                    ? 'bg-[#C5A15A] text-[#17191E]'
                    : 'text-[#E8DDC5] hover:text-white'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Edit {birthdayConfig.letters.length} Letters &amp; Name
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Roblox Code Vault"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#17191E] text-[#F5F5F5] hover:border-[#C5A15A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {activeTab === 'scripts' && (
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <aside className="w-full shrink-0 overflow-y-auto border-b border-white/10 bg-[#14161B] p-3 md:w-72 md:border-b-0 md:border-r">
              <div className="space-y-1">
                {scripts.map((s) => {
                  const selected = s.id === activeScript.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedId(s.id)}
                      className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors ${
                        selected
                          ? 'bg-[#202B3A] text-[#F5F5F5]'
                          : 'text-[#E8DDC5]/75 hover:bg-white/5 hover:text-[#F5F5F5]'
                      }`}
                    >
                      <p className="truncate font-mono text-xs font-semibold text-[#C5A15A]">
                        {s.name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] opacity-80">
                        {s.scriptType} · {s.studioPath.split(' ')[0]}
                      </p>
                    </button>
                  );
                })}
              </div>
            </aside>

            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#1B1F27] px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-bold text-[#C5A15A]">
                    {activeScript.studioPath}
                  </p>
                  <p className="mt-0.5 text-xs text-[#E8DDC5]/80">
                    {activeScript.summary}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(activeScript.id, activeScript.code)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#C5A15A] px-3.5 py-2 text-xs font-bold text-[#17191E] hover:bg-[#d8b772] whitespace-nowrap"
                  >
                    {copiedId === activeScript.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Code
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(activeScript.name, activeScript.code)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#202B3A] px-3.5 py-2 text-xs font-semibold text-[#F5F5F5] hover:border-[#C5A15A] whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-auto bg-[#0F1115] p-5">
                <pre className="font-mono text-xs leading-relaxed text-[#E8DDC5]">
                  <code>{activeScript.code}</code>
                </pre>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'setup' && (
          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            <div className="mx-auto max-w-3xl space-y-6">
              <div className="rounded-xl border border-[#C5A15A]/40 bg-[#202B3A]/50 p-5">
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#C5A15A]">
                  <FolderTree className="h-5 w-5" />
                  Exact Step-by-Step Roblox Studio Setup (Zero Errors)
                </h3>
                <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-[#E8DDC5]">
                  <li>
                    Open <strong>Roblox Studio</strong> and create a new <strong>Baseplate</strong> project (save it as <code className="font-mono text-[#C5A15A]">CASE FILE #009</code>).
                  </li>
                  <li>
                    Go to <strong>View → Command Bar</strong>. Copy <code className="font-mono text-[#C5A15A]">00_BuildCaseFile009.commandbar.luau</code>, paste it into the Command Bar at the bottom, and press <strong>Enter</strong> once. This builds all 7 levels, checkpoints, moving platform, lasers, the single central crate with 18 envelopes, hidden <code className="font-mono text-[#C5A15A]">BirthdayAssets</code>, and <code className="font-mono text-[#C5A15A]">ReplicatedStorage</code> folders automatically.
                  </li>
                  <li>
                    Inside <strong>ReplicatedStorage → Modules</strong>, insert 4 <strong>ModuleScript</strong>s named exactly: <code className="font-mono text-[#C5A15A]">GameConfig</code>, <code className="font-mono text-[#C5A15A]">QuestionConfig</code>, <code className="font-mono text-[#C5A15A]">LetterConfig</code>, and <code className="font-mono text-[#C5A15A]">DialogueConfig</code>, and paste their matching scripts.
                  </li>
                  <li>
                    Inside <strong>ServerScriptService</strong>, insert 6 <strong>ModuleScript</strong>s (<code className="font-mono text-[#C5A15A]">QuestionAnswers</code>, <code className="font-mono text-[#C5A15A]">InventoryManager</code>, <code className="font-mono text-[#C5A15A]">LevelManager</code>, <code className="font-mono text-[#C5A15A]">PuzzleManager</code>, <code className="font-mono text-[#C5A15A]">EnvelopeManager</code>, <code className="font-mono text-[#C5A15A]">BirthdayRevealManager</code>) and 1 normal <strong>Script</strong> named <code className="font-mono text-[#C5A15A]">GameManager</code>.
                  </li>
                  <li>
                    Inside <strong>StarterPlayer → StarterPlayerScripts</strong>, insert 1 <strong>ModuleScript</strong> (<code className="font-mono text-[#C5A15A]">UIBuilder</code>) and 2 <strong>LocalScript</strong>s (<code className="font-mono text-[#C5A15A]">InteractionController</code> and <code className="font-mono text-[#C5A15A]">ClientController</code>).
                  </li>
                  <li>
                    Press <strong>Play (F5)</strong> to test everything from Level 0 through the 18-envelope Birthday Reveal! <code className="font-mono text-[#C5A15A]">DEV_MODE_SKIP_DATASTORE = true</code> prevents Studio DataStore errors automatically.
                  </li>
                  <li>
                    Before publishing: open <strong>Edit {birthdayConfig.letters.length} Letters &amp; Name</strong> tab here, verify all {birthdayConfig.letters.length} friends&apos; letters + the birthday girl&apos;s name, then copy the updated <code className="font-mono text-[#C5A15A]">LetterConfig.luau</code> into Roblox Studio. In <strong>File → Game Settings → Places</strong>, set <strong>Max Players = 1</strong> and set access to <strong>Private / Friends Only</strong> so no strangers can join.
                  </li>
                </ol>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'letters' && (
          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            <div className="mx-auto max-w-4xl space-y-6">
              <div className="grid gap-4 rounded-xl border border-[#C5A15A]/40 bg-[#202B3A]/50 p-5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#C5A15A]">
                    Birthday Girl&apos;s Name ([BIRTHDAY_GIRL_NAME])
                  </label>
                  <input
                    type="text"
                    value={birthdayConfig.birthdayGirlName}
                    onChange={(e) =>
                      onUpdateBirthdayConfig({
                        ...birthdayConfig,
                        birthdayGirlName: e.target.value,
                      })
                    }
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#17191E] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#C5A15A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#C5A15A]">
                    Final Personal Message ([BIRTHDAY_PERSONAL_MESSAGE])
                  </label>
                  <input
                    type="text"
                    value={birthdayConfig.personalMessage}
                    onChange={(e) =>
                      onUpdateBirthdayConfig({
                        ...birthdayConfig,
                        personalMessage: e.target.value,
                      })
                    }
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#17191E] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#C5A15A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {birthdayConfig.letters.map((letter) => (
                  <div
                    key={letter.index}
                    className="rounded-xl border border-white/10 bg-[#202B3A]/40 p-4"
                  >
                    <p className="font-mono text-xs font-bold text-[#C5A15A]">
                      Envelope {letter.paddedNumber}
                    </p>
                    <input
                      type="text"
                      value={letter.friendName}
                      onChange={(e) =>
                        handleLetterChange(letter.index, 'friendName', e.target.value)
                      }
                      aria-label={`Friend ${letter.paddedNumber} name`}
                      className="mt-2 w-full rounded-lg border border-white/15 bg-[#17191E] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#C5A15A] focus:outline-none"
                    />
                    <textarea
                      rows={3}
                      value={letter.letterContent}
                      onChange={(e) =>
                        handleLetterChange(letter.index, 'letterContent', e.target.value)
                      }
                      aria-label={`Friend ${letter.paddedNumber} letter content`}
                      className="mt-2 w-full rounded-lg border border-white/15 bg-[#17191E] px-3 py-2 text-xs text-[#E8DDC5] focus:border-[#C5A15A] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

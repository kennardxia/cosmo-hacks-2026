import { useRef, useState } from 'react';
import {
  Check,
  Download,
  FolderPlus,
  Link2,
  Shield,
  Swords,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CustomDeck, GameModeId, SubjectId, YearTierId } from '../types';
import { SUBJECTS, SUBJECT_MAP, YEAR_TIERS, YEAR_TIER_MAP } from '../config/subjects';
import {
  buildCustomDeck,
  encodeDeckToShareUrl,
  exportDeckAsJson,
  parseDeckJsonFile,
  SAMPLE_DECK_TEXT,
} from '../utils/deckCodec';

interface DeckBuilderViewProps {
  decks: CustomDeck[];
  onSaveDeck: (deck: CustomDeck) => void;
  onDeleteDeck: (deckId: string) => void;
  onPlayDeck: (deck: CustomDeck, mode: GameModeId) => void;
}

export function DeckBuilderView({
  decks,
  onSaveDeck,
  onDeleteDeck,
  onPlayDeck,
}: DeckBuilderViewProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState<SubjectId>('science');
  const [yearTier, setYearTier] = useState<YearTierId>('y10-11');
  const [rawText, setRawText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    const { deck, errors: parseErrors } = buildCustomDeck(
      name,
      description,
      subject,
      yearTier,
      rawText
    );
    if (!deck) {
      setErrors(parseErrors);
      return;
    }
    setErrors([]);
    onSaveDeck(deck);
    setName('');
    setDescription('');
    setRawText('');
    setStatusMsg(`Saved "${deck.name}" (${deck.questions.length} questions)!`);
  };

  const handleCopyShareLink = async (deck: CustomDeck) => {
    const url = encodeDeckToShareUrl(deck);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(deck.id);
      setTimeout(() => setCopiedId((prev) => (prev === deck.id ? null : prev)), 2200);
    } catch {
      window.prompt('Copy this shareable deck link:', url);
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      if (file.name.toLowerCase().endsWith('.json')) {
        const res = parseDeckJsonFile(content);
        if (!res.deck) {
          setErrors([res.error ?? 'Failed to parse JSON file.']);
          return;
        }
        setErrors([]);
        onSaveDeck(res.deck);
        setStatusMsg(`Imported "${res.deck.name}" from JSON!`);
      } else {
        setRawText(content);
        if (!name) setName(file.name.replace(/\.[^.]+$/, ''));
        setStatusMsg(`Loaded ${file.name} into the editor — review and click Save Deck.`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display flex items-center gap-2 text-2xl font-bold text-white sm:text-3xl">
            <FolderPlus className="h-6 w-6 text-amber-400" />
            Custom Class Decks
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Build offline study packs from Cambridge revision notes or CSV—no login, server, or AI
            key needed. Share any deck with classmates via a single URL link.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.txt,.json"
          onChange={handleFileImport}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:border-sky-400/50 hover:text-white cursor-pointer"
        >
          <Upload className="h-4 w-4 text-sky-400" />
          Import CSV / JSON
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <form onSubmit={handleCreate} className="glass-panel space-y-4 rounded-3xl p-5 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Deck Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., IGCSE 0620 Organic Chemistry"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Short Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional note for classmates"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Subject Tag</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectId)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Cambridge Year Level
              </label>
              <select
                value={yearTier}
                onChange={(e) => setYearTier(e.target.value as YearTierId)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
              >
                {YEAR_TIERS.map((tier) => (
                  <option key={tier.id} value={tier.id}>
                    {tier.label} · {tier.pathwayName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-300">
                Questions (one per line)
              </label>
              <button
                type="button"
                onClick={() => {
                  setRawText(SAMPLE_DECK_TEXT);
                  if (!name) setName('Cambridge IGCSE Revision Sample');
                }}
                className="text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
              >
                Load Sample Format
              </button>
            </div>
            <p className="mb-2 font-mono text-[11px] text-slate-500">
              Question | Correct | Wrong1 | Wrong2 | Wrong3 | Optional Explanation
            </p>
            <textarea
              rows={7}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Solve 2x = 10 | x = 5 | x = 4 | x = 6 | x = 8 | Divide both sides by 2.\nWhat is H2O? | Water | Oxygen | Hydrogen | Salt | Two hydrogen atoms + one oxygen atom.`}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/70 p-3 font-mono text-xs leading-relaxed text-slate-100 placeholder-slate-600 outline-none focus:border-amber-400"
            />
          </div>

          {errors.length > 0 && (
            <div className="space-y-1 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
              {errors.map((err, i) => (
                <p key={i}>• {err}</p>
              ))}
            </div>
          )}

          {statusMsg && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-200">
              {statusMsg}
            </div>
          )}

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-300 cursor-pointer"
          >
            <FolderPlus className="h-4 w-4" />
            Save Deck Offline
          </button>
        </form>

        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-white">
            Saved Decks ({decks.length})
          </h2>

          {decks.length === 0 ? (
            <div className="glass-panel rounded-3xl border-dashed border-slate-700 p-8 text-center">
              <p className="text-sm font-semibold text-slate-300">No custom decks yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Click &ldquo;Load Sample Format&rdquo; to create a shareable Cambridge revision
                pack in seconds!
              </p>
            </div>
          ) : (
            decks.map((deck) => {
              const sMeta = SUBJECT_MAP[deck.subject];
              const yMeta = YEAR_TIER_MAP[deck.yearTier];
              return (
                <div key={deck.id} className="glass-panel space-y-3 rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${sMeta.badgeClass}`}
                      >
                        {sMeta.shortName} · {yMeta.shortLabel}
                      </span>
                      <h3 className="font-display mt-1.5 text-base font-bold text-white">
                        {deck.name}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {deck.description} · {deck.questions.length} questions
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteDeck(deck.id)}
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                      aria-label={`Delete ${deck.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onPlayDeck(deck, 'tower-defense')}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-sky-400/30 bg-sky-500/20 px-3 py-2 text-xs font-bold text-sky-200 transition hover:bg-sky-500/30 cursor-pointer"
                    >
                      <Shield className="h-3.5 w-3.5" />
                      Bastion TD
                    </button>
                    <button
                      type="button"
                      onClick={() => onPlayDeck(deck, 'boss-rush')}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-violet-400/30 bg-violet-500/20 px-3 py-2 text-xs font-bold text-violet-200 transition hover:bg-violet-500/30 cursor-pointer"
                    >
                      <Swords className="h-3.5 w-3.5" />
                      Boss Rush
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyShareLink(deck)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-amber-400/40 cursor-pointer"
                    >
                      {copiedId === deck.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          Link Copied!
                        </>
                      ) : (
                        <>
                          <Link2 className="h-3.5 w-3.5 text-amber-400" />
                          Copy Share Link
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => exportDeckAsJson(deck)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:text-white cursor-pointer"
                      title="Export JSON file"
                    >
                      <Download className="h-3.5 w-3.5" />
                      JSON
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

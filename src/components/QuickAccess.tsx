import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  BookOpen,
  Bookmark,
  ListOrdered,
  StickyNote,
  BookMarked,
  X,
  Maximize2,
  Plus,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Layers,
  ZoomIn,
  ZoomOut,
  FileText,
  Loader2,
  Sun,
  Moon,
} from 'lucide-react';
import { Study, BibleVerse } from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';
import { BibleExplorerModal } from './BibleExplorerModal';
import { searchBible, RVR1960VerseResult } from '../services/bibleService';

export interface PreviewItem {
  id: string;
  kind: 'verse' | 'point' | 'note' | 'exegesis' | 'bible';
  label: string;
  title: string;
  body: string;
  markdown?: boolean;
}

type SheetKind = 'citas' | 'bosquejo' | 'notas' | 'biblia' | null;

export type QuickActionKey = 'buscar' | 'pasaje' | 'citas' | 'bosquejo' | 'notas' | 'biblia';

interface QuickAccessProps {
  study: Study;
  onAddVerse?: (verse: BibleVerse) => void;
  variant?: 'normal' | 'pulpit';
  onOpenNotesPanel?: () => void;
  triggerAction?: { key: QuickActionKey; seq: number } | null;
}

const norm = (s: string) =>
  (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const buildStudyItems = (study: Study) => {
  const verses: PreviewItem[] = [];
  if (study.mainVerse?.reference) {
    verses.push({
      id: 'main',
      kind: 'verse',
      label: `Pasaje central · ${study.mainVerse.version}`,
      title: study.mainVerse.reference,
      body: study.mainVerse.text,
    });
  }
  study.relatedVerses.forEach(v =>
    verses.push({ id: v.id, kind: 'verse', label: `Cita de apoyo · ${v.version}`, title: v.reference, body: v.text })
  );

  const points: PreviewItem[] = study.outlinePoints.map(p => ({
    id: p.id,
    kind: 'point',
    label: `Punto ${p.number}${p.scriptureRef ? ` · ${p.scriptureRef}` : ''}`,
    title: p.title,
    body: p.content,
  }));

  const notes: PreviewItem[] = study.quickNotes
    .filter(n => !n.isArchived)
    .map(n => ({ id: n.id, kind: 'note', label: n.tag || 'Nota rápida', title: n.tag || 'Nota', body: n.text }));

  if (study.detailedNotes?.trim()) {
    notes.push({
      id: 'exegesis',
      kind: 'exegesis',
      label: 'Notas exegéticas',
      title: 'Apuntes y contexto',
      body: study.detailedNotes,
      markdown: true,
    });
  }

  return { verses, points, notes };
};

const bibleToItem = (r: RVR1960VerseResult): PreviewItem => ({
  id: `bible-${r.reference}`,
  kind: 'bible',
  label: 'Biblia · RVR1960',
  title: r.reference,
  body: r.text,
});

const bibleToVerse = (r: RVR1960VerseResult): BibleVerse => ({
  id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  reference: r.reference,
  text: r.text,
  version: 'RVR1960',
});

export const BigPreview: React.FC<{
  items: PreviewItem[];
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
  initialTheme?: 'light' | 'dark';
}> = ({ items, index, onIndexChange, onClose, initialTheme = 'dark' }) => {
  const [scale, setScale] = useState(100);
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>('dark');
  const [showSlides, setShowSlides] = useState(true);
  const item = items[index];

  useEffect(() => {
    if (initialTheme) {
      setPreviewTheme(initialTheme);
    }
  }, [initialTheme]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && index < items.length - 1) onIndexChange(index + 1);
      if (e.key === 'ArrowLeft' && index > 0) onIndexChange(index - 1);
      if (e.key === '+' || e.key === '=') setScale(s => Math.min(250, s + 15));
      if (e.key === '-') setScale(s => Math.max(70, s - 15));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, items.length, onClose, onIndexChange]);

  if (!item) return null;
  const isLight = previewTheme === 'light';
  const charCount = (item.body || '').length;
  const wordCount = (item.body || '').trim().split(/\s+/).filter(Boolean).length;

  // Auto-ajuste para que cualquier versículo (corto o 30+ palabras) quepa completo en pantalla
  const autoBaseRem = (() => {
    if (item.markdown) return 1.15;
    if (charCount > 480 || wordCount > 80) return 1.15;
    if (charCount > 320 || wordCount > 55) return 1.38;
    if (charCount > 210 || wordCount > 36) return 1.65;
    if (charCount > 135 || wordCount > 24) return 2.05;
    if (charCount > 80 || wordCount > 14) return 2.55;
    return 3.15;
  })();

  const autoTitleRem = (() => {
    if (charCount > 320) return 1.5;
    if (charCount > 180) return 1.85;
    return 2.25;
  })();

  return createPortal(
    <div className={`fixed inset-0 z-[100] w-screen h-[100dvh] overflow-hidden flex flex-col font-sans select-none animate-fadeIn transition-colors duration-200 ${
      isLight ? 'bg-[#FAFAFC] text-[#121214]' : 'bg-[#000000] text-white'
    }`}>
      {/* Cabecera limpia y reorganizada para móvil y escritorio */}
      <div className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3.5 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-2.5 flex-shrink-0 border-b ${
        isLight ? 'bg-white border-black/[0.06]' : 'bg-[#0A0A0A] border-white/[0.08]'
      }`}>
        <div className="flex items-center gap-2 min-w-0">
          <span className={`text-[11px] font-sans font-semibold tracking-tight truncate ${isLight ? 'text-[#52525B]' : 'text-neutral-300'}`}>
            {item.label}
          </span>
          {items.length > 1 && (
            <span className={`text-[11px] font-sans font-semibold px-2 py-0.5 rounded-full tabular-nums flex-shrink-0 ${
              isLight ? 'bg-[#115e59]/10 text-[#115e59]' : 'bg-[#99f6e4]/15 text-[#99f6e4]'
            }`}>
              {index + 1} / {items.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0 ml-auto">
          {/* Alternar tema Claro / Oscuro (solo icono en móvil) */}
          <button
            type="button"
            onClick={() => setPreviewTheme(isLight ? 'dark' : 'light')}
            className={`size-8 rounded-lg flex items-center justify-center border transition-colors ${
              isLight
                ? 'bg-[#F4F5F7] border-black/[0.06] text-[#18181B] hover:bg-[#E7E9ED]'
                : 'bg-[#17171A] border-white/[0.1] text-white hover:bg-[#222227]'
            }`}
            title={isLight ? 'Cambiar a oscuro' : 'Cambiar a claro'}
            aria-label="Cambiar tema"
          >
            {isLight ? <Moon size={14} /> : <Sun size={14} />}
          </button>

          {/* Zoom tipográfico compacto */}
          <div className={`flex items-center rounded-lg p-0.5 gap-0.5 border ${
            isLight ? 'bg-[#F4F5F7] border-black/[0.06]' : 'bg-[#17171A] border-white/[0.1]'
          }`}>
            <button
              type="button"
              onClick={() => setScale(s => Math.max(60, s - 10))}
              className="size-7 rounded-md flex items-center justify-center opacity-80 hover:opacity-100 active:scale-95 transition-all"
              title="Reducir tamaño de letra"
            >
              <ZoomOut size={14} />
            </button>
            <span className="px-1 text-[11px] font-mono font-semibold min-w-[38px] text-center tabular-nums">{scale}%</span>
            <button
              type="button"
              onClick={() => setScale(s => Math.min(200, s + 10))}
              className="size-7 rounded-md flex items-center justify-center opacity-80 hover:opacity-100 active:scale-95 transition-all"
              title="Aumentar tamaño de letra"
            >
              <ZoomIn size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`inline-flex h-8 items-center gap-1.5 px-3 rounded-lg text-xs font-semibold active:scale-95 transition-all whitespace-nowrap ${
              isLight ? 'bg-[#115e59] text-white hover:bg-[#0f766e]' : 'bg-[#99f6e4] text-[#042f2e] hover:bg-[#5eead4]'
            }`}
          >
            <X size={14} />
            <span>Cerrar</span>
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto flex items-center justify-center px-5 sm:px-12 lg:px-20 py-4 sm:py-8" onClick={onClose}>
        <div className="max-w-5xl w-full text-center sm:text-left" onClick={e => e.stopPropagation()}>
          <h2
            className={`font-extrabold tracking-tight mb-3 sm:mb-5 ${isLight ? 'text-[#0f172a]' : 'text-white'}`}
            style={{ fontSize: `clamp(1.15rem, calc(${autoTitleRem}rem * ${scale / 100}), 3.5rem)`, lineHeight: 1.15 }}
          >
            {item.title}
          </h2>
          {item.markdown ? (
            <div
              className={`leading-relaxed font-medium text-left ${isLight ? 'text-[#1C1C1E]' : 'text-white'}`}
              style={{ fontSize: `clamp(0.9rem, calc(${autoBaseRem}rem * ${scale / 100}), 2rem)`, lineHeight: 1.5 }}
            >
              <MarkdownRenderer content={item.body} />
            </div>
          ) : (
            <p
              className={`font-bold sm:font-extrabold leading-[1.32] sm:leading-[1.28] whitespace-pre-line font-serif sm:font-sans ${isLight ? 'text-[#121214]' : 'text-white'}`}
              style={{
                fontSize: `clamp(0.95rem, min(calc(${autoBaseRem}rem * ${scale / 100}), 6.2vw), 4.2rem)`,
              }}
            >
              {item.kind === 'verse' || item.kind === 'bible' ? `“${item.body}”` : item.body}
            </p>
          )}
        </div>
      </div>

      {items.length > 1 && (
        <div
          className={`flex-shrink-0 px-3 sm:px-6 pt-2.5 pb-[max(0.85rem,env(safe-area-inset-bottom,0px))] border-t transition-colors ${
            isLight ? 'bg-white/95 border-black/[0.06]' : 'bg-[#0C0C0E]/95 border-white/[0.08]'
          }`}
          onClick={e => e.stopPropagation()}
        >
          <div className="w-full max-w-4xl mx-auto flex flex-col gap-2.5">
            {/* Tira desplegable de diapositivas */}
            {showSlides && (
              <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto scrollbar-none py-0.5 px-0.5">
                {items.map((it, i) => {
                  const isAct = i === index;
                  return (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => onIndexChange(i)}
                      className={`px-3 py-2 rounded-2xl border text-left transition-colors flex-shrink-0 min-w-[98px] max-w-[164px] ${
                        isAct
                          ? 'bg-[#115e59] text-white border-[#115e59] dark:bg-[#99f6e4] dark:border-[#5eead4] dark:text-[#042f2e]'
                          : isLight
                          ? 'bg-[#F4F6F9] border-black/[0.06] text-[#0F172A] hover:border-[#0d9488]/40'
                          : 'bg-[#16161A] border-white/[0.08] text-neutral-200 hover:border-white/20'
                      }`}
                    >
                      <div className={`text-[10px] font-semibold tabular-nums ${isAct ? 'opacity-85' : 'opacity-55'}`}>
                        Diapositiva {i + 1}
                      </div>
                      <div className="text-[12px] font-bold truncate leading-tight mt-0.5">
                        {it.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Barra de control inferior limpia y profesional */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => onIndexChange(index - 1)}
                className={`h-10 px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold flex-shrink-0 disabled:opacity-25 border transition-colors ${
                  isLight
                    ? 'bg-[#F4F6F9] border-black/[0.06] text-[#0F172A]'
                    : 'bg-[#18181D] border-white/[0.09] text-white'
                }`}
                aria-label="Anterior"
              >
                <ChevronLeft size={16} />
                <span className="hidden sm:inline">Anterior</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSlides(s => !s)}
                className={`h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold border transition-colors ${
                  isLight
                    ? 'bg-[#115e59]/[0.07] border-[#115e59]/18 text-[#115e59]'
                    : 'bg-[#99f6e4]/[0.12] border-[#99f6e4]/25 text-[#99f6e4]'
                }`}
              >
                <Layers size={13} />
                <span className="tabular-nums">
                  {showSlides ? 'Ocultar' : 'Diapositivas'} · {index + 1}/{items.length}
                </span>
                {showSlides ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
              </button>

              <button
                type="button"
                disabled={index === items.length - 1}
                onClick={() => onIndexChange(index + 1)}
                className={`h-10 px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold flex-shrink-0 disabled:opacity-25 transition-colors ${
                  isLight
                    ? 'bg-[#115e59] text-white'
                    : 'bg-[#99f6e4] text-[#042f2e]'
                }`}
                aria-label="Siguiente"
              >
                <span className="hidden sm:inline">Siguiente</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};

const useBibleSearch = (query: string, max = 25) => {
  const [results, setResults] = useState<RVR1960VerseResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    let cancelled = false;
    const t = setTimeout(async () => {
      const r = await searchBible(q, max);
      if (!cancelled) {
        setResults(r);
        setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, max]);

  return { results, loading };
};

const BibleRow: React.FC<{
  r: RVR1960VerseResult;
  added: boolean;
  onPreview: () => void;
  onAdd?: () => void;
}> = ({ r, added, onPreview, onAdd }) => (
  <div className="flex items-start gap-3 p-3 rounded-2xl hover:bg-white/[0.04] transition-colors">
    <button onClick={onPreview} className="flex-1 text-left min-w-0">
      <div className="text-sm font-bold text-white">{r.reference}</div>
      <div className="text-xs text-neutral-400 leading-relaxed line-clamp-2 mt-0.5">{r.text}</div>
    </button>
    <div className="flex items-center gap-1.5 flex-shrink-0">
      <button onClick={onPreview} className="p-2 rounded-full text-neutral-400 hover:text-white hover:bg-white/[0.08]" title="Ver en grande">
        <Maximize2 size={14} />
      </button>
      {onAdd && (
        <button
          onClick={onAdd}
          disabled={added}
          className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all active:scale-95 whitespace-nowrap ${
            added ? 'bg-white/10 text-neutral-300' : 'bg-white text-[#141416]'
          }`}
          title="Añadir al sermón"
        >
          {added ? <Check size={12} /> : <Plus size={12} />}
          {added ? 'Añadido' : 'Añadir'}
        </button>
      )}
    </div>
  </div>
);

const UniversalSearch: React.FC<{
  study: Study;
  onClose: () => void;
  onOpenPreview: (items: PreviewItem[], index: number) => void;
  onAddVerse?: (r: RVR1960VerseResult) => void;
  addedRefs: Set<string>;
}> = ({ study, onClose, onOpenPreview, onAddVerse, addedRefs }) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { verses, points, notes } = useMemo(() => buildStudyItems(study), [study]);
  const { results: bibleResults, loading } = useBibleSearch(query, 15);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const q = norm(query.trim());
  const match = (it: PreviewItem) => !q || norm(`${it.title} ${it.body} ${it.label}`).includes(q);

  const groups = [
    { name: 'Versículos del sermón', icon: Bookmark, items: verses.filter(match) },
    { name: 'Bosquejo', icon: ListOrdered, items: points.filter(match) },
    { name: 'Notas', icon: StickyNote, items: notes.filter(match) },
  ].filter(g => g.items.length > 0);

  return (
    <div className="fixed inset-0 z-[75] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 font-sans" onClick={onClose}>
      <div
        className="w-full max-w-2xl bg-[#161616] rounded-3xl shadow-2xl overflow-hidden text-white animate-scaleIn"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-5 py-4 bg-[#23232A]">
          <Search size={18} className="text-[#8E8E93]" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar versículos, notas, bosquejo o en la Biblia (ej. Juan 3:16, gracia)…"
            className="flex-1 bg-transparent text-base outline-none placeholder:text-neutral-500"
          />
          <kbd className="hidden sm:inline text-[10px] font-bold text-neutral-400 bg-white/10 rounded-md px-2 py-0.5">ESC</kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {groups.map(g => (
            <div key={g.name}>
              <div className="flex items-center gap-2 px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8E8E93]">
                <g.icon size={12} /> {g.name}
              </div>
              {g.items.map((it, i) => (
                <button
                  key={it.id}
                  onClick={() => onOpenPreview(g.items, i)}
                  className="w-full text-left p-3 rounded-2xl hover:bg-white/[0.05] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold truncate">{it.title}</span>
                    <span className="text-[10px] font-semibold text-neutral-500 flex-shrink-0">{it.label}</span>
                  </div>
                  <div className="text-xs text-neutral-400 line-clamp-1 mt-0.5">{it.body}</div>
                </button>
              ))}
            </div>
          ))}

          {q.length >= 3 && (
            <div>
              <div className="flex items-center gap-2 px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8E8E93]">
                <BookMarked size={12} /> Biblia Reina Valera 1960
                {loading && <Loader2 size={12} className="animate-spin" />}
              </div>
              {!loading && bibleResults.length === 0 && (
                <div className="px-3 py-2 text-xs text-neutral-500">Sin resultados en la Biblia.</div>
              )}
              {bibleResults.map((r, i) => (
                <BibleRow
                  key={r.reference}
                  r={r}
                  added={addedRefs.has(r.reference)}
                  onPreview={() => onOpenPreview(bibleResults.map(bibleToItem), i)}
                  onAdd={onAddVerse ? () => onAddVerse(r) : undefined}
                />
              ))}
            </div>
          )}

          {groups.length === 0 && q.length < 3 && (
            <div className="px-3 py-8 text-center text-xs text-neutral-500">Escribe al menos 3 letras para buscar también en la Biblia.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export const QuickAccess: React.FC<QuickAccessProps> = ({ study, onAddVerse, variant = 'normal', onOpenNotesPanel, triggerAction }) => {
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [preview, setPreview] = useState<{ items: PreviewItem[]; index: number } | null>(null);

  const { verses, points, notes } = useMemo(() => buildStudyItems(study), [study]);
  const addedRefs = useMemo(
    () => new Set([study.mainVerse?.reference, ...study.relatedVerses.map(v => v.reference)].filter(Boolean) as string[]),
    [study]
  );

  const anyOverlay = !!sheet || searchOpen || !!preview;

  useEffect(() => {
    if (anyOverlay) document.body.dataset.quickOverlay = 'open';
    else delete document.body.dataset.quickOverlay;
    return () => {
      delete document.body.dataset.quickOverlay;
    };
  }, [anyOverlay]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSheet(null);
        setSearchOpen(true);
      } else if (e.key === '/' && !typing && !anyOverlay) {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape' && sheet && !preview) {
        setSheet(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [anyOverlay, sheet, preview]);

  const openPreview = (items: PreviewItem[], index: number) => setPreview({ items, index });

  const handleAdd = (r: RVR1960VerseResult) => {
    if (!onAddVerse || addedRefs.has(r.reference)) return;
    onAddVerse(bibleToVerse(r));
  };

  const dockButtons: { key: SheetKind | 'pasaje' | 'buscar'; label: string; icon: React.ElementType; count?: number }[] = [
    { key: 'buscar', label: 'Buscar', icon: Search },
    { key: 'pasaje', label: 'Pasaje', icon: BookOpen },
    { key: 'citas', label: 'Citas', icon: Bookmark, count: verses.length },
    { key: 'bosquejo', label: 'Bosquejo', icon: ListOrdered, count: points.length },
    { key: 'notas', label: 'Notas', icon: StickyNote, count: notes.length },
    { key: 'biblia', label: 'Biblia', icon: BookMarked },
  ];

  const onDock = (key: (typeof dockButtons)[number]['key']) => {
    if (key === 'buscar') {
      setSheet(null);
      setSearchOpen(true);
    } else if (key === 'pasaje') {
      setSheet(null);
      if (verses.length) openPreview(verses, 0);
    } else if (variant === 'normal' && (key === 'notas' || key === 'bosquejo') && onOpenNotesPanel) {
      setSheet(null);
      onOpenNotesPanel();
    } else {
      setSheet(prev => (prev === key ? null : (key as SheetKind)));
    }
  };

  useEffect(() => {
    if (!triggerAction) return;
    onDock(triggerAction.key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerAction?.seq]);

  const sheetTitle: Record<Exclude<SheetKind, null>, string> = {
    citas: 'Versículos del sermón',
    bosquejo: 'Puntos del bosquejo',
    notas: 'Notas y apuntes',
    biblia: 'Biblia Reina Valera 1960',
  };

  const renderList = (items: PreviewItem[], emptyText: string) =>
    items.length === 0 ? (
      <div className="py-10 text-center text-[13px] text-[var(--sn-muted)]">{emptyText}</div>
    ) : (
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-2">
        {items.map((it, i) => (
          <button
            key={it.id}
            type="button"
            onClick={() => openPreview(items, i)}
            className="text-left p-3 sm:p-3.5 rounded-2xl bg-[var(--sn-surface-2)] border border-[var(--sn-border)] hover:border-[#0d9488]/50 dark:hover:border-[#99f6e4]/40 transition-colors active:scale-[0.98] group flex flex-col justify-between gap-2 min-h-[116px]"
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#115e59]/10 text-[#115e59] dark:bg-[#99f6e4]/15 dark:text-[#99f6e4] truncate max-w-[82%]">
                  {it.kind === 'verse' || it.kind === 'bible' ? (
                    <BookOpen size={10} className="flex-shrink-0" />
                  ) : it.kind === 'point' ? (
                    <ListOrdered size={10} className="flex-shrink-0" />
                  ) : (
                    <StickyNote size={10} className="flex-shrink-0" />
                  )}
                  <span className="truncate">{it.label}</span>
                </span>
                <Maximize2 size={11} className="text-[var(--sn-dim)] group-hover:text-[#0d9488] dark:group-hover:text-[#99f6e4] flex-shrink-0" />
              </div>
              <div className="text-[13px] font-bold text-[var(--sn-text-strong)] tracking-tight truncate">
                {it.title}
              </div>
              <div className="text-[11.5px] font-serif text-[var(--sn-muted)] line-clamp-3 leading-snug">
                {it.body}
              </div>
            </div>
          </button>
        ))}
      </div>
    );

  return createPortal(
    <>
      {sheet === 'biblia' && (
        <BibleExplorerModal
          onClose={() => setSheet(null)}
          initialReference={study.mainVerse?.reference}
          addedRefs={addedRefs}
          onAddVerse={onAddVerse}
          onOpenPreview={(items, i) => openPreview(items, i)}
        />
      )}

      {sheet && sheet !== 'biblia' && (
        <div
          className="fixed inset-0 z-[72] bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
          onClick={() => setSheet(null)}
        >
          <div
            className="w-full sm:max-w-3xl bg-[var(--sn-surface)] border-t sm:border border-[var(--sn-border-strong)] rounded-t-[28px] sm:rounded-[24px] shadow-2xl text-[var(--sn-text-strong)] font-sans animate-sheetUp sm:animate-scaleIn overflow-hidden pb-[env(safe-area-inset-bottom,0px)] sm:pb-0"
            onClick={e => e.stopPropagation()}
          >
            <div className="pt-2.5 pb-1 sm:hidden flex justify-center">
              <div className="ios-sheet-handle" />
            </div>
            <div className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-3.5 border-b border-[var(--sn-border)]">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[var(--sn-text-strong)] tracking-tight">{sheetTitle[sheet]}</h3>
                <p className="text-[11px] text-[var(--sn-muted)]">Toca una tarjeta para abrir en pantalla completa</p>
              </div>
              <button
                type="button"
                onClick={() => setSheet(null)}
                className="w-9 h-9 rounded-full bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-[var(--sn-text-strong)] flex items-center justify-center flex-shrink-0"
                aria-label="Cerrar"
              >
                <X size={16} />
              </button>
            </div>
            <div className="max-h-[70dvh] sm:max-h-[65vh] overflow-y-auto p-3.5 sm:p-4">
              {sheet === 'citas' && renderList(verses, 'Aún no hay versículos en este sermón.')}
              {sheet === 'bosquejo' && renderList(points, 'El bosquejo está vacío.')}
              {sheet === 'notas' && renderList(notes, 'No hay notas todavía.')}
            </div>
          </div>
        </div>
      )}

      {/* BARRA TIPO DOCK DEL IPHONE ESTILO FINANZAS: solo iconos, sin texto */}
      {!preview && (
        <nav
          aria-label="Herramientas rápidas"
          className={`md:hidden no-print fixed z-[66] left-1/2 -translate-x-1/2 bottom-[max(0.5rem,env(safe-area-inset-bottom,0px))] w-[calc(100%-1.5rem)] max-w-[356px] grid grid-cols-6 gap-1 p-1.5 rounded-full font-sans mobile-dock-surface ${
            variant === 'pulpit' ? 'mobile-dock-pulpit' : ''
          }`}
        >
          {dockButtons.map(b => {
            const active = sheet === b.key || (b.key === 'buscar' && searchOpen);
            return (
              <button
                key={b.key}
                type="button"
                onClick={() => onDock(b.key)}
                className={`mobile-dock-btn relative flex items-center justify-center h-11 w-full whitespace-nowrap ${
                  active
                    ? 'mobile-dock-btn-active'
                    : variant === 'pulpit'
                    ? 'text-neutral-200'
                    : 'text-[#18181B] dark:text-[#E4E4E7]'
                }`}
                title={b.key === 'buscar' ? 'Buscar (⌘K)' : b.label}
                aria-label={b.key === 'buscar' ? 'Buscar' : b.label}
              >
                <b.icon size={20} strokeWidth={active ? 2.25 : 1.85} />
                <span className="sr-only">{b.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {searchOpen && (
        <UniversalSearch
          study={study}
          onClose={() => setSearchOpen(false)}
          onOpenPreview={(items, i) => openPreview(items, i)}
          onAddVerse={onAddVerse ? handleAdd : undefined}
          addedRefs={addedRefs}
        />
      )}

      {preview && (
        <BigPreview
          items={preview.items}
          index={preview.index}
          onIndexChange={i => setPreview(p => (p ? { ...p, index: i } : p))}
          onClose={() => setPreview(null)}
          initialTheme="dark"
        />
      )}
    </>,
    document.body
  );
};

export { FileText as QuickAccessIcon };
export default QuickAccess;

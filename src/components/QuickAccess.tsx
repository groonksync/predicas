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
  ZoomIn,
  ZoomOut,
  FileText,
  Loader2,
  Sun,
  Moon,
} from 'lucide-react';
import { Study, BibleVerse } from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';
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

interface QuickAccessProps {
  study: Study;
  onAddVerse?: (verse: BibleVerse) => void;
  variant?: 'normal' | 'pulpit';
  onOpenNotesPanel?: () => void;
  rightPanelOpen?: boolean;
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
  const isLong = item.body.length > 420 || item.markdown;
  const isLight = previewTheme === 'light';

  return createPortal(
    <div className={`fixed inset-0 z-[100] w-screen h-screen min-h-screen overflow-hidden flex flex-col font-sans select-none animate-fadeIn transition-colors duration-200 ${
      isLight ? 'bg-[#f3f4f6] text-[#09090b]' : 'bg-[#080809] text-[#f4f4f5]'
    }`}>
      <div className={`flex items-center justify-between px-5 sm:px-8 py-3.5 flex-shrink-0 border-b ${
        isLight ? 'bg-white border-[#eaedf2]' : 'bg-[#111113] border-[#202023]'
      }`}>
        <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-[#6b7280]' : 'text-[#8c8c94]'}`}>
          {item.label} {items.length > 1 && <span className="ml-2 opacity-60 tabular-nums">{index + 1} / {items.length}</span>}
        </span>
        <div className="flex items-center gap-2">
          {/* Alternar tema Claro / Oscuro */}
          <button
            onClick={() => setPreviewTheme(isLight ? 'dark' : 'light')}
            className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all active:scale-95 ${
              isLight
                ? 'bg-[#f4f6f8] border-[#dde2ea] text-[#18181b] hover:border-[#163a1c]'
                : 'bg-[#171719] border-[#2c2c31] text-[#e4e4e7] hover:border-[#a5ec6d]'
            }`}
            title={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
          >
            {isLight ? <Moon size={15} /> : <Sun size={15} />}
          </button>

          {/* Zoom tipográfico */}
          <div className={`flex items-center rounded-full p-1 gap-1 border ${
            isLight ? 'bg-[#f4f6f8] border-[#eaedf2]' : 'bg-[#171719] border-[#202023]'
          }`}>
            <button
              onClick={() => setScale(s => Math.max(70, s - 15))}
              className="p-1.5 rounded-full opacity-75 hover:opacity-100 active:scale-90 transition-all"
              title="Reducir tamaño de letra"
            >
              <ZoomOut size={15} />
            </button>
            <span className="px-2 text-xs font-mono font-bold min-w-[45px] text-center tabular-nums">{scale}%</span>
            <button
              onClick={() => setScale(s => Math.min(250, s + 15))}
              className="p-1.5 rounded-full opacity-75 hover:opacity-100 active:scale-90 transition-all"
              title="Aumentar tamaño de letra"
            >
              <ZoomIn size={15} />
            </button>
          </div>

          <button
            onClick={onClose}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold active:scale-95 transition-all whitespace-nowrap ${
              isLight ? 'bg-[#163a1c] text-white hover:bg-[#1f4d26]' : 'bg-[#a5ec6d] text-[#0d2210] hover:bg-[#93e454]'
            }`}
          >
            <X size={14} /> Cerrar
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto flex items-center justify-center px-6 sm:px-14 lg:px-24 py-10" onClick={onClose}>
        <div className="max-w-6xl w-full" onClick={e => e.stopPropagation()}>
          <h2
            className={`font-extrabold tracking-tight mb-6 ${isLight ? 'text-[#163a1c]' : 'text-[#a5ec6d]'}`}
            style={{ fontSize: `calc(2.75rem * ${scale / 100})`, lineHeight: 1.15 }}
          >
            {item.title}
          </h2>
          {item.markdown ? (
            <div
              className={`leading-relaxed font-medium ${isLight ? 'text-[#18181b]' : 'text-[#e4e4e7]'}`}
              style={{ fontSize: `calc(1.65rem * ${scale / 100})`, lineHeight: 1.55 }}
            >
              <MarkdownRenderer content={item.body} />
            </div>
          ) : (
            <p
              className={`font-extrabold leading-snug whitespace-pre-line ${isLight ? 'text-[#09090b]' : 'text-[#f4f4f5]'}`}
              style={{
                fontSize: `calc(${isLong ? '2.3rem' : '4rem'} * ${scale / 100})`,
                lineHeight: 1.25
              }}
            >
              {item.kind === 'verse' || item.kind === 'bible' ? `“${item.body}”` : item.body}
            </p>
          )}
        </div>
      </div>

      {items.length > 1 && (
        <div className="flex items-center justify-center gap-3 pb-6 flex-shrink-0">
          <button
            disabled={index === 0}
            onClick={() => onIndexChange(index - 1)}
            className={`flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-semibold border disabled:opacity-30 active:scale-95 whitespace-nowrap ${
              isLight
                ? 'bg-white border-[#dde2ea] text-[#09090b] hover:border-[#163a1c]'
                : 'bg-[#111113] border-[#2c2c31] text-[#f4f4f5] hover:border-[#a5ec6d]'
            }`}
          >
            <ChevronLeft size={16} /> Anterior
          </button>
          <button
            disabled={index === items.length - 1}
            onClick={() => onIndexChange(index + 1)}
            className={`flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-semibold border disabled:opacity-30 active:scale-95 whitespace-nowrap ${
              isLight
                ? 'bg-white border-[#dde2ea] text-[#09090b] hover:border-[#163a1c]'
                : 'bg-[#111113] border-[#2c2c31] text-[#f4f4f5] hover:border-[#a5ec6d]'
            }`}
          >
            Siguiente <ChevronRight size={16} />
          </button>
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
  <div className="flex items-start gap-3 p-3 rounded-[14px] bg-[var(--sn-surface-2)] border border-[var(--sn-border)] hover:border-[var(--sn-border-strong)] transition-colors">
    <button onClick={onPreview} className="flex-1 text-left min-w-0">
      <div className="text-sm font-bold text-[var(--sn-text-strong)]">{r.reference}</div>
      <div className="text-xs text-[var(--sn-muted)] leading-relaxed line-clamp-2 mt-0.5">{r.text}</div>
    </button>
    <div className="flex items-center gap-1.5 flex-shrink-0">
      <button onClick={onPreview} className="sn-circle-btn w-8 h-8" title="Ver en grande">
        <Maximize2 size={13} />
      </button>
      {onAdd && (
        <button
          onClick={onAdd}
          disabled={added}
          className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all active:scale-95 whitespace-nowrap ${
            added
              ? 'sn-live-chip'
              : 'sn-btn-primary'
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
    <div className="fixed inset-0 z-[75] bg-[#0f172a]/45 dark:bg-black/65 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-4 font-sans" onClick={onClose}>
      <div
        className="sn-dialog w-full max-w-2xl overflow-hidden text-[var(--sn-text)] animate-scaleIn"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-5 py-4 bg-[var(--sn-surface-2)] border-b border-[var(--sn-border)]">
          <Search size={17} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar versículos, notas, bosquejo o en la Biblia (ej. Juan 3:16, gracia)…"
            className="flex-1 bg-transparent text-sm sm:text-base text-[var(--sn-text-strong)] outline-none placeholder:text-[var(--sn-dim)]"
          />
          <kbd className="hidden sm:inline text-[10px] font-bold text-[var(--sn-muted)] bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] rounded-md px-2 py-0.5">ESC</kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3.5 space-y-4">
          {groups.map(g => (
            <div key={g.name} className="space-y-1.5">
              <div className="flex items-center gap-2 px-2 pb-1 sn-eyebrow">
                <g.icon size={12} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" /> {g.name}
              </div>
              {g.items.map((it, i) => (
                <button
                  key={it.id}
                  onClick={() => onOpenPreview(g.items, i)}
                  className="w-full text-left p-3 rounded-[14px] bg-[var(--sn-surface-2)] border border-[var(--sn-border)] hover:border-[var(--sn-border-strong)] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--sn-text-strong)] truncate">{it.title}</span>
                    <span className="text-[10px] font-semibold text-[var(--sn-muted)] flex-shrink-0">{it.label}</span>
                  </div>
                  <div className="text-xs text-[var(--sn-muted)] line-clamp-1 mt-0.5">{it.body}</div>
                </button>
              ))}
            </div>
          ))}

          {q.length >= 3 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 px-2 pb-1 sn-eyebrow">
                <BookMarked size={12} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" /> Biblia Reina Valera 1960
                {loading && <Loader2 size={12} className="animate-spin" />}
              </div>
              {!loading && bibleResults.length === 0 && (
                <div className="px-3 py-2 text-xs text-[var(--sn-muted)]">Sin resultados en la Biblia.</div>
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
            <div className="px-3 py-8 text-center text-xs text-[var(--sn-muted)]">Escribe al menos 3 letras para buscar también en la Biblia.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export const QuickAccess: React.FC<QuickAccessProps> = ({ study, onAddVerse, variant = 'normal', onOpenNotesPanel, rightPanelOpen = false }) => {
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [preview, setPreview] = useState<{ items: PreviewItem[]; index: number } | null>(null);
  const [bibleQuery, setBibleQuery] = useState('');
  const { results: bibleResults, loading: bibleLoading } = useBibleSearch(bibleQuery, 30);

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

  const sheetTitle: Record<Exclude<SheetKind, null>, string> = {
    citas: 'Versículos del sermón',
    bosquejo: 'Puntos del bosquejo',
    notas: 'Notas y apuntes',
    biblia: 'Biblia Reina Valera 1960',
  };

  const dockCenterClass =
    rightPanelOpen && variant === 'normal'
      ? 'sm:left-1/2 lg:left-[calc(50%-200px)] xl:left-[calc(50%-215px)]'
      : 'sm:left-1/2';

  const renderList = (items: PreviewItem[], emptyText: string) =>
    items.length === 0 ? (
      <div className="py-8 text-center text-xs text-[var(--sn-muted)]">{emptyText}</div>
    ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {items.map((it, i) => (
          <button
            key={it.id}
            onClick={() => openPreview(items, i)}
            className="text-left p-4 rounded-[16px] bg-[var(--sn-surface-2)] border border-[var(--sn-border)] hover:border-[var(--sn-border-strong)] transition-all active:scale-[0.98] group"
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="sn-eyebrow truncate">{it.label}</span>
              <Maximize2 size={13} className="text-[var(--sn-dim)] group-hover:text-[var(--sn-emerald)] dark:group-hover:text-[var(--sn-lime)] flex-shrink-0" />
            </div>
            <div className="text-sm font-bold text-[var(--sn-text-strong)] truncate">{it.title}</div>
            <div className="text-xs text-[var(--sn-muted)] line-clamp-2 mt-0.5">{it.body}</div>
          </button>
        ))}
      </div>
    );

  return createPortal(
    <>
      {sheet && (
        <>
          <div className="fixed inset-0 z-[64] bg-[#0f172a]/35 dark:bg-black/50 backdrop-blur-[2px]" onClick={() => setSheet(null)} />
          <div className={`sn-dialog fixed z-[65] inset-x-0 bottom-0 sm:inset-x-auto ${dockCenterClass} sm:-translate-x-1/2 sm:bottom-24 w-full sm:w-[calc(100%-2rem)] ${rightPanelOpen && variant === 'normal' ? 'lg:max-w-[min(48rem,calc(100vw-440px))]' : 'sm:max-w-3xl'} rounded-t-[28px] rounded-b-none sm:rounded-[24px] pb-[env(safe-area-inset-bottom,0px)] text-[var(--sn-text)] font-sans animate-slideUp sm:animate-scaleIn overflow-hidden`}>
            <div className="pt-2.5 pb-1 sm:hidden">
              <div className="ios-sheet-handle" />
            </div>
            <div className="flex items-center justify-between px-5 py-3.5 sm:py-4 border-b border-[var(--sn-border)]">
              <h3 className="text-sm font-bold text-[var(--sn-text-strong)]">{sheetTitle[sheet]}</h3>
              <button onClick={() => setSheet(null)} className="sn-circle-btn w-8 h-8">
                <X size={15} />
              </button>
            </div>
            <div className="max-h-[65dvh] sm:max-h-[55vh] overflow-y-auto p-4 pb-6 sm:pb-4">
              {sheet === 'citas' && renderList(verses, 'Aún no hay versículos en este sermón.')}
              {sheet === 'bosquejo' && renderList(points, 'El bosquejo está vacío.')}
              {sheet === 'notas' && renderList(notes, 'No hay notas todavía.')}
              {sheet === 'biblia' && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--sn-surface-2)] border border-[var(--sn-border-strong)] focus-within:border-[var(--sn-emerald)]">
                    <Search size={15} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
                    <input
                      autoFocus
                      value={bibleQuery}
                      onChange={e => setBibleQuery(e.target.value)}
                      placeholder="Cita (Romanos 8:28) o palabra (misericordia)…"
                      className="flex-1 bg-transparent text-sm text-[var(--sn-text-strong)] outline-none placeholder:text-[var(--sn-dim)]"
                    />
                    {bibleLoading && <Loader2 size={14} className="animate-spin text-[var(--sn-muted)]" />}
                  </div>
                  {bibleQuery.trim().length < 3 ? (
                    <div className="py-6 text-center text-xs text-[var(--sn-muted)]">
                      Escribe una cita o palabra. Puedes verla en grande o añadirla al sermón al instante.
                    </div>
                  ) : bibleResults.length === 0 && !bibleLoading ? (
                    <div className="py-6 text-center text-xs text-[var(--sn-muted)]">Sin resultados.</div>
                  ) : (
                    bibleResults.map((r, i) => (
                      <BibleRow
                        key={r.reference}
                        r={r}
                        added={addedRefs.has(r.reference)}
                        onPreview={() => openPreview(bibleResults.map(bibleToItem), i)}
                        onAdd={onAddVerse ? () => handleAdd(r) : undefined}
                      />
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* DEGRADADO SUTIL INFERIOR EN SMARTPHONE (integra el dock con el borde sin cortes bruscos) */}
      {!preview && (
        <div
          aria-hidden="true"
          className="no-print sm:hidden pointer-events-none fixed inset-x-0 bottom-0 h-[84px] z-[60] bg-gradient-to-t from-[var(--sn-bg)] via-[var(--sn-bg)]/65 to-transparent"
        />
      )}

      {/* DOCK FLOTANTE iOS 27 LIQUID GLASS (Cápsula de 5 pestañas + Botón circular Buscar en móvil; cápsula unificada en escritorio) */}
      {!preview && (
        <nav
          aria-label="Acceso rápido"
          className={`no-print fixed z-[66] inset-x-3.5 sm:inset-x-auto ${dockCenterClass} sm:-translate-x-1/2 bottom-[max(0.75rem,calc(env(safe-area-inset-bottom,0px)+0.25rem))] sm:bottom-4 flex items-center gap-2 sm:gap-0 font-sans transition-[left] duration-200`}
        >
          {/* Cápsula principal de cristal */}
          <div className="ios-dock flex-1 sm:flex-none h-[54px] sm:h-auto rounded-full p-1 sm:p-1.5 grid grid-cols-5 sm:flex sm:items-center gap-0.5 sm:gap-1">
            {/* Botón Buscar integrado solo en escritorio (en iPhone va separado como esfera iOS 27) */}
            <button
              type="button"
              onClick={() => onDock('buscar')}
              className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all active:scale-95 whitespace-nowrap ${
                searchOpen
                  ? 'sn-pill-active'
                  : 'bg-[var(--sn-forest)] text-[var(--sn-forest-ink)] hover:opacity-90'
              }`}
              title="Buscar (⌘K)"
            >
              <Search size={14} />
              <span>Buscar</span>
            </button>

            <span className="hidden sm:block w-px h-5 bg-[var(--sn-border-strong)] mx-0.5 flex-shrink-0" />

            {dockButtons
              .filter(b => b.key !== 'buscar')
              .map(b => {
                const active = sheet === b.key;
                return (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() => onDock(b.key)}
                    className={`relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 h-full sm:h-auto px-1 sm:px-3.5 py-1.5 sm:py-2 rounded-full text-[9.5px] sm:text-xs font-semibold transition-all duration-150 active:scale-95 whitespace-nowrap ${
                      active
                        ? 'sn-pill-active shadow-sm'
                        : 'text-[var(--sn-muted)] hover:bg-[var(--sn-surface-2)] hover:text-[var(--sn-text-strong)]'
                    }`}
                    title={b.label}
                  >
                    <b.icon size={17} strokeWidth={active ? 2.3 : 1.9} className="sm:w-[15px] sm:h-[15px]" />
                    <span className="leading-none tracking-[-0.01em]">{b.label}</span>
                    {!!b.count && (
                      <span className="hidden sm:inline text-[10px] font-bold opacity-75 tabular-nums">{b.count}</span>
                    )}
                  </button>
                );
              })}
          </div>

          {/* Botón circular independiente de Búsqueda (firma visual iOS 27 en smartphone) */}
          <button
            type="button"
            onClick={() => onDock('buscar')}
            className={`sm:hidden w-[54px] h-[54px] rounded-full flex-shrink-0 flex items-center justify-center transition-all duration-150 active:scale-95 ${
              searchOpen
                ? 'sn-pill-active shadow-lg'
                : 'bg-[#163a1c] text-[#a5ec6d] dark:bg-[#a5ec6d] dark:text-[#0d2210] shadow-[0_10px_26px_rgba(22,58,28,0.32)] dark:shadow-[0_10px_26px_rgba(0,0,0,0.6)] border border-white/15 dark:border-black/10'
            }`}
            title="Buscar en toda la prédica y Biblia"
            aria-label="Buscar"
          >
            <Search size={20} strokeWidth={2.2} />
          </button>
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

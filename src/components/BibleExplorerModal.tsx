import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Search,
  BookOpen,
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Plus,
  Maximize2,
  Loader2,
  ZoomIn,
  ZoomOut,
  MapPin,
} from 'lucide-react';
import {
  BIBLE_BOOKS,
  BibleBookInfo,
  findBook,
  getChapterVerses,
  searchBible,
  RVR1960VerseResult,
} from '../services/bibleService';
import { BibleVerse } from '../types';
import { PreviewItem } from './QuickAccess';

interface BibleExplorerModalProps {
  onClose: () => void;
  initialReference?: string;
  addedRefs: Set<string>;
  onAddVerse?: (verse: BibleVerse) => void;
  onOpenPreview: (items: PreviewItem[], index: number) => void;
}

const LAST_LOC_KEY = 'predicas_bible_last_loc';

function parseReference(ref?: string): { book: BibleBookInfo; chapter: number; verse?: number } | null {
  if (!ref) return null;
  const match = ref.trim().match(/^(.+?)\s+(\d+)(?::(\d+))?/);
  if (!match) return null;
  const book = findBook(match[1]);
  const chapter = parseInt(match[2], 10);
  const verse = match[3] ? parseInt(match[3], 10) : undefined;
  if (!book || isNaN(chapter)) return null;
  return {
    book,
    chapter: Math.min(Math.max(1, chapter), book.chaptersCount),
    verse,
  };
}

export const BibleExplorerModal: React.FC<BibleExplorerModalProps> = ({
  onClose,
  initialReference,
  addedRefs,
  onAddVerse,
  onOpenPreview,
}) => {
  // Inicializa en la última ubicación guardada o en el pasaje principal del sermón
  const initLoc = useMemo(() => {
    try {
      const saved = localStorage.getItem(LAST_LOC_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { book: string; chapter: number };
        const found = findBook(parsed.book);
        if (found) {
          return {
            book: found,
            chapter: Math.min(Math.max(1, parsed.chapter || 1), found.chaptersCount),
            verse: undefined as number | undefined,
          };
        }
      }
    } catch {
      // ignore
    }
    const fromStudy = parseReference(initialReference);
    if (fromStudy) return fromStudy;
    const ef = BIBLE_BOOKS.find(b => b.name === 'Efesios') || BIBLE_BOOKS[0];
    return { book: ef, chapter: 2, verse: undefined as number | undefined };
  }, [initialReference]);

  const [selectedBook, setSelectedBook] = useState<BibleBookInfo>(initLoc.book);
  const [selectedChapter, setSelectedChapter] = useState<number>(initLoc.chapter);
  const [highlightVerse, setHighlightVerse] = useState<number | null>(initLoc.verse ?? null);
  const [testament, setTestament] = useState<'ALL' | 'AT' | 'NT'>(initLoc.book.testament);
  const [bookFilter, setBookFilter] = useState('');

  // Tabs móviles (< md) y panel izquierdo en iPad (md..lg)
  const [mobilePane, setMobilePane] = useState<'books' | 'chapters' | 'read'>('read');
  const [ipadLeftPane, setIpadLeftPane] = useState<'books' | 'chapters'>('books');

  // Datos del capítulo
  const [verses, setVerses] = useState<{ verse: number; text: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [fontSize, setFontSize] = useState(16);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const [showVerseJump, setShowVerseJump] = useState(false);

  // Búsqueda global en la Biblia
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<RVR1960VerseResult[]>([]);
  const [searching, setSearching] = useState(false);

  const readerScrollRef = useRef<HTMLDivElement>(null);
  const verseRefs = useRef<Record<number, HTMLDivElement | null>>({});

  // Guardar ubicación actual para recordar dónde estaba el usuario
  useEffect(() => {
    try {
      localStorage.setItem(
        LAST_LOC_KEY,
        JSON.stringify({ book: selectedBook.name, chapter: selectedChapter })
      );
    } catch {
      // ignore
    }
  }, [selectedBook.name, selectedChapter]);

  // Cargar versículos del capítulo seleccionado
  useEffect(() => {
    let active = true;
    setLoading(true);
    getChapterVerses(selectedBook.name, selectedChapter).then(list => {
      if (!active) return;
      setVerses(list);
      setLoading(false);
      if (!highlightVerse && readerScrollRef.current) {
        readerScrollRef.current.scrollTop = 0;
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBook.name, selectedChapter]);

  // Scroll automático al versículo resaltado
  useEffect(() => {
    if (!highlightVerse || loading || verses.length === 0) return;
    const t = window.setTimeout(() => {
      const target = verseRefs.current[highlightVerse];
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    return () => window.clearTimeout(t);
  }, [highlightVerse, loading, verses.length]);

  // Búsqueda con debounce
  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      const res = await searchBible(clean, 30);
      setSearchResults(res);
      setSearching(false);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  // Esc cierra
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Libros filtrados agrupados por categoría
  const groupedBooks = useMemo(() => {
    const norm = (s: string) =>
      s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const q = norm(bookFilter.trim());
    const list = BIBLE_BOOKS.filter(b => {
      if (testament !== 'ALL' && b.testament !== testament) return false;
      if (q && !norm(b.name).includes(q) && !norm(b.category).includes(q)) return false;
      return true;
    });
    const groups: { category: string; testament: 'AT' | 'NT'; books: BibleBookInfo[] }[] = [];
    for (const b of list) {
      const key = `${b.testament}-${b.category}`;
      const existing = groups.find(g => `${g.testament}-${g.category}` === key);
      if (existing) existing.books.push(b);
      else groups.push({ category: b.category, testament: b.testament, books: [b] });
    }
    return groups;
  }, [testament, bookFilter]);

  const handleSelectBook = (book: BibleBookInfo) => {
    setSelectedBook(book);
    setSelectedChapter(1);
    setHighlightVerse(null);
    setQuery('');
    setMobilePane('chapters');
    setIpadLeftPane('chapters');
  };

  const handleSelectChapter = (cap: number) => {
    setSelectedChapter(cap);
    setHighlightVerse(null);
    setQuery('');
    setMobilePane('read');
  };

  const handleStepChapter = (delta: -1 | 1) => {
    const nextCap = selectedChapter + delta;
    if (nextCap >= 1 && nextCap <= selectedBook.chaptersCount) {
      setSelectedChapter(nextCap);
      setHighlightVerse(null);
      return;
    }
    const idx = BIBLE_BOOKS.findIndex(b => b.name === selectedBook.name);
    const nextBook = BIBLE_BOOKS[idx + delta];
    if (!nextBook) return;
    setSelectedBook(nextBook);
    setTestament(nextBook.testament);
    setSelectedChapter(delta > 0 ? 1 : nextBook.chaptersCount);
    setHighlightVerse(null);
  };

  const handleJumpToResult = (r: RVR1960VerseResult) => {
    const found = findBook(r.book);
    if (!found) return;
    setSelectedBook(found);
    setTestament(found.testament);
    setSelectedChapter(r.chapter);
    setHighlightVerse(r.verseStart);
    setQuery('');
    setMobilePane('read');
  };

  const handleCopy = (ref: string, text: string) => {
    navigator.clipboard?.writeText(`${ref} (RVR1960)\n"${text}"`);
    setCopiedRef(ref);
    window.setTimeout(() => setCopiedRef(null), 1600);
  };

  const handleAddSingle = (vNum: number, vText: string) => {
    if (!onAddVerse) return;
    const ref = `${selectedBook.name} ${selectedChapter}:${vNum}`;
    if (addedRefs.has(ref)) return;
    onAddVerse({
      id: `v-${Date.now()}-${vNum}`,
      reference: ref,
      version: 'RVR1960',
      text: vText,
    });
  };

  const chapterItems: PreviewItem[] = useMemo(
    () =>
      verses.map(v => ({
        id: `${selectedBook.name}-${selectedChapter}-${v.verse}`,
        kind: 'bible',
        label: `RVR1960 · ${selectedBook.category}`,
        title: `${selectedBook.name} ${selectedChapter}:${v.verse}`,
        body: v.text,
      })),
    [verses, selectedBook.name, selectedBook.category, selectedChapter]
  );

  // Panel de Libros
  const renderBooksPanel = () => (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-2.5 space-y-2 border-b border-[var(--sn-border)] flex-shrink-0">
        {/* Selector de Testamento */}
        <div className="grid grid-cols-3 gap-0.5 p-0.5 rounded-xl bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-[11px] font-bold">
          {([
            { k: 'ALL', l: '66' },
            { k: 'AT', l: 'AT · 39' },
            { k: 'NT', l: 'NT · 27' },
          ] as const).map(opt => (
            <button
              key={opt.k}
              type="button"
              onClick={() => setTestament(opt.k)}
              className={`h-7 rounded-[10px] transition-colors ${
                testament === opt.k
                  ? 'bg-[#99f6e4] text-[#042f2e]'
                  : 'text-[var(--sn-muted)]'
              }`}
            >
              {opt.l}
            </button>
          ))}
        </div>

        {/* Filtro rápido de libros */}
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--sn-dim)]" />
          <input
            type="text"
            value={bookFilter}
            onChange={e => setBookFilter(e.target.value)}
            placeholder="Filtrar libro..."
            className="w-full h-8 pl-8 pr-7 rounded-[10px] bg-[var(--sn-surface-2)] border border-[var(--sn-border)] focus:border-[var(--sn-emerald)] text-xs text-[var(--sn-text-strong)] placeholder:text-[var(--sn-dim)] outline-none"
          />
          {bookFilter && (
            <button
              type="button"
              onClick={() => setBookFilter('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--sn-muted)]"
              aria-label="Limpiar filtro"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Lista agrupada por categoría */}
      <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-3">
        {groupedBooks.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--sn-muted)]">
            No se encontró el libro.
          </div>
        ) : (
          groupedBooks.map(g => (
            <div key={`${g.testament}-${g.category}`} className="space-y-1">
              <div className="px-2 pt-1 flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[var(--sn-muted)]">
                  {g.category}
                </span>
                <span className="text-[9px] font-bold text-[var(--sn-dim)]">{g.testament}</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-1 gap-1">
                {g.books.map(b => {
                  const active = b.name === selectedBook.name;
                  return (
                    <button
                      key={b.name}
                      type="button"
                      onClick={() => handleSelectBook(b)}
                      className={`w-full px-2.5 py-2 md:py-1.5 rounded-xl text-left flex items-center justify-between gap-2 transition-colors border ${
                        active
                          ? 'bg-[#115e59] text-white border-[#115e59] dark:bg-[#99f6e4] dark:text-[#042f2e] dark:border-[#99f6e4]'
                          : 'bg-transparent border-transparent text-[var(--sn-text-strong)] hover:bg-[var(--sn-surface-2)]'
                      }`}
                    >
                      <span className="text-[13px] md:text-xs font-semibold truncate">{b.name}</span>
                      <span
                        className={`text-[10px] font-mono tabular-nums flex-shrink-0 ${
                          active ? 'opacity-80' : 'text-[var(--sn-dim)]'
                        }`}
                      >
                        {b.chaptersCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  // Panel de Capítulos
  const renderChaptersPanel = () => (
    <div className="flex flex-col h-full min-h-0">
      <div className="px-3 py-2.5 border-b border-[var(--sn-border)] flex-shrink-0">
        <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.12em] text-[var(--sn-muted)]">
          {selectedBook.testament === 'AT' ? 'Antiguo Test.' : 'Nuevo Test.'}
        </div>
        <div className="flex items-baseline justify-between gap-2 mt-0.5">
          <h4 className="text-sm font-bold text-[var(--sn-text-strong)] truncate">{selectedBook.name}</h4>
          <span className="text-[10px] text-[var(--sn-muted)] font-mono tabular-nums flex-shrink-0">
            {selectedBook.chaptersCount} cap.
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2.5">
        <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-4 lg:grid-cols-3 gap-1.5">
          {Array.from({ length: selectedBook.chaptersCount }, (_, i) => i + 1).map(cap => {
            const active = cap === selectedChapter;
            return (
              <button
                key={cap}
                type="button"
                onClick={() => handleSelectChapter(cap)}
                className={`h-10 md:h-9 rounded-xl text-xs font-bold font-mono tabular-nums transition-colors border ${
                  active
                    ? 'bg-[#99f6e4] text-[#042f2e] border-[#5eead4]'
                    : 'bg-[var(--sn-surface-2)] text-[var(--sn-text-strong)] border-[var(--sn-border)] hover:border-[var(--sn-emerald)]'
                }`}
              >
                {cap}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  // Panel de Lectura del Capítulo Completo
  const renderReaderPanel = () => (
    <div className="flex flex-col h-full min-h-0">
      {/* Barra de ubicación actual y controles de lectura */}
      <div className="px-3 sm:px-4 py-2.5 border-b border-[var(--sn-border)] flex flex-wrap items-center justify-between gap-2 flex-shrink-0 bg-[var(--sn-surface)]">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => handleStepChapter(-1)}
            className="w-8 h-8 rounded-full bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-[var(--sn-text-strong)] flex items-center justify-center flex-shrink-0"
            title="Capítulo anterior"
            aria-label="Capítulo anterior"
          >
            <ChevronLeft size={15} />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--sn-muted)] truncate">
              <MapPin size={10} className="text-[var(--sn-emerald)] dark:text-[#99f6e4] flex-shrink-0" />
              <span className="truncate">{selectedBook.testament === 'AT' ? 'Antiguo Testamento' : 'Nuevo Testamento'} · {selectedBook.category}</span>
            </div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm sm:text-base font-extrabold text-[var(--sn-text-strong)] tracking-tight truncate">
                {selectedBook.name} {selectedChapter}
              </h4>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--sn-chip-bg)] text-[var(--sn-chip-ink)] tabular-nums flex-shrink-0">
                {verses.length} v.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleStepChapter(1)}
            className="w-8 h-8 rounded-full bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-[var(--sn-text-strong)] flex items-center justify-center flex-shrink-0"
            title="Capítulo siguiente"
            aria-label="Capítulo siguiente"
          >
            <ChevronRight size={15} />
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {verses.length > 0 && (
            <button
              type="button"
              onClick={() => setShowVerseJump(v => !v)}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                showVerseJump
                  ? 'bg-[#99f6e4] text-[#042f2e] border-[#5eead4]'
                  : 'bg-[var(--sn-surface-2)] text-[var(--sn-muted)] border-[var(--sn-border)]'
              }`}
            >
              Ir a v.
            </button>
          )}
          <div className="flex items-center bg-[var(--sn-surface-2)] border border-[var(--sn-border)] rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setFontSize(s => Math.max(13, s - 1))}
              className="w-6 h-6 inline-flex items-center justify-center text-[var(--sn-muted)]"
              title="Reducir letra"
              aria-label="Reducir letra"
            >
              <ZoomOut size={12} />
            </button>
            <span className="px-1 text-[10px] font-mono font-bold text-[var(--sn-text-strong)] tabular-nums">
              {fontSize}
            </span>
            <button
              type="button"
              onClick={() => setFontSize(s => Math.min(26, s + 1))}
              className="w-6 h-6 inline-flex items-center justify-center text-[var(--sn-muted)]"
              title="Aumentar letra"
              aria-label="Aumentar letra"
            >
              <ZoomIn size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* Tira desplegable para saltar directo a cualquier versículo del capítulo */}
      {showVerseJump && verses.length > 0 && (
        <div className="px-3 sm:px-4 py-2 border-b border-[var(--sn-border)] bg-[var(--sn-surface-2)] flex items-center gap-1 overflow-x-auto scrollbar-none flex-shrink-0">
          {verses.map(v => (
            <button
              key={v.verse}
              type="button"
              onClick={() => {
                setHighlightVerse(v.verse);
                setShowVerseJump(false);
              }}
              className={`min-w-[30px] h-7 px-1.5 rounded-lg text-[11px] font-mono font-bold tabular-nums flex-shrink-0 transition-colors ${
                highlightVerse === v.verse
                  ? 'bg-[#99f6e4] text-[#042f2e]'
                  : 'bg-[var(--sn-surface)] text-[var(--sn-text-strong)] border border-[var(--sn-border)]'
              }`}
            >
              {v.verse}
            </button>
          ))}
        </div>
      )}

      {/* Cuerpo con todos los versículos del capítulo */}
      <div ref={readerScrollRef} className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-3 space-y-1.5">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-[var(--sn-muted)]">
            <Loader2 size={20} className="animate-spin text-[var(--sn-emerald)] dark:text-[#99f6e4]" />
            <span>Cargando {selectedBook.name} {selectedChapter}...</span>
          </div>
        ) : verses.length === 0 ? (
          <div className="py-16 text-center text-xs text-[var(--sn-muted)]">
            No se encontraron versículos para este capítulo.
          </div>
        ) : (
          verses.map((v, idx) => {
            const ref = `${selectedBook.name} ${selectedChapter}:${v.verse}`;
            const isAdded = addedRefs.has(ref);
            const isHighlighted = highlightVerse === v.verse;
            return (
              <div
                key={v.verse}
                ref={el => {
                  verseRefs.current[v.verse] = el;
                }}
                onClick={() => setHighlightVerse(prev => (prev === v.verse ? null : v.verse))}
                className={`group rounded-2xl px-3 py-2.5 border transition-colors cursor-pointer ${
                  isHighlighted
                    ? 'bg-[#99f6e4]/18 dark:bg-[#99f6e4]/12 border-[#0d9488]/40 dark:border-[#99f6e4]/35'
                    : 'bg-transparent border-transparent hover:bg-[var(--sn-surface-2)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <p
                    className="font-serif leading-[1.68] text-[var(--sn-text-strong)] select-text flex-1"
                    style={{ fontSize: `${fontSize}px` }}
                  >
                    <span className="inline-block min-w-[1.5rem] mr-1.5 text-[11px] font-mono font-bold text-[#c2410c] dark:text-[#fed7aa] tabular-nums align-baseline">
                      {v.verse}
                    </span>
                    {v.text}
                  </p>

                  <div
                    className={`flex items-center gap-1 flex-shrink-0 transition-opacity ${
                      isHighlighted || isAdded ? 'opacity-100' : 'opacity-65 sm:opacity-0 sm:group-hover:opacity-100'
                    }`}
                    onClick={e => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleCopy(ref, v.text)}
                      className="w-7 h-7 rounded-full bg-[var(--sn-surface-2)] border border-[var(--sn-border)] flex items-center justify-center text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]"
                      title="Copiar versículo"
                      aria-label="Copiar versículo"
                    >
                      {copiedRef === ref ? <Check size={12} className="text-[#0d9488] dark:text-[#99f6e4]" /> : <Copy size={12} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPreview(chapterItems, idx)}
                      className="w-7 h-7 rounded-full bg-[var(--sn-surface-2)] border border-[var(--sn-border)] flex items-center justify-center text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]"
                      title="Proyectar en grande"
                      aria-label="Proyectar en grande"
                    >
                      <Maximize2 size={12} />
                    </button>
                    {onAddVerse && (
                      <button
                        type="button"
                        disabled={isAdded}
                        onClick={() => handleAddSingle(v.verse, v.text)}
                        className={`h-7 px-2 rounded-full text-[10px] font-bold flex items-center gap-0.5 border transition-colors ${
                          isAdded
                            ? 'bg-[#0d9488]/15 border-[#0d9488]/25 text-[#0d9488] dark:text-[#99f6e4]'
                            : 'bg-[#115e59] text-white border-[#115e59] dark:bg-[#99f6e4] dark:text-[#042f2e] dark:border-[#99f6e4]'
                        }`}
                        title={isAdded ? 'Ya está en citas' : 'Añadir a citas de la prédica'}
                      >
                        {isAdded ? <Check size={10} /> : <Plus size={10} />}
                        <span className="hidden sm:inline">{isAdded ? 'En citas' : 'Cita'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pie de navegación entre capítulos */}
      <div className="px-3 sm:px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] border-t border-[var(--sn-border)] flex items-center justify-between gap-2 bg-[var(--sn-surface)] flex-shrink-0">
        <button
          type="button"
          onClick={() => handleStepChapter(-1)}
          className="h-8 px-3 rounded-full bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-xs font-semibold text-[var(--sn-text-strong)] inline-flex items-center gap-1"
        >
          <ChevronLeft size={14} />
          <span>Anterior</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobilePane('chapters');
            setIpadLeftPane('chapters');
          }}
          className="text-[11px] font-mono font-bold text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] tabular-nums"
        >
          {selectedBook.name} · {selectedChapter} / {selectedBook.chaptersCount}
        </button>

        <button
          type="button"
          onClick={() => handleStepChapter(1)}
          className="h-8 px-3 rounded-full bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e] text-xs font-semibold inline-flex items-center gap-1"
        >
          <span>Siguiente</span>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );

  // Resultados de búsqueda global
  const renderSearchResults = () => (
    <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2">
      <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--sn-muted)] px-1 flex items-center justify-between">
        <span>{searching ? 'Buscando en toda la Biblia...' : `${searchResults.length} resultados para «${query.trim()}»`}</span>
        <button
          type="button"
          onClick={() => setQuery('')}
          className="text-[#0d9488] dark:text-[#99f6e4] font-bold normal-case tracking-normal"
        >
          Volver al lector
        </button>
      </div>

      {!searching && searchResults.length === 0 ? (
        <div className="py-12 text-center text-xs text-[var(--sn-muted)]">
          Sin coincidencias. Prueba con una cita (ej. <strong className="text-[var(--sn-text-strong)]">Juan 3:16</strong>) o una palabra (ej. <strong className="text-[var(--sn-text-strong)]">gracia</strong>).
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {searchResults.map((r, i) => {
            const isAdded = addedRefs.has(r.reference);
            const previewItems: PreviewItem[] = searchResults.map(res => ({
              id: `sr-${res.reference}`,
              kind: 'bible',
              label: `RVR1960 · ${res.book}`,
              title: res.reference,
              body: res.text,
            }));
            return (
              <div
                key={r.reference}
                className="p-3 rounded-2xl bg-[var(--sn-surface-2)] border border-[var(--sn-border)] space-y-2 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#c2410c] dark:text-[#fed7aa]">
                      {r.reference}
                    </span>
                    <span className="text-[9.5px] font-mono text-[var(--sn-dim)]">RVR1960</span>
                  </div>
                  <p className="text-xs sm:text-[13px] font-serif text-[var(--sn-text-strong)] leading-relaxed mt-1">
                    “{r.text}”
                  </p>
                </div>

                <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-[var(--sn-border)]">
                  <button
                    type="button"
                    onClick={() => handleJumpToResult(r)}
                    className="h-7 px-2.5 rounded-full bg-[var(--sn-surface)] border border-[var(--sn-border)] text-[11px] font-semibold text-[var(--sn-text-strong)] inline-flex items-center gap-1"
                  >
                    <BookOpen size={11} />
                    <span>Ver en cap.</span>
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenPreview(previewItems, i)}
                      className="h-7 px-2.5 rounded-full bg-[var(--sn-surface)] border border-[var(--sn-border)] text-[11px] font-semibold text-[var(--sn-text-strong)] inline-flex items-center gap-1"
                    >
                      <Maximize2 size={11} />
                      <span>Ver</span>
                    </button>
                    {onAddVerse && (
                      <button
                        type="button"
                        disabled={isAdded}
                        onClick={() =>
                          onAddVerse({
                            id: `v-${Date.now()}-${r.reference}`,
                            reference: r.reference,
                            version: 'RVR1960',
                            text: r.text,
                          })
                        }
                        className={`h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                          isAdded
                            ? 'bg-[#0d9488]/15 text-[#0d9488] dark:text-[#99f6e4]'
                            : 'bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e]'
                        }`}
                      >
                        {isAdded ? <Check size={11} /> : <Plus size={11} />}
                        <span>{isAdded ? 'Añadido' : 'Cita'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const showingSearch = query.trim().length >= 2;

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/55 backdrop-blur-sm flex items-center justify-center md:p-4 lg:p-6"
      onClick={onClose}
    >
      <div
        className="w-full h-full md:h-[90dvh] md:max-w-[1280px] bg-[var(--sn-surface)] text-[var(--sn-text-strong)] md:rounded-[26px] md:border md:border-[var(--sn-border-strong)] shadow-2xl flex flex-col overflow-hidden animate-scaleIn font-sans"
        onClick={e => e.stopPropagation()}
      >
        {/* Header superior con ubicación actual + buscador global */}
        <div className="pt-[max(0.65rem,env(safe-area-inset-top,0px))] md:pt-3 pb-2.5 px-3 sm:px-4 border-b border-[var(--sn-border)] flex flex-col gap-2.5 flex-shrink-0 bg-[var(--sn-surface)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[var(--sn-icon-tile-bg)] text-[var(--sn-icon-tile-ink)] flex items-center justify-center flex-shrink-0">
                <BookMarked size={16} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold tracking-tight text-[var(--sn-text-strong)] truncate">
                  Biblia Reina Valera 1960
                </h3>
                <button
                  type="button"
                  onClick={() => setMobilePane('books')}
                  className="text-[11px] font-mono text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] truncate flex items-center gap-1"
                >
                  <span>{selectedBook.testament}</span>
                  <span>›</span>
                  <span className="font-bold text-[var(--sn-emerald)] dark:text-[#99f6e4]">{selectedBook.name}</span>
                  <span>›</span>
                  <span>Cap. {selectedChapter}</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-[var(--sn-text-strong)] flex items-center justify-center flex-shrink-0"
              aria-label="Cerrar Biblia"
            >
              <X size={16} />
            </button>
          </div>

          {/* Buscador global de citas y palabras */}
          <div className="relative w-full">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sn-dim)]" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Buscar cita (Juan 3:16, Salmos 23) o palabra (gracia, fe)…"
              className="w-full h-9 pl-9 pr-9 rounded-xl bg-[var(--sn-surface-2)] border border-[var(--sn-border)] focus:border-[var(--sn-emerald)] text-xs sm:text-[13px] text-[var(--sn-text-strong)] placeholder:text-[var(--sn-dim)] outline-none transition-colors"
            />
            {searching ? (
              <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[var(--sn-muted)]" />
            ) : query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[var(--sn-muted)]"
                aria-label="Limpiar búsqueda"
              >
                <X size={13} />
              </button>
            ) : null}
          </div>

          {/* Selector de pestaña SOLO en Smartphone (< md) */}
          {!showingSearch && (
            <div className="md:hidden grid grid-cols-3 gap-0.5 p-0.5 rounded-xl bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-xs font-bold">
              {([
                { k: 'books', l: 'Libros (66)' },
                { k: 'chapters', l: `Cap. (${selectedBook.chaptersCount})` },
                { k: 'read', l: `${selectedBook.name.slice(0, 7)} ${selectedChapter}` },
              ] as const).map(tab => (
                <button
                  key={tab.k}
                  type="button"
                  onClick={() => setMobilePane(tab.k)}
                  className={`h-8 rounded-[10px] truncate px-1.5 transition-colors ${
                    mobilePane === tab.k
                      ? 'bg-[#99f6e4] text-[#042f2e]'
                      : 'text-[var(--sn-muted)]'
                  }`}
                >
                  {tab.l}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contenido adaptativo: Búsqueda | Smartphone (1 columna) | iPad (2 columnas) | Escritorio (3 columnas) */}
        {showingSearch ? (
          renderSearchResults()
        ) : (
          <div className="flex-1 min-h-0 flex overflow-hidden">
            {/* SMARTPHONE (< md): muestra 1 vista activa a la vez */}
            <div className="md:hidden flex-1 min-h-0 w-full flex flex-col">
              {mobilePane === 'books' && renderBooksPanel()}
              {mobilePane === 'chapters' && renderChaptersPanel()}
              {mobilePane === 'read' && renderReaderPanel()}
            </div>

            {/* iPAD (md .. lg): 2 columnas (Libros/Capítulos | Lectura) */}
            <div className="hidden md:flex lg:hidden w-full min-h-0">
              <div className="w-[290px] flex-shrink-0 border-r border-[var(--sn-border)] flex flex-col min-h-0">
                <div className="p-2 border-b border-[var(--sn-border)] flex-shrink-0">
                  <div className="grid grid-cols-2 gap-0.5 p-0.5 rounded-xl bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setIpadLeftPane('books')}
                      className={`h-7 rounded-[10px] transition-colors ${
                        ipadLeftPane === 'books' ? 'bg-[#99f6e4] text-[#042f2e]' : 'text-[var(--sn-muted)]'
                      }`}
                    >
                      Libros (66)
                    </button>
                    <button
                      type="button"
                      onClick={() => setIpadLeftPane('chapters')}
                      className={`h-7 rounded-[10px] transition-colors ${
                        ipadLeftPane === 'chapters' ? 'bg-[#99f6e4] text-[#042f2e]' : 'text-[var(--sn-muted)]'
                      }`}
                    >
                      Capítulos ({selectedBook.chaptersCount})
                    </button>
                  </div>
                </div>
                <div className="flex-1 min-h-0">
                  {ipadLeftPane === 'books' ? renderBooksPanel() : renderChaptersPanel()}
                </div>
              </div>
              <div className="flex-1 min-w-0 min-h-0">{renderReaderPanel()}</div>
            </div>

            {/* ESCRITORIO (lg+): 3 columnas simultáneas (Libros | Capítulos | Lectura) */}
            <div className="hidden lg:flex w-full min-h-0">
              <div className="w-[252px] flex-shrink-0 border-r border-[var(--sn-border)] min-h-0">
                {renderBooksPanel()}
              </div>
              <div className="w-[172px] flex-shrink-0 border-r border-[var(--sn-border)] min-h-0">
                {renderChaptersPanel()}
              </div>
              <div className="flex-1 min-w-0 min-h-0">{renderReaderPanel()}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BibleExplorerModal;

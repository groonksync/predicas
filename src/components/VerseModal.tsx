import React, { useState, useEffect } from 'react';
import { 
  X, 
  Search, 
  BookOpen, 
  Sparkles, 
  Plus, 
  BookMarked
} from 'lucide-react';
import { BibleVerse } from '../types';
import { COMMON_BIBLE_VERSES } from '../data/initialData';
import { 
  BIBLE_BOOKS, 
  BibleBookInfo, 
  getVerseText, 
  getChapterVerses, 
  searchBible,
  RVR1960VerseResult 
} from '../services/bibleService';

interface VerseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddVerse: (verse: BibleVerse) => void;
  onAddMultipleVerses?: (verses: BibleVerse[]) => void;
  isMainVerse?: boolean;
}

export const VerseModal: React.FC<VerseModalProps> = ({
  isOpen,
  onClose,
  onAddVerse,
  onAddMultipleVerses,
  isMainVerse = false,
}) => {
  const [activeTab, setActiveTab] = useState<'rvr1960' | 'catalog' | 'custom'>('rvr1960');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<RVR1960VerseResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [testamentFilter, setTestamentFilter] = useState<'ALL' | 'AT' | 'NT'>('NT');
  const [selectedBook, setSelectedBook] = useState<BibleBookInfo>(() => {
    return BIBLE_BOOKS.find(b => b.name === 'Efesios') || BIBLE_BOOKS[0];
  });
  const [selectedChapter, setSelectedChapter] = useState<number>(2);
  const [chapterVerses, setChapterVerses] = useState<{ verse: number; text: string }[]>([]);
  const [selectionMode, setSelectionMode] = useState<'single' | 'range'>('single');
  const [rangeStep, setRangeStep] = useState<'start' | 'end'>('start');
  const [selectedStartVerse, setSelectedStartVerse] = useState<number>(8);
  const [selectedEndVerse, setSelectedEndVerse] = useState<number>(8);
  const [previewText, setPreviewText] = useState<string>('');
  const [verseNotes, setVerseNotes] = useState<string>('');
  const [isLoadingChapter, setIsLoadingChapter] = useState(false);

  // Cola de versículos encadenados (permite elegir de distintos libros antes de guardar)
  const [queuedVerses, setQueuedVerses] = useState<BibleVerse[]>([]);

  const [customRef, setCustomRef] = useState('');
  const [customVersion, setCustomVersion] = useState('RVR1960');
  const [customText, setCustomText] = useState('');
  const [customNotes, setCustomNotes] = useState('');

  const [catalogSearch, setCatalogSearch] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setQueuedVerses([]);
      setRangeStep('start');
      setSearchQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    let isMounted = true;
    async function fetchVerses() {
      setIsLoadingChapter(true);
      const verses = await getChapterVerses(selectedBook.name, selectedChapter);
      if (isMounted) {
        setChapterVerses(verses);
        setIsLoadingChapter(false);
      }
    }
    if (isOpen && activeTab === 'rvr1960') {
      fetchVerses();
    }
    return () => { isMounted = false; };
  }, [selectedBook, selectedChapter, isOpen, activeTab]);

  useEffect(() => {
    let isMounted = true;
    async function updatePreview() {
      const result = await getVerseText(
        selectedBook.name,
        selectedChapter,
        selectedStartVerse,
        selectedEndVerse
      );
      if (isMounted && result) {
        setPreviewText(result.text);
      }
    }
    if (isOpen && activeTab === 'rvr1960' && chapterVerses.length > 0) {
      updatePreview();
    }
    return () => { isMounted = false; };
  }, [selectedBook, selectedChapter, selectedStartVerse, selectedEndVerse, chapterVerses, isOpen, activeTab]);

  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      const results = await searchBible(searchQuery.trim(), 20);
      setSearchResults(results);
      setIsSearching(false);
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  if (!isOpen) return null;

  const filteredBooks = BIBLE_BOOKS.filter(b => {
    if (testamentFilter === 'ALL') return true;
    return b.testament === testamentFilter;
  });

  const filteredCatalog = COMMON_BIBLE_VERSES.filter(
    v => v.reference.toLowerCase().includes(catalogSearch.toLowerCase()) ||
         v.text.toLowerCase().includes(catalogSearch.toLowerCase())
  );

  const handleVerseClick = (vNum: number) => {
    if (selectionMode === 'single') {
      setSelectedStartVerse(vNum);
      setSelectedEndVerse(vNum);
      setRangeStep('start');
      return;
    }
    if (rangeStep === 'start') {
      setSelectedStartVerse(vNum);
      setSelectedEndVerse(vNum);
      setRangeStep('end');
    } else {
      const start = Math.min(selectedStartVerse, vNum);
      const end = Math.max(selectedStartVerse, vNum);
      setSelectedStartVerse(start);
      setSelectedEndVerse(end);
      setRangeStep('start');
    }
  };

  const buildCurrentRVR1960Verse = (): BibleVerse | null => {
    if (!previewText) return null;
    const refString = selectedEndVerse > selectedStartVerse
      ? `${selectedBook.name} ${selectedChapter}:${selectedStartVerse}-${selectedEndVerse}`
      : `${selectedBook.name} ${selectedChapter}:${selectedStartVerse}`;
    return {
      id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      reference: refString,
      version: 'RVR1960',
      text: previewText.trim(),
      notes: verseNotes.trim()
    };
  };

  const handleQueueVerse = (verse: BibleVerse) => {
    setQueuedVerses(prev => {
      if (prev.some(v => v.reference === verse.reference)) return prev;
      return [...prev, verse];
    });
  };

  const handleRemoveQueuedVerse = (id: string) => {
    setQueuedVerses(prev => prev.filter(v => v.id !== id));
  };

  const handleQueueCurrentRVR1960 = () => {
    const v = buildCurrentRVR1960Verse();
    if (!v) return;
    handleQueueVerse(v);
    setVerseNotes('');
  };

  const handleSaveQueuedVerses = () => {
    if (queuedVerses.length === 0) return;
    if (onAddMultipleVerses) {
      onAddMultipleVerses(queuedVerses);
    } else {
      queuedVerses.forEach(v => onAddVerse(v));
    }
    setQueuedVerses([]);
    onClose();
  };

  const handleApplyRVR1960 = () => {
    const current = buildCurrentRVR1960Verse();
    if (!isMainVerse && queuedVerses.length > 0) {
      const all = current && !queuedVerses.some(v => v.reference === current.reference)
        ? [...queuedVerses, current]
        : queuedVerses;
      if (onAddMultipleVerses) {
        onAddMultipleVerses(all);
      } else {
        all.forEach(v => onAddVerse(v));
      }
      setQueuedVerses([]);
      onClose();
      return;
    }
    if (!current) return;
    onAddVerse(current);
    onClose();
  };

  const handleSelectSearchResult = (result: RVR1960VerseResult) => {
    const v: BibleVerse = {
      id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      reference: result.reference,
      version: 'RVR1960',
      text: result.text.trim(),
      notes: ''
    };
    if (!isMainVerse && queuedVerses.length > 0) {
      handleQueueVerse(v);
      return;
    }
    onAddVerse(v);
    onClose();
  };

  const handleSelectFromCatalog = (verse: BibleVerse) => {
    const v: BibleVerse = {
      ...verse,
      id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    };
    if (!isMainVerse && queuedVerses.length > 0) {
      handleQueueVerse(v);
      return;
    }
    onAddVerse(v);
    onClose();
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customRef.trim() || !customText.trim()) return;

    onAddVerse({
      id: `v-${Date.now()}`,
      reference: customRef.trim(),
      version: customVersion.trim() || 'RVR1960',
      text: customText.trim(),
      notes: customNotes.trim()
    });

    setCustomRef('');
    setCustomText('');
    setCustomNotes('');
    onClose();
  };

  const currentRefString = selectedEndVerse > selectedStartVerse
    ? `${selectedBook.name} ${selectedChapter}:${selectedStartVerse}-${selectedEndVerse}`
    : `${selectedBook.name} ${selectedChapter}:${selectedStartVerse}`;
  const isCurrentAlreadyQueued = queuedVerses.some(v => v.reference === currentRefString);

  return (
    <div className="fixed inset-0 z-[80] bg-[#0f172a]/50 dark:bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5 font-sans select-none">
      <div className="sn-dialog w-full max-w-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh] rounded-t-[28px] rounded-b-none sm:rounded-[24px] pb-[env(safe-area-inset-bottom,0px)] sm:pb-0 animate-slideUp sm:animate-scaleIn">
        
        {/* Grabber iOS en móvil */}
        <div className="pt-2.5 pb-1 sm:hidden flex-shrink-0">
          <div className="ios-sheet-handle" />
        </div>

        {/* Cabecera del Modal */}
        <div className="px-5 sm:px-6 pt-3 sm:pt-5 pb-3.5 flex items-center justify-between border-b border-[var(--sn-border)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[11px] bg-[var(--sn-forest)] text-[var(--sn-forest-ink)] flex items-center justify-center font-bold text-xs flex-shrink-0">
              <BookOpen size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-[var(--sn-text-strong)] text-base leading-tight tracking-[-0.02em] truncate">
                {isMainVerse ? "Aplicar Pasaje Central" : "Añadir Cita Bíblica"}
              </h3>
              <span className="text-[11px] text-[var(--sn-muted)] font-medium block truncate">
                Biblia Reina Valera 1960 · {isMainVerse ? "Pasaje base del sermón" : "Versículo complementario"}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="sn-circle-btn w-9 h-9 flex-shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        {/* Pestañas con radios concéntricos */}
        <div className="px-4 sm:px-5 pt-2.5 pb-1.5 space-y-2.5 sm:space-y-2 flex-shrink-0">
          <div className="bg-[var(--sn-surface-2)] border border-[var(--sn-border)] p-1 sm:p-0.5 rounded-2xl sm:rounded-xl flex items-center gap-1 sm:gap-0.5">
            <button
              onClick={() => setActiveTab('rvr1960')}
              className={`flex-1 h-10 sm:h-8 text-[13px] sm:text-xs font-semibold rounded-xl sm:rounded-[10px] transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'rvr1960'
                  ? 'sn-pill-active'
                  : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
              }`}
            >
              <BookMarked size={14} className="sm:w-[13px] sm:h-[13px]" />
              <span>Biblia</span>
              <span className="hidden sm:inline">RVR 1960</span>
            </button>
            <button
              onClick={() => setActiveTab('catalog')}
              className={`flex-1 h-10 sm:h-8 text-[13px] sm:text-xs font-semibold rounded-xl sm:rounded-[10px] transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'catalog'
                  ? 'sn-pill-active'
                  : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
              }`}
            >
              <Sparkles size={14} className="sm:w-[13px] sm:h-[13px]" />
              <span>Sugeridos</span>
            </button>
            <button
              onClick={() => setActiveTab('custom')}
              className={`flex-1 h-10 sm:h-8 text-[13px] sm:text-xs font-semibold rounded-xl sm:rounded-[10px] transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'custom'
                  ? 'sn-pill-active'
                  : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
              }`}
            >
              <Plus size={14} className="sm:w-[13px] sm:h-[13px]" />
              <span>Manual</span>
            </button>
          </div>

          {activeTab === 'rvr1960' && (
            <div className="flex items-center gap-1.5 text-[13px] sm:text-[10.5px] font-sans font-medium text-[var(--sn-muted)] overflow-x-auto scrollbar-none">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 sm:px-2 sm:py-0.5 rounded-lg sm:rounded-md bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-[var(--sn-text-strong)] whitespace-nowrap">
                <span className="font-bold text-[#0d9488] dark:text-[#99f6e4]">1</span> {selectedBook.name}
              </span>
              <span className="opacity-40">›</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 sm:px-2 sm:py-0.5 rounded-lg sm:rounded-md bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-[var(--sn-text-strong)] whitespace-nowrap">
                <span className="font-bold text-[#0d9488] dark:text-[#99f6e4]">2</span> Cap. {selectedChapter}
              </span>
              <span className="opacity-40">›</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 sm:px-2 sm:py-0.5 rounded-lg sm:rounded-md bg-[#99f6e4]/25 border border-[#99f6e4]/35 text-[#042f2e] dark:text-[#99f6e4] whitespace-nowrap font-bold tabular-nums">
                <span>3</span> v.{selectedEndVerse > selectedStartVerse ? `${selectedStartVerse}-${selectedEndVerse}` : selectedStartVerse}
              </span>
            </div>
          )}
        </div>

        {/* Bandeja de versículos encadenados de distintos libros */}
        {!isMainVerse && queuedVerses.length > 0 && (
          <div className="mx-6 mt-2 p-3 rounded-2xl bg-[#F4F5F7] dark:bg-[#181818] border border-black/[0.05] dark:border-[#99f6e4]/25 space-y-2 animate-fadeIn">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#1C1C1E] dark:text-[#99f6e4] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#99f6e4]" />
                <span>{queuedVerses.length} {queuedVerses.length === 1 ? 'versículo listo' : 'versículos listos'} para agregar</span>
              </span>
              <button
                type="button"
                onClick={handleSaveQueuedVerses}
                className="px-3 py-1 rounded-xl text-[11px] font-bold bg-[#1C1C1E] text-white dark:bg-[#99f6e4] dark:text-black active:scale-95 transition-all"
              >
                Guardar ({queuedVerses.length})
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
              {queuedVerses.map(qv => (
                <span
                  key={qv.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--sn-surface)] text-[var(--sn-text-strong)] border border-[var(--sn-border)]"
                >
                  <span>{qv.reference}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveQueuedVerse(qv.id)}
                    className="text-[var(--sn-muted)] hover:text-[var(--sn-coral)] transition-colors"
                    title="Quitar de la lista"
                  >
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="px-4 sm:px-6 py-3.5 sm:py-4 overflow-y-auto flex-1 min-h-0 space-y-4">
          {activeTab === 'rvr1960' && (
            <div className="space-y-4">
              <div className="relative">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sn-dim)]" />
                <input
                  type="text"
                  placeholder="Buscar cita o palabra clave..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-11 sm:h-10 pl-10 pr-9 text-[13px] sm:text-xs font-medium bg-[var(--sn-surface-2)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] rounded-full text-[var(--sn-text-strong)] placeholder:text-[var(--sn-dim)] outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {searchQuery.trim().length >= 2 ? (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[var(--sn-muted)] px-1">
                    <span>Resultados en RVR1960 ({searchResults.length})</span>
                    {isSearching && <span>Buscando en los 66 libros...</span>}
                  </div>

                  {searchResults.length === 0 && !isSearching ? (
                    <div className="sn-tile p-6 text-center text-xs text-[var(--sn-muted)]">
                      No se encontraron versículos para "{searchQuery}".
                    </div>
                  ) : (
                    searchResults.map((res, i) => (
                      <div
                        key={i}
                        onClick={() => handleSelectSearchResult(res)}
                        className="sn-tile p-3.5 hover:border-[var(--sn-forest)] cursor-pointer transition-all active:scale-[0.99]"
                      >
                        <div className="flex items-center justify-between mb-1 gap-2">
                          <span className="font-bold text-[var(--sn-text-strong)] text-xs">
                            {res.reference}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {!isMainVerse && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleQueueVerse({
                                    id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                                    reference: res.reference,
                                    version: 'RVR1960',
                                    text: res.text.trim(),
                                    notes: ''
                                  });
                                }}
                                className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#1C1C1E] text-white dark:bg-[#99f6e4]/15 dark:text-[#99f6e4] hover:opacity-85 transition-opacity"
                                title="Agregar a la lista para seguir eligiendo otros libros"
                              >
                                {queuedVerses.some(q => q.reference === res.reference) ? '✓ En lista' : '+ Lista'}
                              </button>
                            )}
                            <span className="text-[10px] bg-[var(--sn-surface)] border border-[var(--sn-border)] px-2 py-0.5 rounded-full text-[var(--sn-muted)] font-bold">
                              RVR1960
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-[var(--sn-muted)] line-clamp-2 leading-relaxed">
                          "{res.text}"
                        </p>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="space-y-4 sm:space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-[13px] sm:text-[10px] sm:font-mono font-semibold sm:uppercase sm:tracking-[0.14em] text-[var(--sn-muted)]">
                      Testamento
                    </span>
                    <div className="grid grid-cols-3 sm:flex items-center gap-1 bg-[var(--sn-surface-2)] border border-[var(--sn-border)] p-1 rounded-2xl sm:rounded-full text-[13px] sm:text-[10px] font-semibold">
                      {(['ALL', 'AT', 'NT'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTestamentFilter(t)}
                          className={`h-10 sm:h-auto sm:px-2.5 sm:py-1 rounded-xl sm:rounded-full transition-all whitespace-nowrap flex items-center justify-center ${
                            testamentFilter === t
                              ? 'sn-pill-active'
                              : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
                          }`}
                        >
                          {t === 'ALL' ? 'Todos (66)' : t === 'AT' ? 'Antiguo (39)' : 'Nuevo (27)'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-2.5">
                    <div className="sm:col-span-2">
                      <label className="block text-[13px] sm:text-[10px] sm:font-mono font-semibold sm:uppercase sm:tracking-[0.14em] text-[var(--sn-muted)] mb-1.5 sm:mb-1">
                        Libro de la Biblia
                      </label>
                      <select
                        value={selectedBook.name}
                        onChange={(e) => {
                          const found = BIBLE_BOOKS.find(b => b.name === e.target.value);
                          if (found) {
                            setSelectedBook(found);
                            setSelectedChapter(1);
                            setSelectedStartVerse(1);
                            setSelectedEndVerse(1);
                            setRangeStep('start');
                          }
                        }}
                        className="sn-input w-full h-12 sm:h-auto text-[13px] sm:text-xs font-semibold px-3.5 sm:p-2.5 rounded-2xl sm:rounded-xl"
                      >
                        {filteredBooks.map((b) => (
                          <option key={b.name} value={b.name}>
                            {b.name} ({b.chaptersCount} caps.)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[13px] sm:text-[10px] sm:font-mono font-semibold sm:uppercase sm:tracking-[0.14em] text-[var(--sn-muted)] mb-1.5 sm:mb-1">
                        Capítulo
                      </label>
                      <select
                        value={selectedChapter}
                        onChange={(e) => {
                          setSelectedChapter(Number(e.target.value));
                          setSelectedStartVerse(1);
                          setSelectedEndVerse(1);
                          setRangeStep('start');
                        }}
                        className="sn-input w-full h-12 sm:h-auto text-[13px] sm:text-xs font-semibold px-3.5 sm:p-2.5 sm:text-center rounded-2xl sm:rounded-xl"
                      >
                        {Array.from({ length: selectedBook.chaptersCount }, (_, i) => i + 1).map((c) => (
                          <option key={c} value={c}>
                            Capítulo {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2.5 sm:space-y-2">
                    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 text-[13px] sm:text-[11px]">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <span className="text-[13px] sm:text-[10px] sm:font-mono font-semibold sm:uppercase sm:tracking-[0.14em] text-[var(--sn-muted)]">
                          Versículos
                        </span>
                        {/* Modo: Un versículo vs Rango */}
                        <div className="grid grid-cols-2 sm:inline-flex items-center bg-[var(--sn-surface-2)] border border-[var(--sn-border)] p-1 sm:p-0.5 rounded-2xl sm:rounded-full text-[13px] sm:text-[10px] font-semibold">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectionMode('single');
                              setSelectedEndVerse(selectedStartVerse);
                              setRangeStep('start');
                            }}
                            className={`h-10 sm:h-auto sm:px-2.5 sm:py-0.5 rounded-xl sm:rounded-full transition-all flex items-center justify-center ${
                              selectionMode === 'single'
                                ? 'sn-pill-active'
                                : 'text-[var(--sn-muted)]'
                            }`}
                          >
                            Un versículo
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectionMode('range');
                              setRangeStep('start');
                            }}
                            className={`h-10 sm:h-auto sm:px-2.5 sm:py-0.5 rounded-xl sm:rounded-full transition-all flex items-center justify-center ${
                              selectionMode === 'range'
                                ? 'sn-pill-active'
                                : 'text-[var(--sn-muted)]'
                            }`}
                          >
                            Rango
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2">
                        {selectionMode === 'range' && rangeStep === 'end' && (
                          <span className="text-[13px] sm:text-[10px] font-semibold text-emerald-600 dark:text-[#99f6e4]">
                            Toca el versículo final
                          </span>
                        )}
                        <span className="font-bold text-[var(--sn-text-strong)] text-[13px] sm:text-xs tabular-nums">
                          {currentRefString}
                        </span>
                      </div>
                    </div>

                    {isLoadingChapter ? (
                      <div className="p-5 text-center text-[13px] sm:text-xs text-[var(--sn-muted)]">Cargando versículos...</div>
                    ) : (
                      <div className="sn-tile grid grid-cols-6 sm:flex sm:flex-wrap gap-2 sm:gap-1.5 max-h-52 sm:max-h-28 overflow-y-auto p-3 sm:p-2.5">
                        {chapterVerses.map(({ verse }) => {
                          const isSelected = verse >= selectedStartVerse && verse <= selectedEndVerse;
                          const isBoundary = verse === selectedStartVerse || verse === selectedEndVerse;
                          return (
                            <button
                              key={verse}
                              type="button"
                              onClick={() => handleVerseClick(verse)}
                              className={`h-11 sm:w-7 sm:h-7 rounded-xl sm:rounded-[9px] text-[13px] sm:text-xs font-bold transition-all flex items-center justify-center tabular-nums ${
                                isBoundary
                                  ? 'bg-[var(--sn-forest)] text-[var(--sn-forest-ink)]'
                                  : isSelected
                                    ? 'bg-[var(--sn-lime)]/40 text-[var(--sn-text-strong)] font-extrabold'
                                    : 'bg-[var(--sn-surface)] border border-[var(--sn-border)] text-[var(--sn-text)] hover:border-[var(--sn-forest)]'
                              }`}
                            >
                              {verse}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="sn-tile p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] sm:text-xs font-bold text-[var(--sn-text-strong)] tracking-tight">
                        {selectedBook.name} {selectedChapter}:{selectedStartVerse}
                        {selectedEndVerse > selectedStartVerse ? `-${selectedEndVerse}` : ''}
                      </span>
                      <span className="sn-live-chip text-[13px] sm:text-[10px] px-2.5 py-0.5 font-semibold">
                        RVR1960
                      </span>
                    </div>

                    <p className="text-[13px] sm:text-sm font-serif italic text-[var(--sn-text)] leading-relaxed max-h-36 sm:max-h-32 overflow-y-auto pr-1">
                      {previewText ? `“${previewText}”` : 'Cargando texto bíblico...'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-[13px] sm:text-[10px] sm:font-mono font-semibold sm:uppercase sm:tracking-[0.14em] text-[var(--sn-muted)] mb-1.5 sm:mb-1">
                      Nota o comentario (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Nota teológica para este pasaje..."
                      value={verseNotes}
                      onChange={(e) => setVerseNotes(e.target.value)}
                      className="sn-input w-full h-11 sm:h-auto text-[13px] sm:text-xs px-3.5 sm:p-3 rounded-2xl sm:rounded-xl"
                    />
                  </div>

                  {/* Botones grandes táctiles en smartphone; fila compacta en escritorio */}
                  <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="sn-btn-sec h-12 sm:h-auto px-4 py-2 text-[13px] sm:text-xs rounded-2xl sm:rounded-full"
                    >
                      Cancelar
                    </button>
                    {!isMainVerse && (
                      <button
                        type="button"
                        onClick={handleQueueCurrentRVR1960}
                        disabled={!previewText || isCurrentAlreadyQueued}
                        className="h-12 sm:h-auto px-4 py-2.5 text-[13px] sm:text-xs bg-[#F2F3F6] hover:bg-[#E5E6EB] dark:bg-[#1E1E1E] dark:hover:bg-[#282828] text-[#1C1C1E] dark:text-[#99f6e4] font-bold rounded-2xl sm:rounded-xl border border-black/[0.06] dark:border-[#99f6e4]/25 active:scale-95 transition-all disabled:opacity-40 whitespace-nowrap flex items-center justify-center gap-1.5"
                        title="Agrega este versículo y te permite seguir eligiendo de otros libros"
                      >
                        <Plus size={14} />
                        <span>{isCurrentAlreadyQueued ? 'Ya en lista' : 'Añadir y elegir otro'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleApplyRVR1960}
                      disabled={!previewText && queuedVerses.length === 0}
                      className="h-12 sm:h-auto px-5 py-2.5 text-[13px] sm:text-xs bg-[#115e59] hover:bg-[#0f766e] text-white dark:bg-[#99f6e4] dark:hover:bg-[#5eead4] dark:text-[#042f2e] font-bold rounded-2xl sm:rounded-xl shadow-xs active:scale-95 transition-all disabled:opacity-40 whitespace-nowrap"
                    >
                      {isMainVerse
                        ? 'Aplicar como Pasaje Central'
                        : queuedVerses.length > 0
                          ? `Agregar todos (${isCurrentAlreadyQueued ? queuedVerses.length : queuedVerses.length + 1})`
                          : 'Agregar a la Prédica'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'catalog' && (
            <div className="space-y-3">
              <div className="relative">
                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sn-dim)]" />
                <input
                  type="text"
                  placeholder="Buscar versículo o palabra clave..."
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-medium bg-[var(--sn-surface-2)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] rounded-full text-[var(--sn-text-strong)] outline-none transition-colors"
                />
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {filteredCatalog.map((verse) => (
                  <div
                    key={verse.id}
                    onClick={() => handleSelectFromCatalog(verse)}
                    className="sn-tile p-3.5 hover:border-[var(--sn-forest)] cursor-pointer transition-all active:scale-[0.99]"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-[var(--sn-text-strong)] text-xs">
                        {verse.reference}
                      </span>
                      <span className="sn-live-chip text-[10px] px-2 py-0.5 font-bold">
                        {verse.version}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--sn-muted)] line-clamp-2 leading-relaxed">
                      "{verse.text}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'custom' && (
            <form onSubmit={handleAddCustom} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="block sn-eyebrow mb-1">
                    Cita Bíblica (ej. Romanos 8:28) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Libro y versículo..."
                    value={customRef}
                    onChange={(e) => setCustomRef(e.target.value)}
                    className="sn-input w-full text-xs font-bold p-3"
                  />
                </div>
                <div>
                  <label className="block sn-eyebrow mb-1">
                    Versión
                  </label>
                  <input
                    type="text"
                    value={customVersion}
                    onChange={(e) => setCustomVersion(e.target.value)}
                    className="sn-input w-full text-xs p-3 text-center font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block sn-eyebrow mb-1">
                  Texto del Versículo *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Pega aquí el pasaje bíblico..."
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  className="sn-input w-full text-xs font-medium p-3 resize-y leading-relaxed"
                />
              </div>

              <div>
                <label className="block sn-eyebrow mb-1">
                  Nota o Comentario (opcional)
                </label>
                <input
                  type="text"
                  placeholder="Comentario exegético breve..."
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  className="sn-input w-full text-xs p-3"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="sn-btn-sec px-4 py-2 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="sn-btn-primary px-5 py-2 text-xs whitespace-nowrap"
                >
                  {isMainVerse ? "Aplicar como Pasaje Central" : "Agregar a la Prédica"}
                </button>
              </div>
            </form>
          )}
        </div>

      </div>
    </div>
  );
};

export default VerseModal;

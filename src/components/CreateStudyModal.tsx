import React, { useState, useEffect, useId } from 'react';
import { 
  X, 
  BookOpen, 
  Sparkles, 
  Calendar, 
  Quote, 
  FileText, 
  ListOrdered, 
  FolderOpen, 
  Search, 
  Eye, 
  EyeOff,
  Plus, 
  Check, 
  Layers, 
  BookmarkCheck,
  Edit3
} from 'lucide-react';
import { Topic, Study, OutlinePoint } from '../types';
import { getDateInfo } from '../utils/dateInfo';
import { COMMON_BIBLE_VERSES } from '../data/initialData';
import { 
  BIBLE_BOOKS, 
  BibleBookInfo, 
  getChapterVerses, 
  getVerseText, 
  parseAndLookupReference 
} from '../services/bibleService';

interface CreateStudyModalProps {
  isOpen: boolean;
  onClose: () => void;
  topics: Topic[];
  activeTopicId: string;
  onCreateStudy: (newStudy: Study, topicId: string) => void;
  onCreateTopicOnly?: (name: string) => string;
  theme?: 'light' | 'dark';
  defaultDate?: string;
}

export const CreateStudyModal: React.FC<CreateStudyModalProps> = ({
  isOpen,
  onClose,
  topics,
  activeTopicId,
  onCreateStudy,
  onCreateTopicOnly,
  theme = 'dark',
  defaultDate,
}) => {
  const isLight = theme === 'light';

  const [selectedTopicId, setSelectedTopicId] = useState(activeTopicId || (topics[0]?.id || ''));
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [date, setDate] = useState(() => defaultDate || new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (isOpen && defaultDate) {
      setDate(defaultDate);
    }
  }, [isOpen, defaultDate]);
  
  // Modo de selección de pasaje bíblico: 'explorer' (Biblia completa interactiva) o 'direct' (Escritura rápida)
  const [passageMode, setPassageMode] = useState<'explorer' | 'direct'>('explorer');

  // Pasaje Bíblico Central (Sincronizado entre ambos modos)
  const [verseRef, setVerseRef] = useState('Efesios 2:8-9');
  const [verseVersion, setVerseVersion] = useState('RVR1960');
  const [verseText, setVerseText] = useState('Porque por gracia sois salvos por medio de la fe; y esto no de vosotros, pues es don de Dios; no por obras, para que nadie se gloríe.');
  const [isLookingUp, setIsLookingUp] = useState(false);

  // Estados del Explorador de la Biblia Completa
  const [testamentFilter, setTestamentFilter] = useState<'ALL' | 'AT' | 'NT'>('NT');
  const [bookSearchQuery, setBookSearchQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState<BibleBookInfo>(() => {
    return BIBLE_BOOKS.find(b => b.name === 'Efesios') || BIBLE_BOOKS[0];
  });
  const [selectedChapter, setSelectedChapter] = useState<number>(2);
  const [chapterVerses, setChapterVerses] = useState<{ verse: number; text: string }[]>([]);
  const [selectedVerseStart, setSelectedVerseStart] = useState<number>(8);
  const [selectedVerseEnd, setSelectedVerseEnd] = useState<number>(9);
  const [isLoadingVerses, setIsLoadingVerses] = useState(false);

  // Plantilla de Bosquejo
  const [template, setTemplate] = useState<'clasico' | 'tematico' | 'blanco'>('clasico');

  // Selector de sugerencias rápidas en modo directo
  const [showSuggestions, setShowSuggestions] = useState(false);

  const dateInfo = getDateInfo(date);

  // Alternar vista previa en vivo para maximizar espacio de edición
  const [showLivePreview, setShowLivePreview] = useState(true);

  // Crear nuevo tema inline
  const [isCreatingTopic, setIsCreatingTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState('');

  const inputId = useId();

  // Versiones bíblicas disponibles
  const availableVersions = ['RVR1960', 'NVI', 'NTV', 'LBLA'];

  // Cargar versículos del capítulo seleccionado al cambiar libro o capítulo
  useEffect(() => {
    let isMounted = true;
    async function fetchVerses() {
      setIsLoadingVerses(true);
      try {
        const verses = await getChapterVerses(selectedBook.name, selectedChapter);
        if (isMounted) {
          setChapterVerses(verses);
        }
      } catch (err) {
        console.error('Error al cargar versículos:', err);
      } finally {
        if (isMounted) setIsLoadingVerses(false);
      }
    }

    if (isOpen) {
      fetchVerses();
    }
    return () => { isMounted = false; };
  }, [selectedBook, selectedChapter, isOpen]);

  // Actualizar pasaje central al interactuar en el Explorador
  const handleSelectExplorerVerse = async (vNumber: number) => {
    setSelectedVerseStart(vNumber);
    setSelectedVerseEnd(vNumber);

    try {
      const res = await getVerseText(selectedBook.name, selectedChapter, vNumber, vNumber);
      if (res) {
        setVerseRef(res.reference);
        setVerseText(res.text);
        setVerseVersion('RVR1960');
      } else {
        const refStr = `${selectedBook.name} ${selectedChapter}:${vNumber}`;
        const match = chapterVerses.find(v => v.verse === vNumber);
        setVerseRef(refStr);
        setVerseText(match ? match.text : '');
        setVerseVersion('RVR1960');
      }
    } catch {
      const refStr = `${selectedBook.name} ${selectedChapter}:${vNumber}`;
      setVerseRef(refStr);
    }
  };

  const handleSelectExplorerRange = async (vStart: number, vEnd: number) => {
    const start = Math.min(vStart, vEnd);
    const end = Math.max(vStart, vEnd);
    setSelectedVerseStart(start);
    setSelectedVerseEnd(end);

    try {
      const res = await getVerseText(selectedBook.name, selectedChapter, start, end);
      if (res) {
        setVerseRef(res.reference);
        setVerseText(res.text);
        setVerseVersion('RVR1960');
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (!isOpen) return null;

  // Tema actualmente seleccionado
  const currentTopic = topics.find(t => t.id === selectedTopicId) || topics[0];

  // Libros filtrados por testamento y término de búsqueda
  const filteredBooks = BIBLE_BOOKS.filter(b => {
    const matchesTestament = testamentFilter === 'ALL' || b.testament === testamentFilter;
    const matchesSearch = !bookSearchQuery.trim() || 
      b.name.toLowerCase().includes(bookSearchQuery.trim().toLowerCase());
    return matchesTestament && matchesSearch;
  });

  // Cargar pasaje sugerido en modo directo
  const handleSelectSuggestedVerse = (ref: string, text: string, ver: string) => {
    setVerseRef(ref);
    setVerseText(text);
    setVerseVersion(ver);
    setShowSuggestions(false);
  };

  // Buscar y auto-cargar texto bíblico directamente de la RVR1960
  const handleAutoLookupRVR1960 = async () => {
    if (!verseRef.trim()) return;
    setIsLookingUp(true);
    try {
      const res = await parseAndLookupReference(verseRef.trim());
      if (res) {
        setVerseText(res.text);
        setVerseRef(res.reference);
        setVerseVersion('RVR1960');
      }
    } catch {
      // Ignorar error de búsqueda silenciosamente
    } finally {
      setIsLookingUp(false);
    }
  };

  // Crear nuevo tema inline
  const handleSaveNewTopic = () => {
    if (!newTopicName.trim() || !onCreateTopicOnly) return;
    const newId = onCreateTopicOnly(newTopicName.trim());
    setSelectedTopicId(newId);
    setNewTopicName('');
    setIsCreatingTopic(false);
  };

  // Puntos del bosquejo según la plantilla
  const getOutlinePoints = (): OutlinePoint[] => {
    const hasVerse = verseRef.trim().length > 0;

    if (template === 'clasico') {
      return [
        {
          id: `p-${Date.now()}-1`,
          number: 1,
          title: '1. Introducción y Contexto del Mensaje',
          scriptureRef: hasVerse ? verseRef.trim() : '',
          content: 'Explicación del trasfondo histórico y el propósito central de la enseñanza...'
        },
        {
          id: `p-${Date.now()}-2`,
          number: 2,
          title: '2. Principio Espiritual y Doctrinal',
          scriptureRef: '',
          content: 'Desarrollo de la verdad bíblica fundamental y su significado para el creyente...'
        },
        {
          id: `p-${Date.now()}-3`,
          number: 3,
          title: '3. Aplicación Práctica a la Vida Diaria',
          scriptureRef: '',
          content: 'Cómo poner en práctica este principio en la familia, el trabajo y la fe...'
        },
        {
          id: `p-${Date.now()}-4`,
          number: 4,
          title: '4. Conclusión y Llamado a la Acción',
          scriptureRef: '',
          content: 'Oración final, desafío congregacional y tiempo de respuesta en el altar...'
        }
      ];
    } else if (template === 'tematico') {
      return [
        {
          id: `p-${Date.now()}-1`,
          number: 1,
          title: '1. La Necesidad y Condición Actual',
          scriptureRef: hasVerse ? verseRef.trim() : '',
          content: 'Planteamiento del dilema que enfrenta la persona o la sociedad...'
        },
        {
          id: `p-${Date.now()}-2`,
          number: 2,
          title: '2. La Respuesta Soberana de Dios',
          scriptureRef: '',
          content: 'Lo que Dios dice y promete a través de Su Palabra...'
        },
        {
          id: `p-${Date.now()}-3`,
          number: 3,
          title: '3. Pasos de Fe y Transformación',
          scriptureRef: '',
          content: 'Decisiones concretas para vivir en la victoria de Cristo...'
        }
      ];
    } else {
      return [
        {
          id: `p-${Date.now()}-1`,
          number: 1,
          title: '1. Fundamento del Mensaje',
          scriptureRef: hasVerse ? verseRef.trim() : '',
          content: 'Escribe aquí el primer punto de tu predicación...'
        }
      ];
    }
  };

  const previewPoints = getOutlinePoints();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const initialPoints = getOutlinePoints();

    const newStudy: Study = {
      id: `study-${Date.now()}`,
      topicId: selectedTopicId,
      title: title.trim(),
      subtitle: subtitle.trim() || 'Estudio y bosquejo bíblico para predicación',
      date,
      mainVerse: {
        id: `mv-${Date.now()}`,
        reference: verseRef.trim(),
        version: verseVersion.trim() || 'RVR1960',
        text: verseText.trim()
      },
      relatedVerses: [],
      outlinePoints: initialPoints,
      detailedNotes: '',
      images: [],
      videos: [],
      quickNotes: [
        {
          id: `qn-${Date.now()}-1`,
          text: 'Pausa de silencio antes de comenzar la predicación.',
          tag: 'Pausa',
          createdAt: 'Inicio',
          isArchived: false
        }
      ],
      isArchived: false
    };

    onCreateStudy(newStudy, selectedTopicId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] bg-[#0f172a]/50 dark:bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5 lg:p-7 font-sans select-none overflow-y-auto animate-fadeIn">
      {/* Contenedor Modal (iOS Bottom Sheet en móvil, Modal centrado en escritorio) */}
      <div 
        className="sn-dialog w-full sm:w-[96vw] max-w-6xl h-[94dvh] sm:h-[94vh] max-h-[920px] rounded-t-[28px] rounded-b-none sm:rounded-[24px] pb-[env(safe-area-inset-bottom,0px)] sm:pb-0 flex flex-col overflow-hidden sm:my-auto text-[var(--sn-text)] transition-colors duration-200 animate-slideUp sm:animate-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Grabber iOS en móvil */}
        <div className="pt-2.5 pb-1 sm:hidden flex-shrink-0 bg-[var(--sn-surface)]">
          <div className="ios-sheet-handle" />
        </div>

        {/* Cabecera */}
        <div className="px-5 sm:px-8 pt-3 sm:pt-6 pb-4 sm:pb-5 flex items-center justify-between gap-3 flex-shrink-0 bg-[var(--sn-surface)] border-b border-[var(--sn-border)]">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] leading-tight text-[var(--sn-text-strong)] truncate">
              Nueva Prédica o Estudio
            </h2>
            <p className="text-xs sm:text-sm text-[var(--sn-muted)] font-normal mt-0.5 sm:mt-1 line-clamp-1">
              Organiza el tema, pasajes bíblicos y visualiza la estructura en tiempo real
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Botón para Ocultar / Ver la Vista Previa */}
            <button
              type="button"
              onClick={() => setShowLivePreview(prev => !prev)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all active:scale-95 ${
                showLivePreview
                  ? 'sn-btn-sec'
                  : 'sn-btn-primary'
              }`}
              title={showLivePreview ? 'Ocultar vista previa para ampliar espacio de edición' : 'Mostrar vista previa en vivo'}
            >
              {showLivePreview ? <EyeOff size={14} /> : <Eye size={14} />}
              <span className="hidden sm:inline">{showLivePreview ? 'Ocultar Vista' : 'Ver Vista'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="sn-circle-btn w-10 h-10"
              title="Cerrar modal"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Cuerpo Principal Dividido en Columnas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-hidden bg-[var(--sn-bg)]">
          
          {/* COLUMNA IZQUIERDA: Formulario de Configuración */}
          <form 
            id={`form-${inputId}`}
            onSubmit={handleSubmit} 
            className={`${
              showLivePreview ? 'lg:col-span-7' : 'lg:col-span-12 max-w-4xl mx-auto w-full'
            } flex flex-col min-h-0 overflow-y-auto px-6 sm:px-8 py-6 space-y-6 scrollbar-thin`}
          >
            
            {/* 1. TEMA BÍBLICO AL QUE PERTENECE */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="sn-eyebrow flex items-center gap-1.5">
                  <FolderOpen size={12} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
                  <span>Tema Bíblico al que pertenece:</span>
                </label>
                {onCreateTopicOnly && !isCreatingTopic && (
                  <button
                    type="button"
                    onClick={() => setIsCreatingTopic(true)}
                    className="sn-btn-sec text-[11px] flex items-center gap-1 px-3 py-1"
                  >
                    <Plus size={11} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
                    <span>Nuevo Tema</span>
                  </button>
                )}
              </div>

              {/* Input inline para crear nuevo tema */}
              {isCreatingTopic && (
                <div className="sn-card flex items-center gap-2 p-2.5 animate-fadeIn">
                  <input
                    type="text"
                    value={newTopicName}
                    onChange={(e) => setNewTopicName(e.target.value)}
                    placeholder="Nombre del nuevo tema bíblico..."
                    className="sn-input flex-1 px-3.5 py-2 text-xs"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveNewTopic();
                      } else if (e.key === 'Escape') {
                        setIsCreatingTopic(false);
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleSaveNewTopic}
                    disabled={!newTopicName.trim()}
                    className="sn-btn-primary px-4 py-2 text-xs flex items-center gap-1 disabled:opacity-40"
                  >
                    <Check size={13} />
                    <span>Guardar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreatingTopic(false)}
                    className="sn-circle-btn w-8 h-8"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Chips de temas bíblicos */}
              <div className="flex flex-wrap gap-2 pt-0.5">
                {topics.map((t) => {
                  const isSelected = selectedTopicId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTopicId(t.id)}
                      className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all active:scale-95 border ${
                        isSelected
                          ? 'sn-pill-active border-transparent'
                          : 'bg-[var(--sn-surface)] border-[var(--sn-border-strong)] text-[var(--sn-text)] hover:border-[var(--sn-forest)]'
                      }`}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. TÍTULO DEL MENSAJE */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="sn-eyebrow block">
                  Título del Mensaje *
                </label>
                <span className="text-[10px] text-[var(--sn-muted)] font-medium">Requerido</span>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. El Regalo Inmerecido de la Gracia, Poder para Vencer..."
                className="w-full rounded-[14px] px-4 py-3 text-sm font-semibold bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] text-[var(--sn-text-strong)] placeholder:text-[var(--sn-dim)] outline-none transition-colors"
                required
                autoFocus
              />
            </div>

            {/* 3. SUBTÍTULO O PROPÓSITO + FECHA */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="sn-eyebrow block">
                  Subtítulo o Propósito
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Ej. Bosquejo expositivo para culto dominical..."
                  className="w-full rounded-[14px] px-4 py-2.5 text-xs bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] text-[var(--sn-text-strong)] placeholder:text-[var(--sn-dim)] outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="sn-eyebrow flex items-center gap-1">
                  <Calendar size={12} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
                  <span>Fecha</span>
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`w-full rounded-[14px] px-3.5 py-2.5 text-xs font-medium bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] text-[var(--sn-text-strong)] outline-none transition-colors ${
                    !isLight ? 'scheme-dark' : ''
                  }`}
                />
              </div>
            </div>

            {/* 4. PASAJE BÍBLICO CENTRAL */}
            <div className="sn-card p-5 space-y-4">
              
              {/* Selector de Modo */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--sn-border)]">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 text-[var(--sn-text-strong)]">
                    <Quote size={14} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
                    <span>Pasaje Bíblico Central</span>
                  </h3>
                  <p className="text-[11px] text-[var(--sn-muted)] mt-0.5">
                    Selecciona explorando la Biblia completa o escribe la cita directamente
                  </p>
                </div>

                {/* Tabs de Modo */}
                <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--sn-surface-2)] border border-[var(--sn-border)] self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setPassageMode('explorer')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                      passageMode === 'explorer'
                        ? 'sn-pill-active'
                        : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
                    }`}
                  >
                    <BookOpen size={12} className="inline mr-1.5" />
                    <span>Biblia Completa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPassageMode('direct')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                      passageMode === 'direct'
                        ? 'sn-pill-active'
                        : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
                    }`}
                  >
                    <Edit3 size={12} className="inline mr-1.5" />
                    <span>Cita Directa</span>
                  </button>
                </div>
              </div>

              {/* OPCIÓN 1: EXPLORADOR DE LA BIBLIA COMPLETA */}
              {passageMode === 'explorer' && (
                <div className="space-y-4 pt-1 animate-fadeIn">
                  
                  {/* Filtro de Testamento y Búsqueda de Libros */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--sn-surface-2)] border border-[var(--sn-border)]">
                      {([
                        { k: 'ALL', l: 'Todos (66)' },
                        { k: 'AT', l: 'Antiguo (39)' },
                        { k: 'NT', l: 'Nuevo (27)' },
                      ] as const).map(t => (
                        <button
                          key={t.k}
                          type="button"
                          onClick={() => setTestamentFilter(t.k)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                            testamentFilter === t.k
                              ? 'sn-pill-active'
                              : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
                          }`}
                        >
                          {t.l}
                        </button>
                      ))}
                    </div>

                    <div className="relative flex-1 max-w-xs">
                      <Search size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sn-dim)]" />
                      <input
                        type="text"
                        value={bookSearchQuery}
                        onChange={(e) => setBookSearchQuery(e.target.value)}
                        placeholder="Buscar libro (ej. Juan, Romanos)..."
                        className="w-full rounded-full pl-8 pr-3 py-1.5 text-xs bg-[var(--sn-surface-2)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] text-[var(--sn-text-strong)] placeholder:text-[var(--sn-dim)] outline-none transition-colors"
                      />
                    </div>
                  </div>

                  {/* Rejilla de Libros */}
                  <div className="space-y-1.5">
                    <span className="sn-eyebrow block">
                      1. Selecciona el Libro:
                    </span>
                    <div className="sn-tile flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 scrollbar-thin">
                      {filteredBooks.map((b) => {
                        const isBookActive = selectedBook.name === b.name;
                        return (
                          <button
                            key={b.name}
                            type="button"
                            onClick={() => {
                              setSelectedBook(b);
                              setSelectedChapter(1);
                              setSelectedVerseStart(1);
                              setSelectedVerseEnd(1);
                              handleSelectExplorerVerse(1);
                            }}
                            className={`px-3 py-1.5 rounded-[10px] text-xs font-medium whitespace-nowrap transition-all active:scale-95 border ${
                              isBookActive
                                ? 'bg-[var(--sn-forest)] text-[var(--sn-forest-ink)] border-transparent font-bold'
                                : 'bg-[var(--sn-surface)] border-[var(--sn-border)] text-[var(--sn-text)] hover:border-[var(--sn-forest)]'
                            }`}
                          >
                            <span>{b.name}</span>
                            <span className="text-[10px] opacity-65 ml-1 tabular-nums">({b.chaptersCount})</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Selector de Capítulos */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="sn-eyebrow">
                        2. Capítulos de {selectedBook.name} ({selectedBook.chaptersCount} en total):
                      </span>
                      <span className="text-xs font-bold text-[var(--sn-text-strong)] tabular-nums">
                        Capítulo {selectedChapter}
                      </span>
                    </div>

                    <div className="sn-tile flex flex-wrap gap-1 max-h-24 overflow-y-auto p-2 scrollbar-thin">
                      {Array.from({ length: selectedBook.chaptersCount }, (_, i) => i + 1).map((ch) => {
                        const isChActive = selectedChapter === ch;
                        return (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => {
                              setSelectedChapter(ch);
                              setSelectedVerseStart(1);
                              setSelectedVerseEnd(1);
                              handleSelectExplorerVerse(1);
                            }}
                            className={`w-9 h-8 rounded-[9px] text-xs font-bold transition-all active:scale-95 flex items-center justify-center tabular-nums border ${
                              isChActive
                                ? 'bg-[var(--sn-forest)] text-[var(--sn-forest-ink)] border-transparent'
                                : 'bg-[var(--sn-surface)] border-[var(--sn-border)] text-[var(--sn-text)] hover:border-[var(--sn-forest)]'
                            }`}
                          >
                            {ch}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Selector de Versículos */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="sn-eyebrow">
                        3. Versículos de {selectedBook.name} {selectedChapter}:
                      </span>
                      <span className="text-xs font-bold text-[var(--sn-text-strong)]">
                        {verseRef}
                      </span>
                    </div>

                    {isLoadingVerses ? (
                      <div className="p-3 text-center text-xs text-[var(--sn-muted)]">
                        Cargando versículos de {selectedBook.name} {selectedChapter}...
                      </div>
                    ) : (
                      <div className="sn-tile flex flex-wrap gap-1 max-h-28 overflow-y-auto p-2 scrollbar-thin">
                        {chapterVerses.map((item) => {
                          const isStart = item.verse === selectedVerseStart;
                          const inRange = item.verse >= Math.min(selectedVerseStart, selectedVerseEnd) && 
                                          item.verse <= Math.max(selectedVerseStart, selectedVerseEnd);
                          return (
                            <button
                              key={item.verse}
                              type="button"
                              onClick={() => handleSelectExplorerVerse(item.verse)}
                              onDoubleClick={() => handleSelectExplorerRange(selectedVerseStart, item.verse)}
                              className={`w-9 h-8 rounded-[9px] text-xs font-bold transition-all active:scale-95 flex items-center justify-center tabular-nums border ${
                                isStart
                                  ? 'bg-[var(--sn-forest)] text-[var(--sn-forest-ink)] border-transparent'
                                  : inRange
                                  ? 'bg-[var(--sn-lime)]/40 text-[var(--sn-text-strong)] border-transparent font-extrabold'
                                  : 'bg-[var(--sn-surface)] border-[var(--sn-border)] text-[var(--sn-text)] hover:border-[var(--sn-forest)]'
                              }`}
                              title={`Versículo ${item.verse}: ${item.text.substring(0, 60)}...`}
                            >
                              {item.verse}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Texto del Pasaje Seleccionado en RVR1960 */}
                  <div className="sn-tile p-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[var(--sn-text-strong)]">
                        {verseRef || 'Pasaje seleccionado'}
                      </span>
                      <span className="sn-live-chip text-[10px] px-2.5 py-0.5 font-bold">
                        RVR1960
                      </span>
                    </div>
                    <p className="text-xs italic leading-relaxed text-[var(--sn-muted)]">
                      "{verseText || 'Selecciona un versículo arriba para ver su contenido...'}"
                    </p>
                  </div>

                </div>
              )}

              {/* OPCIÓN 2: ENTRADA RÁPIDA DE CITA BÍBLICA */}
              {passageMode === 'direct' && (
                <div className="space-y-4 pt-1 animate-fadeIn">
                  
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="sn-eyebrow">
                        Cita Bíblica Directa
                      </label>
                      <div className="flex items-center gap-2">
                        {verseRef.trim() && (
                          <button
                            type="button"
                            onClick={handleAutoLookupRVR1960}
                            disabled={isLookingUp}
                            className="text-xs flex items-center gap-1 font-semibold underline text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]"
                          >
                            <Search size={11} />
                            <span>{isLookingUp ? 'Buscando...' : 'Buscar en RVR1960'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowSuggestions(!showSuggestions)}
                          className="sn-btn-soft text-xs px-3 py-1 rounded-full flex items-center gap-1"
                        >
                          <Sparkles size={11} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
                          <span>Sugerencias</span>
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={verseRef}
                      onChange={(e) => setVerseRef(e.target.value)}
                      onBlur={handleAutoLookupRVR1960}
                      placeholder="Ej. Efesios 2:8-9, Romanos 8:28, Juan 3:16..."
                      className="sn-input w-full px-4 py-2.5 text-xs font-semibold"
                    />
                  </div>

                  {showSuggestions && (
                    <div className="sn-tile p-3 space-y-2 animate-fadeIn">
                      <div className="flex items-center justify-between sn-eyebrow">
                        <span>Pasajes clave para prédica:</span>
                        <button
                          type="button"
                          onClick={() => setShowSuggestions(false)}
                          className="text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto scrollbar-none">
                        {COMMON_BIBLE_VERSES.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => handleSelectSuggestedVerse(v.reference, v.text, v.version)}
                            className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-[var(--sn-surface)] border border-[var(--sn-border)] text-[var(--sn-text-strong)] hover:bg-[var(--sn-forest)] hover:text-[var(--sn-forest-ink)] hover:border-transparent transition-colors"
                          >
                            {v.reference}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="sn-eyebrow block">
                      Versión de la Traducción
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      {availableVersions.map((ver) => {
                        const isVerActive = verseVersion === ver;
                        return (
                          <button
                            key={ver}
                            type="button"
                            onClick={() => setVerseVersion(ver)}
                            className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border ${
                              isVerActive
                                ? 'sn-pill-active border-transparent'
                                : 'bg-[var(--sn-surface-2)] border-[var(--sn-border)] text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
                            }`}
                          >
                            {ver}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="sn-eyebrow block">
                      Texto del Versículo
                    </label>
                    <textarea
                      value={verseText}
                      onChange={(e) => setVerseText(e.target.value)}
                      placeholder="Escribe o pega el texto bíblico que se leerá en el púlpito..."
                      rows={3}
                      className="sn-input w-full p-3 text-xs leading-relaxed resize-none"
                    />
                  </div>

                </div>
              )}

            </div>

            {/* 5. PLANTILLA INICIAL DEL BOSQUEJO */}
            <div className="space-y-2.5">
              <label className="sn-eyebrow flex items-center gap-1.5">
                <ListOrdered size={12} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
                <span>Plantilla Inicial del Bosquejo:</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {([
                  { key: 'clasico', title: 'Clásico Expositivo', desc: '4 puntos: Intro, Doctrina, Práctica, Llamado' },
                  { key: 'tematico', title: 'Temático Dinámico', desc: '3 puntos: Necesidad, Solución en Dios, Pasos' },
                  { key: 'blanco', title: 'Lienzo en Blanco', desc: 'Empieza desde cero con tus propios puntos' },
                ] as const).map(opt => {
                  const active = template === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setTemplate(opt.key)}
                      className={`p-4 rounded-[18px] text-left transition-all active:scale-[0.98] flex flex-col justify-between border ${
                        active
                          ? 'bg-[var(--sn-hero-bg)] border-[var(--sn-hero-border)] text-[var(--sn-hero-ink)]'
                          : 'bg-[var(--sn-surface)] border-[var(--sn-border)] hover:border-[var(--sn-border-strong)] text-[var(--sn-text-strong)]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold whitespace-nowrap">
                            {opt.title}
                          </h4>
                          {active && <Check size={14} />}
                        </div>
                        <p className={`text-[11px] mt-1.5 leading-snug ${
                          active ? 'opacity-80 font-medium' : 'text-[var(--sn-muted)]'
                        }`}>
                          {opt.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

          </form>

          {/* COLUMNA DERECHA: Previsualización en Vivo */}
          {showLivePreview && (
            <div className="lg:col-span-5 flex flex-col min-h-0 overflow-y-auto px-6 sm:px-8 py-6 space-y-4 scrollbar-thin transition-colors border-l border-[var(--sn-border)] bg-[var(--sn-surface-2)]">
            
            <div className="flex items-center justify-between pb-1">
              <div className="flex items-center gap-2">
                <Eye size={14} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
                <span className="sn-eyebrow text-[var(--sn-text-strong)]">
                  Vista Previa en Vivo
                </span>
              </div>
              <div className="sn-live-chip flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sn-emerald)] dark:bg-[var(--sn-lime)] animate-pulse" />
                <span>Tiempo Real</span>
              </div>
            </div>

            {/* Tarjeta de Vista Previa */}
            <div className="sn-card p-5 sm:p-6 space-y-4 flex-1">
              
              <div className="flex items-center justify-between gap-2 pb-1">
                <span className="sn-live-chip px-3 py-1 text-[10px] font-bold tracking-wide uppercase">
                  {currentTopic?.name || 'Tema Bíblico'}
                </span>
              </div>

              <div className="sn-tile p-3.5 flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-[12px] bg-[var(--sn-forest)] text-[var(--sn-forest-ink)] flex items-center justify-center flex-shrink-0">
                  <Calendar size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-tight text-[var(--sn-text-strong)]">
                    {dateInfo.weekday ? `${dateInfo.weekday}, ${dateInfo.long}` : dateInfo.long}
                  </p>
                  <p className="text-xs text-[var(--sn-muted)] mt-0.5">{dateInfo.message}</p>
                </div>
              </div>

              <div className="space-y-1">
                {title.trim() ? (
                  <h3 className="text-base sm:text-lg font-bold leading-snug tracking-[-0.02em] text-[var(--sn-text-strong)]">
                    {title}
                  </h3>
                ) : (
                  <h3 className="text-sm sm:text-base font-semibold text-[var(--sn-dim)] italic">
                    Título de la prédica aparecerá aquí...
                  </h3>
                )}

                <p className="text-xs text-[var(--sn-muted)] font-normal leading-relaxed">
                  {subtitle.trim() || 'Subtítulo o propósito del mensaje'}
                </p>
              </div>

              {verseRef.trim() ? (
                <div className="sn-hero-card p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1.5">
                      <Quote size={13} className="opacity-70" />
                      <span>{verseRef}</span>
                    </span>
                    <span className="sn-hero-sub text-[10px] px-2 py-0.5 rounded-full font-mono">
                      {verseVersion}
                    </span>
                  </div>
                  {verseText.trim() ? (
                    <p className="text-xs font-serif italic leading-relaxed line-clamp-4 opacity-90">
                      "{verseText}"
                    </p>
                  ) : (
                    <p className="text-[11px] opacity-70 italic">
                      Texto bíblico listo para ser leído en el púlpito...
                    </p>
                  )}
                </div>
              ) : (
                <div className="sn-tile p-3 text-center">
                  <p className="text-[11px] text-[var(--sn-muted)] flex items-center justify-center gap-1.5">
                    <Quote size={12} />
                    <span>Pasaje central pendiente (podrás asignarlo después)</span>
                  </p>
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between sn-eyebrow">
                  <span className="flex items-center gap-1.5">
                    <Layers size={12} />
                    <span>Estructura del Bosquejo ({previewPoints.length} Puntos)</span>
                  </span>
                  <span className="font-semibold capitalize text-[var(--sn-text-strong)]">
                    {template}
                  </span>
                </div>

                <div className="space-y-2">
                  {previewPoints.map((pt, idx) => (
                    <div 
                      key={pt.id || idx}
                      className="sn-tile p-3 space-y-1"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0 bg-[var(--sn-forest)] text-[var(--sn-forest-ink)] tabular-nums">
                          {idx + 1}
                        </span>
                        <h5 className="text-xs font-bold truncate text-[var(--sn-text-strong)]">
                          {pt.title.replace(/^\d+\.\s*/, '')}
                        </h5>
                      </div>
                      <p className="text-[11px] text-[var(--sn-muted)] pl-7 line-clamp-1 leading-snug">
                        {pt.content}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2 text-[11px] text-[var(--sn-muted)]">
                <BookmarkCheck size={13} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)] flex-shrink-0" />
                <span className="truncate">
                  Nota inicial: <span className="text-[var(--sn-text-strong)] font-medium">Pausa de silencio antes de predicar</span>
                </span>
              </div>

            </div>

            <div className="sn-card p-4 text-[11px] space-y-1">
              <span className="font-bold block text-[var(--sn-text-strong)]">
                Suite de Predicación Lista
              </span>
              <p className="text-[10px] leading-relaxed text-[var(--sn-muted)]">
                Al crear el estudio tendrás acceso al bosquejo interactivo, exégesis en Griego y Hebreo, citas cruzadas y modo presentación.
              </p>
            </div>

          </div>
          )}

        </div>

        {/* Footer Global de Acciones */}
        <div className="px-6 sm:px-8 py-4 flex items-center justify-between flex-shrink-0 bg-[var(--sn-surface)] border-t border-[var(--sn-border)]">
          <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--sn-muted)]">
            <span>Tema:</span>
            <span className="font-semibold text-[var(--sn-text-strong)]">
              {currentTopic?.name || 'Por defecto'}
            </span>
            <span>·</span>
            <span>Plantilla:</span>
            <span className="font-semibold capitalize text-[var(--sn-text-strong)]">
              {template}
            </span>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="sn-btn-sec px-5 py-2.5 text-xs"
            >
              Cancelar
            </button>
            
            <button
              form={`form-${inputId}`}
              type="submit"
              disabled={!title.trim()}
              className="sn-btn-primary px-6 py-2.5 text-xs flex items-center gap-2 disabled:opacity-40"
            >
              <FileText size={14} />
              <span>Crear Prédica</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default CreateStudyModal;

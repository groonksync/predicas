import React, { useState, useEffect } from 'react';
import { 
  Trash2, 
  Copy, 
  Check, 
  FileText, 
  Edit2, 
  ZoomIn, 
  ZoomOut, 
  ArrowLeft, 
  Maximize2, 
  Archive, 
  ArchiveRestore,
  BookOpen,
  Bookmark,
  ListOrdered,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  BookA,
  Edit3,
  Plus,
  Clock,
  Layers,
  Quote,
  Lightbulb,
  Target,
  PanelRight,
  Search,
  X,
  Calendar
} from 'lucide-react';
import { Study, BibleVerse, OutlinePoint, OutlinePointVerse } from '../types';
import { MultiNotesCard } from './MultiNotesCard';
import { BigPreview, PreviewItem } from './QuickAccess';
import { MarkdownRenderer } from './MarkdownRenderer';
import { MediaGallery } from './MediaGallery';
import { SmartNotesEditor } from './SmartNotesEditor';
import { getChapterVerses, findBook } from '../services/bibleService';
import { getDateInfo } from '../utils/dateInfo';

interface StudyCanvasProps {
  study: Study;
  onUpdateStudy: (updated: Study) => void;
  onOpenVerseModal: () => void;
  onOpenApplyMainVerse?: () => void;
  onOpenImagePreview: (imageUrl: string, title: string) => void;
  onToggleOutline?: () => void;
  isOutlineOpen?: boolean;
  onToggleArchiveStudy?: (studyId: string) => void;
  onDeleteStudy?: (studyId: string) => void;
}

// Diccionario de Léxico Bíblico Clave listo para insertar en 1 clic
const LEXICON_TERMS = [
  {
    lang: 'Griego',
    word: 'Cháris (χάρις)',
    strong: 'G5485',
    meaning: 'Favor inmerecido, don gratuito y poder capacitador de Dios.',
    usage: 'Transforma al creyente no solo perdonando, sino habilitando para una nueva vida.'
  },
  {
    lang: 'Griego',
    word: 'Pístis (πίστις)',
    strong: 'G4102',
    meaning: 'Convicción firme, confianza plena y fidelidad activa hacia Dios.',
    usage: 'No es mero asentimiento intelectual, sino entrega confiada a Su promesa.'
  },
  {
    lang: 'Griego',
    word: 'Agápe (ἀγάπη)',
    strong: 'G26',
    meaning: 'Amor sacrificial, incondicional y deliberado que busca el bien supremo del otro.',
    usage: 'La naturaleza misma de Dios manifestada en la cruz.'
  },
  {
    lang: 'Hebreo',
    word: 'Shalóm (שָׁלוֹם)',
    strong: 'H7965',
    meaning: 'Paz integral, plenitud, bienestar completo, armonía y restauración.',
    usage: 'Más que ausencia de conflicto; es la presencia del orden de Dios en el alma.'
  },
  {
    lang: 'Hebreo',
    word: 'Jésed (חֶסֶד)',
    strong: 'H2617',
    meaning: 'Amor leal, misericordia pactal y bondad inquebrantable de Dios.',
    usage: 'Fidelidad divina que permanece firme aun cuando el ser humano falla.'
  },
  {
    lang: 'Griego',
    word: 'Dúnamis (δύναμις)',
    strong: 'G1411',
    meaning: 'Poder inherente, fuerza milagrosa y capacidad sobrenatural en acción.',
    usage: 'El poder del Espíritu Santo obrando eficazmente en la iglesia.'
  },
  {
    lang: 'Griego',
    word: 'Metánoia (μετάνοια)',
    strong: 'G3341',
    meaning: 'Cambio profundo de mente, dirección y propósito de vida.',
    usage: 'Volverse de todo corazón hacia Dios con una mente renovada.'
  },
  {
    lang: 'Griego',
    word: 'Koinonía (κοινωνία)',
    strong: 'G2842',
    meaning: 'Comunión íntima, participación mutua y compañerismo espiritual.',
    usage: 'La unidad viva del Cuerpo de Cristo.'
  }
];

export const StudyCanvas: React.FC<StudyCanvasProps> = ({
  study,
  onUpdateStudy,
  onOpenVerseModal,
  onOpenApplyMainVerse,
  onToggleOutline,
  isOutlineOpen,
  onToggleArchiveStudy,
  onDeleteStudy,
}) => {
  const [copiedVerseId, setCopiedVerseId] = useState<string | null>(null);
  const [isEditingHeader, setIsEditingHeader] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
  // Escala de lectura
  const [fontScale, setFontScale] = useState<number>(115);

  // Versículo activo en el lienzo: 'main' o verse.id
  const [activeVerseId, setActiveVerseId] = useState<string>('main');

  // Contexto bíblico expandido del capítulo actual
  const [showChapterContext, setShowChapterContext] = useState(false);
  const [contextVerses, setContextVerses] = useState<{ verse: number; text: string }[]>([]);
  const [contextTitle, setContextTitle] = useState('');
  const [loadingContext, setLoadingContext] = useState(false);

  // Selector de léxico rápido
  const [showLexiconDrawer, setShowLexiconDrawer] = useState(false);

  // MÓDULOS ACTIVOS EN EL LIENZO
  const [modules, setModules] = useState({
    pasaje: true,
    notas: true,
    citas: true,
    bosquejo: true,
  });

  const [activePreset, setActivePreset] = useState<'todo' | 'pasaje-notas' | 'pasaje-bosquejo' | 'solo-citas'>('todo');

  // Modo edición de notas exegéticas dentro del lienzo
  const [isEditingCanvasNotes, setIsEditingCanvasNotes] = useState(false);

  // Punto del bosquejo en edición rápida
  const [editingPointId, setEditingPointId] = useState<string | null>(null);
  const [pointVersePickerId, setPointVersePickerId] = useState<string | null>(null);
  const [collapsedVersesPoints, setCollapsedVersesPoints] = useState<Record<string, boolean>>({});
  const [newPvRef, setNewPvRef] = useState('');
  const [newPvText, setNewPvText] = useState('');

  const handleAddVerseToPoint = (pointId: string, verse: BibleVerse) => {
    const newEntry: OutlinePointVerse = {
      ...verse,
      id: `pv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      used: false,
    };
    const nextPoints = study.outlinePoints.map(p =>
      p.id === pointId ? { ...p, verses: [...(p.verses || []), newEntry] } : p
    );
    onUpdateStudy({ ...study, outlinePoints: nextPoints });
  };

  // Marca un versículo como leído/tachado y reordena: pendientes arriba, tachados abajo
  const handleTogglePointVerseUsed = (pointId: string, verseId: string) => {
    const nextPoints = study.outlinePoints.map(p => {
      if (p.id !== pointId) return p;
      const updated = (p.verses || []).map(v =>
        v.id === verseId ? { ...v, used: !v.used } : v
      );
      const pending = updated.filter(v => !v.used);
      const done = updated.filter(v => v.used);
      return { ...p, verses: [...pending, ...done] };
    });
    onUpdateStudy({ ...study, outlinePoints: nextPoints });
  };

  const handleRemoveVerseFromPoint = (pointId: string, verseId: string) => {
    const nextPoints = study.outlinePoints.map(p =>
      p.id === pointId
        ? { ...p, verses: (p.verses || []).filter(v => v.id !== verseId) }
        : p
    );
    onUpdateStudy({ ...study, outlinePoints: nextPoints });
  };

  // Marca un punto completo del bosquejo como tachado y lo mueve al final en orden
  const handleTogglePointUsed = (pointId: string) => {
    const updated = study.outlinePoints.map(p =>
      p.id === pointId ? { ...p, used: !p.used } : p
    );
    const pending = updated.filter(p => !p.used);
    const done = updated.filter(p => p.used);
    onUpdateStudy({ ...study, outlinePoints: [...pending, ...done] });
  };

  // Item proyectado a pantalla completa gigante
  const [projectedItem, setProjectedItem] = useState<PreviewItem | null>(null);

  // Filtro instantáneo dentro de la prédica actual
  const [canvasQuery, setCanvasQuery] = useState('');

  // Reiniciar estados transitorios al cambiar de prédica
  useEffect(() => {
    setActiveVerseId('main');
    setEditingPointId(null);
    setIsEditingHeader(false);
    setIsEditingCanvasNotes(false);
    setShowChapterContext(false);
    setCanvasQuery('');
  }, [study.id]);

  // Versículo actualmente seleccionado
  const isMainActive = activeVerseId === 'main';
  const currentActiveVerse: BibleVerse = isMainActive
    ? study.mainVerse
    : study.relatedVerses.find(v => v.id === activeVerseId) || study.mainVerse;

  // Cargar contexto del capítulo cuando el usuario lo solicita
  useEffect(() => {
    let mounted = true;
    async function loadChapterContext() {
      if (!showChapterContext || !currentActiveVerse?.reference) return;
      const match = currentActiveVerse.reference.trim().match(/^(.+?)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/);
      if (!match) return;
      const bookInfo = findBook(match[1]);
      const chapterNum = parseInt(match[2], 10);
      if (!bookInfo || isNaN(chapterNum)) return;

      setLoadingContext(true);
      setContextTitle(`${bookInfo.name} ${chapterNum}`);
      const verses = await getChapterVerses(bookInfo.name, chapterNum);
      if (mounted) {
        setContextVerses(verses);
        setLoadingContext(false);
      }
    }
    loadChapterContext();
    return () => { mounted = false; };
  }, [showChapterContext, currentActiveVerse?.reference]);

  // En el espacio de trabajo el pasaje principal permanece fijo
  useEffect(() => {
    if (modules.pasaje && modules.citas && modules.notas && activeVerseId !== 'main') {
      setActiveVerseId('main');
    }
  }, [modules.pasaje, modules.citas, modules.notas, activeVerseId]);

  // Calcular tiempo estimado de predicación
  const estimatedMinutes = Math.max(
    15,
    study.outlinePoints.length * 7 +
      Math.round((study.detailedNotes?.split(/\s+/).filter(Boolean).length || 0) / 90) +
      study.relatedVerses.length * 2
  );

  // Copiar al portapapeles
  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedVerseId(id);
    setTimeout(() => setCopiedVerseId(null), 2000);
  };

  // Lista ordenada de todos los versículos (Base + Referencias)
  const getAllVerses = () => {
    const list: BibleVerse[] = [];
    if (study.mainVerse?.reference) list.push({ ...study.mainVerse, id: 'main' });
    list.push(...study.relatedVerses);
    return list;
  };

  const getCurrentVerseIndex = () => {
    const all = getAllVerses();
    const idx = all.findIndex(v => v.id === activeVerseId);
    return idx >= 0 ? idx + 1 : 1;
  };

  const handleStepVerse = (dir: 'prev' | 'next') => {
    const all = getAllVerses();
    if (all.length === 0) return;
    const currentIndex = all.findIndex(v => v.id === activeVerseId);
    let nextIndex = 0;
    if (dir === 'next') {
      nextIndex = currentIndex < all.length - 1 ? currentIndex + 1 : 0;
    } else {
      nextIndex = currentIndex > 0 ? currentIndex - 1 : all.length - 1;
    }
    setActiveVerseId(all[nextIndex].id);
  };

  // Alternar módulos individuales
  const toggleModule = (mod: keyof typeof modules) => {
    setModules(prev => ({ ...prev, [mod]: !prev[mod] }));
  };

  // Presets de visualización rápida
  const applyPreset = (presetKey: 'todo' | 'pasaje-notas' | 'pasaje-bosquejo' | 'solo-citas') => {
    setActivePreset(presetKey);
    if (presetKey === 'pasaje-notas') {
      setModules({ pasaje: true, notas: true, citas: false, bosquejo: false });
    } else if (presetKey === 'pasaje-bosquejo') {
      setModules({ pasaje: true, notas: false, citas: true, bosquejo: true });
    } else if (presetKey === 'solo-citas') {
      setModules({ pasaje: false, notas: false, citas: true, bosquejo: false });
    } else {
      setModules({ pasaje: true, notas: true, citas: true, bosquejo: true });
    }
  };

  // Eliminar cita complementaria
  const handleDeleteRelatedVerse = (verseId: string) => {
    if (activeVerseId === verseId) {
      setActiveVerseId('main');
    }
    onUpdateStudy({
      ...study,
      relatedVerses: study.relatedVerses.filter(v => v.id !== verseId)
    });
  };

  // Añadir versículo desde el lector de contexto del capítulo
  const handleAddContextVerse = (vNum: number, vText: string) => {
    if (!contextTitle) return;
    const ref = `${contextTitle}:${vNum}`;
    const exists = study.relatedVerses.some(v => v.reference === ref) || study.mainVerse?.reference === ref;
    if (exists) return;
    const newVerse: BibleVerse = {
      id: `v-${Date.now()}-${vNum}`,
      reference: ref,
      version: 'RVR1960',
      text: vText
    };
    onUpdateStudy({
      ...study,
      relatedVerses: [...study.relatedVerses, newVerse]
    });
  };

  // Inserción de plantilla de Griego / Hebreo o bloque homilético
  const handleInsertLexicon = (lang: 'Griego' | 'Hebreo') => {
    const template = `\n\n**${lang} — [Término/Palabra]:** *transliteración*\n- **Significado literal:** \n- **Aplicación teológica:** \n`;
    onUpdateStudy({
      ...study,
      detailedNotes: (study.detailedNotes || '') + template
    });
    setIsEditingCanvasNotes(true);
  };

  const handleInsertPrebuiltLexicon = (term: typeof LEXICON_TERMS[0]) => {
    const entry = `\n\n**${term.lang} — ${term.word} (${term.strong}):**\n- **Significado:** ${term.meaning}\n- **Aplicación:** ${term.usage}\n`;
    onUpdateStudy({
      ...study,
      detailedNotes: (study.detailedNotes || '') + entry
    });
    setShowLexiconDrawer(false);
  };

  const handleInsertHomileticBlock = (type: 'ilustracion' | 'aplicacion' | 'frase') => {
    const templates = {
      ilustracion: `\n\n### Ilustración / Ejemplo Práctico\n> Describe aquí una historia o analogía cotidiana que conecte este principio con la congregación...\n`,
      aplicacion: `\n\n### Aplicación a la Vida Diaria\n- **En la familia:** \n- **En la vida espiritual:** \n- **Acción concreta:** \n`,
      frase: `\n\n> **Frase Clave de Púlpito:** “Escribe aquí una declaración memorable para enfatizar en el mensaje.”\n`
    };
    onUpdateStudy({
      ...study,
      detailedNotes: (study.detailedNotes || '') + templates[type]
    });
    setIsEditingCanvasNotes(true);
  };

  // Gestión del Bosquejo directamente desde el lienzo
  const handleAddPoint = () => {
    const nextNum = study.outlinePoints.length + 1;
    const newPt: OutlinePoint = {
      id: `pt-${Date.now()}`,
      number: nextNum,
      title: `${nextNum}. Nuevo Punto del Mensaje`,
      scriptureRef: '',
      content: 'Desarrolla aquí la enseñanza principal y su aplicación...'
    };
    onUpdateStudy({
      ...study,
      outlinePoints: [...study.outlinePoints, newPt]
    });
    setEditingPointId(newPt.id);
  };

  const handleUpdatePoint = (id: string, updates: Partial<OutlinePoint>) => {
    onUpdateStudy({
      ...study,
      outlinePoints: study.outlinePoints.map(p => (p.id === id ? { ...p, ...updates } : p))
    });
  };

  const handleMovePoint = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= study.outlinePoints.length) return;
    const copy = [...study.outlinePoints];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    const renumbered = copy.map((p, idx) => ({ ...p, number: idx + 1 }));
    onUpdateStudy({ ...study, outlinePoints: renumbered });
  };

  const handleDeletePoint = (id: string) => {
    const filtered = study.outlinePoints
      .filter(p => p.id !== id)
      .map((p, idx) => ({ ...p, number: idx + 1 }));
    onUpdateStudy({ ...study, outlinePoints: filtered });
  };

  // ¿Solo están activos Pasaje y Notas?
  const isDuoPasajeNotas = modules.pasaje && modules.notas && !modules.citas && !modules.bosquejo;

  // Hero del pasaje principal: tarjeta destacada estilo Finanzas (lima en claro, carbón-bosque con borde lima en oscuro)
  const renderMainHero = () => {
    const v = study.mainVerse;
    return (
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#0f514b] via-[#162d36] to-[#6a3418] border border-white/10 text-white p-4 sm:p-6 shadow-lg">
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#fb923c]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#5eead4]/22 blur-3xl" />

        <div className="relative space-y-5">
          {/* Cabecera: etiqueta, referencia y acciones */}
          <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.12em] bg-[#fed7aa] text-[#431407] shadow-xs">
                  <BookOpen size={11} />
                  Pasaje principal
                </span>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#99f6e4]/18 text-[#99f6e4] border border-[#99f6e4]/25">
                  {v.version}
                </span>
              </div>
              <h2 className="mt-2 sm:mt-2.5 text-[22px] sm:text-3xl font-extrabold tracking-[-0.03em] leading-tight">
                {v.reference || 'Sin pasaje asignado'}
              </h2>
            </div>

            <div className="flex items-center gap-0.5 flex-shrink-0 p-1 rounded-full bg-black/35 border border-white/15 text-white">
              <button
                type="button"
                onClick={() => setShowChapterContext(!showChapterContext)}
                className={`size-8 rounded-full inline-flex items-center justify-center transition-opacity duration-100 active:opacity-65 ${
                  showChapterContext
                    ? 'bg-[#99f6e4] text-[#042f2e]'
                    : 'text-white/90 hover:bg-white/10'
                }`}
                title="Leer el capítulo completo"
                aria-label="Leer el capítulo completo"
              >
                <BookOpen size={15} />
              </button>
              <button
                type="button"
                onClick={() => handleCopyText(v.text, 'main')}
                className="size-8 rounded-full inline-flex items-center justify-center text-white/90 hover:bg-white/10 transition-opacity duration-100 active:opacity-65"
                title="Copiar texto"
                aria-label="Copiar texto"
              >
                {copiedVerseId === 'main' ? <Check size={15} className="text-[#99f6e4]" /> : <Copy size={15} />}
              </button>
              {v.text && (
                <button
                  type="button"
                  onClick={() => setProjectedItem({
                    id: 'main',
                    kind: 'verse',
                    label: `Pasaje Central · ${v.version}`,
                    title: v.reference,
                    body: v.text
                  })}
                  className="size-8 rounded-full inline-flex items-center justify-center text-white/90 hover:bg-white/10 transition-opacity duration-100 active:opacity-65"
                  title="Proyectar a pantalla completa"
                  aria-label="Proyectar a pantalla completa"
                >
                  <Maximize2 size={15} />
                </button>
              )}
              {onOpenApplyMainVerse && (
                <button
                  type="button"
                  onClick={onOpenApplyMainVerse}
                  className="size-8 rounded-full inline-flex items-center justify-center text-white/90 hover:bg-white/10 transition-opacity duration-100 active:opacity-65"
                  title="Cambiar pasaje central"
                  aria-label="Cambiar pasaje central"
                >
                  <Edit2 size={15} />
                </button>
              )}
            </div>
          </div>

          {/* Texto bíblico escalable */}
          <div className="flex gap-4">
            <span className="w-1 rounded-full bg-[#fed7aa] flex-shrink-0" />
            <p
              className="font-serif leading-[1.6] select-text"
              style={{ fontSize: `calc(1.3rem * ${fontScale / 100})` }}
            >
              {v.text || 'Selecciona o añade un pasaje bíblico central para comenzar el estudio.'}
            </p>
          </div>

          {v.notes && (
            <p className="text-xs opacity-80 leading-relaxed">
              <span className="font-bold">Nota exegética:</span> {v.notes}
            </p>
          )}

          {/* Contexto del capítulo */}
          {showChapterContext && (
            <div className="rounded-2xl bg-black/35 border border-white/12 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <BookOpen size={13} className="text-[#99f6e4] flex-shrink-0" />
                  <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.1em] text-white truncate">
                    {contextTitle} · RVR1960
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="hidden sm:inline text-[10px] text-white/60">Toca + para añadir</span>
                  <button
                    type="button"
                    onClick={() => setShowChapterContext(false)}
                    className="size-6 rounded-full bg-white/10 hover:bg-white/20 text-white/80 flex items-center justify-center transition-opacity active:opacity-60"
                    title="Ocultar capítulo"
                    aria-label="Ocultar capítulo"
                  >
                    <X size={12} />
                  </button>
                </div>
              </div>
              {loadingContext ? (
                <div className="py-5 text-center text-xs opacity-70">Cargando capítulo completo...</div>
              ) : (
                <div className="max-h-56 overflow-y-auto space-y-1 pr-1 scrollbar-thin">
                  {contextVerses.map(cv => {
                    const refString = `${contextTitle}:${cv.verse}`;
                    const added = study.relatedVerses.some(rv => rv.reference === refString);
                    return (
                      <div key={cv.verse} className="group flex items-start justify-between gap-3 p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/[0.06] transition-colors">
                        <p className="text-xs sm:text-sm leading-relaxed select-text">
                          <span className="font-bold opacity-55 mr-2 font-mono tabular-nums">{cv.verse}</span>
                          {cv.text}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleAddContextVerse(cv.verse, cv.text)}
                          disabled={added}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex-shrink-0 transition-all ${
                            added
                              ? 'bg-black/10 dark:bg-white/10 opacity-60'
                              : 'opacity-0 group-hover:opacity-100 bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e]'
                          }`}
                        >
                          {added ? 'En citas' : '+ Cita'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    );
  };

  // 2. Render Citas Bíblicas de Referencia (Estilo Finanzas)
  const renderCitasBiblicasSection = () => (
    <section className="sn-card-lg p-6 space-y-4 transition-all duration-200">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="sn-icon-tile w-9 h-9">
            <Bookmark size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[var(--sn-text-strong)] tracking-[-0.01em]">
              Citas Bíblicas de Referencia
            </h3>
            <span className="text-[11px] text-[var(--sn-muted)] tabular-nums">
              {study.relatedVerses.length + (study.mainVerse?.reference ? 1 : 0)} pasajes vinculados al sermón
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Stepper de navegación < y > */}
          <div className="flex items-center bg-[var(--sn-surface-2)] border border-[var(--sn-border)] p-1 rounded-full text-xs">
            <button
              type="button"
              onClick={() => handleStepVerse('prev')}
              className="px-2.5 py-1 text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] rounded-full transition-colors flex items-center gap-1 font-semibold text-[11px] active:scale-95"
              title="Cita anterior"
            >
              <ChevronLeft size={13} />
              <span className="hidden sm:inline">Anterior</span>
            </button>
            <span className="px-2 text-[11px] font-bold text-[var(--sn-text-strong)] font-mono tabular-nums">
              {getCurrentVerseIndex()} / {study.relatedVerses.length + (study.mainVerse?.reference ? 1 : 0)}
            </span>
            <button
              type="button"
              onClick={() => handleStepVerse('next')}
              className="px-2.5 py-1 text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] rounded-full transition-colors flex items-center gap-1 font-semibold text-[11px] active:scale-95"
              title="Cita siguiente"
            >
              <span className="hidden sm:inline">Siguiente</span>
              <ChevronRight size={13} />
            </button>
          </div>

          <button
            onClick={onOpenVerseModal}
            className="sn-btn-primary flex items-center gap-1.5 px-4 py-2 text-xs whitespace-nowrap"
          >
            <Plus size={13} />
            <span>Añadir Cita</span>
          </button>
        </div>
      </div>

      {/* Cápsulas de citas */}
      <div className="flex flex-wrap items-center gap-2">
        {study.mainVerse?.reference && (
          <button
            type="button"
            onClick={() => setActiveVerseId('main')}
            className={`group flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all duration-150 active:scale-95 border ${
              isMainActive
                ? 'sn-pill-active border-transparent'
                : 'bg-[var(--sn-surface-2)] border-[var(--sn-border)] text-[var(--sn-text-strong)] hover:border-[var(--sn-border-strong)]'
            }`}
          >
            <BookOpen size={13} className="opacity-80" />
            <span>{study.mainVerse.reference}</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
              isMainActive
                ? 'bg-[#042f2e]/15 text-[#042f2e]'
                : 'bg-[var(--sn-surface)] text-[var(--sn-muted)] border border-[var(--sn-border)]'
            }`}>Base</span>
          </button>
        )}

        {study.relatedVerses.map(verse => {
          const isSelected = activeVerseId === verse.id;
          return (
            <div
              key={verse.id}
              onClick={() => setActiveVerseId(verse.id)}
              className={`group flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all duration-150 active:scale-95 cursor-pointer border ${
                isSelected
                  ? 'sn-pill-active border-transparent'
                  : 'bg-[var(--sn-surface-2)] border-[var(--sn-border)] text-[var(--sn-text-strong)] hover:border-[var(--sn-border-strong)]'
              }`}
            >
              <BookOpen size={13} className="opacity-75" />
              <span>{verse.reference}</span>
              <span className={`text-[10px] ${isSelected ? 'opacity-80' : 'text-[var(--sn-muted)] font-medium'}`}>
                ({verse.version})
              </span>
              
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteRelatedVerse(verse.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 rounded-full hover:bg-black/10 transition-opacity ml-0.5"
                title="Eliminar cita"
              >
                <Trash2 size={11} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Vista Previa Expandida del Pasaje Seleccionado */}
      {currentActiveVerse && (
        <div className="sn-tile p-4 sm:p-5 space-y-2.5 animate-fadeIn">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[var(--sn-text-strong)]">
                {currentActiveVerse.reference}
              </span>
              <span className="sn-live-chip text-[10px] px-2.5 py-0.5 font-bold">
                {currentActiveVerse.version}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyText(currentActiveVerse.text, currentActiveVerse.id)}
                className="sn-btn-sec text-xs flex items-center gap-1 px-3 py-1"
              >
                {copiedVerseId === currentActiveVerse.id ? <Check size={12} className="text-[var(--sn-emerald)]" /> : <Copy size={12} />}
                <span>{copiedVerseId === currentActiveVerse.id ? 'Copiado' : 'Copiar'}</span>
              </button>
              {currentActiveVerse.text && (
                <button
                  type="button"
                  onClick={() => setProjectedItem({
                    id: currentActiveVerse.id,
                    kind: 'verse',
                    label: `${isMainActive ? 'Pasaje Central' : 'Cita de Referencia'} · ${currentActiveVerse.version}`,
                    title: currentActiveVerse.reference,
                    body: currentActiveVerse.text
                  })}
                  className="sn-btn-primary text-xs px-3.5 py-1 flex items-center gap-1.5"
                >
                  <Maximize2 size={12} />
                  <span>Proyectar</span>
                </button>
              )}
            </div>
          </div>

          <p className="text-sm font-serif italic text-[var(--sn-text)] leading-relaxed select-text">
            “{currentActiveVerse.text}”
          </p>
        </div>
      )}
    </section>
  );

  // 3. Render Notas Exegéticas, Léxico Bíblico y Bloques Homiléticos
  const renderNotasExegeticas = () => (
    <section className="sn-card-lg p-5 sm:p-6 flex flex-col justify-between transition-all duration-200">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5">
          <div className="min-w-0">
            <p className="sn-eyebrow">Estudio y trasfondo</p>
            <h3 className="text-[16.5px] font-bold tracking-[-0.025em] text-[var(--sn-text-strong)] mt-0.5 leading-snug">
              Notas Exegéticas y Léxico
            </h3>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => setShowLexiconDrawer(!showLexiconDrawer)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all active:scale-95 flex items-center gap-1 whitespace-nowrap border ${
                showLexiconDrawer
                  ? 'sn-pill-active border-transparent'
                  : 'bg-[var(--sn-surface-2)] border-[var(--sn-border)] hover:border-[var(--sn-border-strong)] text-[var(--sn-text-strong)]'
              }`}
              title="Abrir diccionario rápido de términos en Griego y Hebreo"
            >
              <Sparkles size={12} className={showLexiconDrawer ? '' : 'text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]'} />
              <span>Strong</span>
            </button>

            <button
              type="button"
              onClick={() => setIsEditingCanvasNotes(!isEditingCanvasNotes)}
              className="sn-btn-primary px-3.5 py-1.5 text-[11px] flex items-center gap-1 whitespace-nowrap"
            >
              {isEditingCanvasNotes ? (
                <>
                  <Check size={12} />
                  <span>Listo</span>
                </>
              ) : (
                <>
                  <Edit3 size={12} />
                  <span>Editar</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Cajón de Diccionario Strong Rápido (Griego y Hebreo en 1 clic) */}
        {showLexiconDrawer && (
          <div className="sn-tile mb-4 p-3.5 space-y-2.5 animate-fadeIn">
            <div className="flex items-center justify-between">
              <span className="sn-eyebrow">
                Diccionario Strong (Toca para insertar)
              </span>
              <button
                type="button"
                onClick={() => setShowLexiconDrawer(false)}
                className="text-[11px] font-semibold text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]"
              >
                Cerrar
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {LEXICON_TERMS.map((item) => (
                <button
                  key={item.strong}
                  type="button"
                  onClick={() => handleInsertPrebuiltLexicon(item)}
                  className="p-2.5 rounded-[12px] bg-[var(--sn-surface)] border border-[var(--sn-border)] hover:border-[var(--sn-forest)] text-left transition-all active:scale-[0.99] space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[var(--sn-text-strong)] truncate">
                      {item.word}
                    </span>
                    <span className="sn-live-chip text-[9px] font-mono font-bold px-2 py-0.5 flex-shrink-0">
                      {item.strong}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--sn-muted)] line-clamp-1">
                    {item.meaning}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tira compacta de inserción rápida */}
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          <button
            type="button"
            onClick={() => handleInsertLexicon('Griego')}
            className="sn-btn-soft px-3 py-1 rounded-full text-[11px] flex items-center gap-1 whitespace-nowrap flex-shrink-0"
          >
            <BookA size={11} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
            <span>Griego</span>
          </button>
          <button
            type="button"
            onClick={() => handleInsertLexicon('Hebreo')}
            className="sn-btn-soft px-3 py-1 rounded-full text-[11px] flex items-center gap-1 whitespace-nowrap flex-shrink-0"
          >
            <BookA size={11} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
            <span>Hebreo</span>
          </button>
          <button
            type="button"
            onClick={() => handleInsertHomileticBlock('ilustracion')}
            className="sn-btn-soft px-3 py-1 rounded-full text-[11px] flex items-center gap-1 whitespace-nowrap flex-shrink-0"
          >
            <Lightbulb size={11} className="text-[var(--sn-amber)]" />
            <span>Ilustración</span>
          </button>
          <button
            type="button"
            onClick={() => handleInsertHomileticBlock('aplicacion')}
            className="sn-btn-soft px-3 py-1 rounded-full text-[11px] flex items-center gap-1 whitespace-nowrap flex-shrink-0"
          >
            <Target size={11} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
            <span>Aplicación</span>
          </button>
          <button
            type="button"
            onClick={() => handleInsertHomileticBlock('frase')}
            className="sn-btn-soft px-3 py-1 rounded-full text-[11px] flex items-center gap-1 whitespace-nowrap flex-shrink-0"
          >
            <Quote size={11} className="text-[var(--sn-muted)]" />
            <span>Frase</span>
          </button>
        </div>

        {/* Edición con comandos `/` o Visualización Formateada */}
        {isEditingCanvasNotes ? (
          <SmartNotesEditor
            study={study}
            value={study.detailedNotes}
            onChange={(next) => onUpdateStudy({ ...study, detailedNotes: next })}
            rows={9}
            autoFocus
          />
        ) : (
          <div
            onClick={() => setIsEditingCanvasNotes(true)}
            className="sn-tile p-4 sm:p-5 font-sans leading-relaxed text-[var(--sn-text)] cursor-text select-text min-h-[120px] hover:border-[var(--sn-border-strong)] transition-colors"
            style={{ fontSize: `calc(0.92rem * ${fontScale / 100})` }}
          >
            {study.detailedNotes?.trim() ? (
              <MarkdownRenderer
                content={study.detailedNotes}
                onVerseLinkClick={(target) => {
                  if (target === 'principal' && study.mainVerse?.reference) {
                    setProjectedItem({
                      id: 'main',
                      kind: 'verse',
                      label: `Pasaje Central · ${study.mainVerse.version}`,
                      title: study.mainVerse.reference,
                      body: study.mainVerse.text,
                    });
                  } else if (target.startsWith('cita:')) {
                    const num = parseInt(target.split(':')[1], 10);
                    const verse = study.relatedVerses[num - 1];
                    if (verse) {
                      setProjectedItem({
                        id: verse.id,
                        kind: 'verse',
                        label: `Versículo Complementario #${num} · ${verse.version}`,
                        title: verse.reference,
                        body: verse.text,
                      });
                    }
                  }
                }}
              />
            ) : (
              <div className="py-6 text-center text-xs text-[#8E8E93]">
                Toca aquí para escribir exégesis, tablas, listas o usar comandos con <code className="font-mono text-[#99f6e4]">/</code>.
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );

  // 4. Render Bosquejo Homilético Interactivo y Editable en el Lienzo
  const renderBosquejoSection = () => {
    const q = canvasQuery.trim().toLowerCase();
    const visiblePoints = q
      ? study.outlinePoints.filter(p =>
          p.title.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q) ||
          (p.scriptureRef || '').toLowerCase().includes(q)
        )
      : study.outlinePoints;

    return (
      <section className="sn-card-lg p-5 sm:p-7 space-y-4 transition-all duration-200">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="sn-eyebrow">Flujo del mensaje</p>
            <h3 className="text-[16.5px] sm:text-lg font-bold tracking-[-0.025em] text-[var(--sn-text-strong)] mt-0.5 flex items-center gap-2">
              <span>Estructura del Bosquejo</span>
              <span className="sn-live-chip text-[11px] font-bold px-2.5 py-0.5 tabular-nums">
                {visiblePoints.length}
              </span>
            </h3>
          </div>

          <button
            type="button"
            onClick={handleAddPoint}
            className="panel-btn-compact-primary"
          >
            <Plus size={13} />
            <span>Nuevo Punto</span>
          </button>
        </div>

        <div className="t-stagger space-y-2.5">
          {visiblePoints.length === 0 ? (
            <div className="sn-tile py-8 text-center text-xs text-[var(--sn-muted)]">
              {q ? `Sin puntos que coincidan con “${canvasQuery}”` : 'Aún no hay puntos en este bosquejo.'}
            </div>
          ) : (
            visiblePoints.map((point, staggerIdx) => {
              const idx = study.outlinePoints.findIndex(p => p.id === point.id);
              const isEditing = editingPointId === point.id;
              return (
                <div
                  key={point.id}
                  style={{ ['--stagger-index' as string]: staggerIdx }}
                  className={`group p-4 sm:p-5 rounded-[14px] border transition-[border-color,background-color] duration-150 space-y-2 ${
                    point.used
                      ? 'bg-[#0d9488]/[0.06] dark:bg-[#99f6e4]/[0.07] border-[#0d9488]/22 dark:border-[#99f6e4]/20 opacity-80'
                      : 'sn-tile hover:border-[var(--sn-border-strong)]'
                  }`}
                >
              {isEditing ? (
                <div className="space-y-3 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <span className="w-7 h-7 rounded-[10px] bg-[var(--sn-forest)] text-[var(--sn-forest-ink)] text-xs font-bold flex items-center justify-center flex-shrink-0 tabular-nums">
                        {point.number}
                      </span>
                      <input
                        type="text"
                        value={point.title}
                        onChange={(e) => handleUpdatePoint(point.id, { title: e.target.value })}
                        className="flex-1 bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] px-3.5 py-2 rounded-[12px] text-sm font-bold text-[var(--sn-text-strong)] outline-none transition-colors"
                        placeholder="Título del punto..."
                        autoFocus
                      />
                    </div>
                    <input
                      type="text"
                      value={point.scriptureRef || ''}
                      onChange={(e) => handleUpdatePoint(point.id, { scriptureRef: e.target.value })}
                      className="w-full sm:w-44 bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] px-3 py-2 rounded-[12px] text-xs font-mono text-[var(--sn-text)] outline-none transition-colors"
                      placeholder="Cita (ej. Ro 8:28)"
                    />
                  </div>
                  <textarea
                    value={point.content}
                    onChange={(e) => handleUpdatePoint(point.id, { content: e.target.value })}
                    rows={3}
                    className="w-full bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] p-3.5 rounded-[12px] text-xs sm:text-sm text-[var(--sn-text)] outline-none resize-y leading-relaxed transition-colors"
                    placeholder="Explicación y desarrollo del punto..."
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setEditingPointId(null)}
                      className="sn-btn-primary px-4 py-1.5 text-xs"
                    >
                      Guardar Punto
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-2.5">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleTogglePointUsed(point.id)}
                        className={`w-7 h-7 rounded-[10px] text-xs font-bold flex items-center justify-center flex-shrink-0 tabular-nums mt-0.5 transition-all duration-300 active:scale-90 ${
                          point.used
                            ? 'bg-[#0d9488] text-white dark:bg-[#99f6e4] dark:text-[#042f2e]'
                            : 'bg-[var(--sn-forest)] text-[var(--sn-forest-ink)] hover:opacity-85'
                        }`}
                        title={point.used ? 'Desmarcar punto' : 'Tachar punto y pasarlo abajo'}
                      >
                        {point.used ? <Check size={14} /> : point.number}
                      </button>
                      <div
                        onClick={() => setEditingPointId(point.id)}
                        className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0 pt-0.5 cursor-pointer flex-1 transition-all duration-300 ${
                          point.used ? 'line-through opacity-75' : ''
                        }`}
                      >
                        <h4 className="text-[15px] sm:text-base font-bold text-[var(--sn-text-strong)] leading-snug">
                          {point.title.replace(/^\d+\.\s*/, '')}
                        </h4>
                        {point.scriptureRef && (
                          <span className="sn-live-chip text-[11px] font-mono font-semibold px-2.5 py-0.5 flex-shrink-0">
                            {point.scriptureRef}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1 opacity-100 sm:opacity-75 sm:group-hover:opacity-100 transition-opacity flex-shrink-0 pt-0.5 sm:pt-0">
                      <button
                        type="button"
                        onClick={() => handleMovePoint(idx, 'up')}
                        disabled={idx === 0}
                        className="p-2 sm:p-1.5 rounded-lg text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] disabled:opacity-25"
                        title="Subir punto"
                      >
                        <ChevronUp size={15} className="sm:w-[14px] sm:h-[14px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMovePoint(idx, 'down')}
                        disabled={idx === study.outlinePoints.length - 1}
                        className="p-2 sm:p-1.5 rounded-lg text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] disabled:opacity-25"
                        title="Bajar punto"
                      >
                        <ChevronDown size={15} className="sm:w-[14px] sm:h-[14px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPointId(point.id)}
                        className="p-2 sm:p-1.5 rounded-lg text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]"
                        title="Editar punto"
                      >
                        <Edit2 size={14} className="sm:w-[13px] sm:h-[13px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setProjectedItem({
                          id: point.id,
                          kind: 'point',
                          label: `Punto ${point.number}${point.scriptureRef ? ` · ${point.scriptureRef}` : ''}`,
                          title: point.title,
                          body: point.content
                        })}
                        className="p-2 sm:p-1.5 rounded-lg text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]"
                        title="Proyectar punto a pantalla completa"
                      >
                        <Maximize2 size={14} className="sm:w-[13px] sm:h-[13px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePoint(point.id)}
                        className="p-2 sm:p-1.5 rounded-lg text-[var(--sn-muted)] hover:text-[var(--sn-coral)]"
                        title="Eliminar punto"
                      >
                        <Trash2 size={14} className="sm:w-[13px] sm:h-[13px]" />
                      </button>
                    </div>
                  </div>

                  {point.content && (
                    <p
                      onClick={() => setEditingPointId(point.id)}
                      className={`text-[var(--sn-muted)] leading-relaxed pl-0 sm:pl-10 cursor-pointer transition-all duration-300 ${
                        point.used ? 'line-through opacity-70' : ''
                      }`}
                      style={{ fontSize: `calc(0.9rem * ${fontScale / 100})` }}
                    >
                      {point.content}
                    </p>
                  )}

                  {/* Versículos complementarios asignados a este punto (tachado animado + auto-orden) */}
                  <div className="pl-0 sm:pl-10 pt-2 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedVersesPoints(prev => ({
                            ...prev,
                            [point.id]: !prev[point.id],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.12em] text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] transition-colors"
                        title={(point.verses || []).length > 0 ? 'Mostrar u ocultar versículos de este punto' : undefined}
                      >
                        {(point.verses || []).length > 0 && (
                          collapsedVersesPoints[point.id] ? <ChevronRight size={12} /> : <ChevronDown size={12} />
                        )}
                        <span className="tabular-nums">
                          Versículos de este punto {(point.verses || []).length > 0 ? `(${(point.verses || []).filter(v => !v.used).length} pendientes)` : ''}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCollapsedVersesPoints(prev => ({ ...prev, [point.id]: false }));
                          setPointVersePickerId(prev => (prev === point.id ? null : point.id));
                          setNewPvRef('');
                          setNewPvText('');
                        }}
                        className="panel-btn-compact"
                      >
                        <Plus size={12} />
                        <span>Versículo</span>
                      </button>
                    </div>

                    {/* Lista de versículos del punto con check y reordenamiento automático */}
                    {!collapsedVersesPoints[point.id] && (point.verses || []).length > 0 && (
                      <div className="space-y-1.5">
                        {(point.verses || []).map((pv) => (
                          <div
                            key={pv.id}
                            className={`flex items-start gap-2.5 px-3 py-2 rounded-xl border transition-all duration-300 ${
                              pv.used
                                ? 'bg-[#0d9488]/[0.07] dark:bg-[#99f6e4]/[0.08] border-[#0d9488]/22 dark:border-[#99f6e4]/20 opacity-80'
                                : 'bg-[var(--sn-surface)] border-[var(--sn-border)] hover:border-[#0d9488]/45'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleTogglePointVerseUsed(point.id, pv.id)}
                              className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 border transition-all duration-300 active:scale-90 ${
                                pv.used
                                  ? 'bg-[#0d9488] border-[#0d9488] text-white dark:bg-[#99f6e4] dark:border-[#99f6e4] dark:text-[#042f2e]'
                                  : 'border-[var(--sn-border-strong)] hover:border-[#0d9488]'
                              }`}
                              title={pv.used ? 'Desmarcar' : 'Marcar como leído y pasar abajo'}
                            >
                              {pv.used && <Check size={11} />}
                            </button>

                            <div
                              onClick={() => handleTogglePointVerseUsed(point.id, pv.id)}
                              className="flex-1 min-w-0 cursor-pointer"
                            >
                              <div className={`flex items-center gap-1.5 flex-wrap transition-all duration-300 ${pv.used ? 'line-through' : ''}`}>
                                <span className="text-xs font-bold text-[#c2410c] dark:text-[#fed7aa]">
                                  {pv.reference}
                                </span>
                                <span className="text-[9.5px] font-semibold text-[var(--sn-dim)]">
                                  {pv.version}
                                </span>
                              </div>
                              {pv.text && (
                                <p className={`text-xs font-serif text-[var(--sn-text)] leading-relaxed mt-0.5 transition-all duration-300 ${pv.used ? 'line-through' : ''}`}>
                                  “{pv.text}”
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-0.5 flex-shrink-0">
                              {pv.text && (
                                <button
                                  type="button"
                                  onClick={() => setProjectedItem({
                                    id: pv.id,
                                    kind: 'verse',
                                    label: `Punto ${point.number} · ${pv.version}`,
                                    title: pv.reference,
                                    body: pv.text,
                                  })}
                                  className="p-1 rounded-lg text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]"
                                  title="Proyectar"
                                >
                                  <Maximize2 size={12} />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveVerseFromPoint(point.id, pv.id)}
                                className="p-1 rounded-lg text-[var(--sn-muted)] hover:text-[var(--sn-coral)]"
                                title="Quitar del punto"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Selector rápido para asignar versículos a este punto */}
                    {pointVersePickerId === point.id && (
                      <div className="p-3 rounded-xl bg-[var(--sn-surface)] border border-[#0d9488]/30 space-y-2.5 animate-fadeIn">
                        {study.relatedVerses.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--sn-muted)] block">
                              Desde citas del estudio
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {study.relatedVerses.map(rv => (
                                <button
                                  key={rv.id}
                                  type="button"
                                  onClick={() => handleAddVerseToPoint(point.id, rv)}
                                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--sn-surface-2)] hover:bg-[#99f6e4]/40 text-[var(--sn-text-strong)] border border-[var(--sn-border)] transition-colors"
                                >
                                  + {rv.reference}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!newPvRef.trim()) return;
                            handleAddVerseToPoint(point.id, {
                              id: `rv-${Date.now()}`,
                              reference: newPvRef.trim(),
                              text: newPvText.trim(),
                              version: 'RVR1960',
                            });
                            setNewPvRef('');
                            setNewPvText('');
                          }}
                          className="space-y-1.5"
                        >
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={newPvRef}
                              onChange={e => setNewPvRef(e.target.value)}
                              placeholder="Cita (ej. Tito 3:5)"
                              className="sn-input flex-1 px-2.5 py-1.5 text-xs"
                              autoFocus
                            />
                            <button
                              type="submit"
                              className="sn-btn-primary px-3 py-1.5 text-[11px] whitespace-nowrap"
                            >
                              Añadir
                            </button>
                          </div>
                          <input
                            type="text"
                            value={newPvText}
                            onChange={e => setNewPvText(e.target.value)}
                            placeholder="Texto del versículo (opcional)"
                            className="sn-input w-full px-2.5 py-1.5 text-xs"
                          />
                        </form>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })
          )}
        </div>
      </section>
    );
  };

  const dateInfo = getDateInfo(study.date);
  const hasLeftCol = modules.pasaje || modules.bosquejo;
  const hasRightCol = modules.citas || modules.notas;

  return (
    <main className="flex-1 overflow-y-auto px-2 sm:px-3.5 lg:px-5 pt-2 sm:py-3 pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] sm:pb-12 mx-auto w-full max-w-[1720px] transition-colors duration-200 font-sans select-none flex flex-col gap-2.5 sm:gap-3">
      
      {/* En smartphone (< lg): Pasaje Principal siempre primero arriba */}
      {modules.pasaje && (
        <div className="lg:hidden order-1">
          {renderMainHero()}
        </div>
      )}

      {/* 1. CABECERA BENTO (en móvil va debajo del pasaje y buscador; en escritorio arriba) */}
      <div className="order-3 lg:order-1">
        {isEditingHeader ? (
          <div className="sn-card space-y-3 p-4 sm:p-5 animate-scaleIn">
            <input
              type="text"
              value={study.title}
              onChange={(e) => onUpdateStudy({ ...study, title: e.target.value })}
              placeholder="Título del mensaje..."
              className="sn-input w-full text-xl sm:text-2xl font-bold p-3.5"
            />
            <input
              type="text"
              value={study.subtitle}
              onChange={(e) => onUpdateStudy({ ...study, subtitle: e.target.value })}
              placeholder="Propósito o subtítulo..."
              className="sn-input w-full text-sm p-3.5"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setIsEditingHeader(false)}
                className="sn-btn-primary px-5 py-2 text-xs"
              >
                Guardar Cambios
              </button>
            </div>
          </div>
        ) : (
          <header className="sn-card p-4 sm:px-6 sm:py-5 space-y-3.5 sm:space-y-4 transition-colors duration-200">
            {/* Fila superior: Estado de fecha + Controles agrupados */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 sm:pb-3.5 border-b border-[var(--sn-border)]">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <span
                  className={`text-[11px] font-bold px-2.5 sm:px-3 py-1 rounded-full inline-flex items-center gap-1.5 sm:gap-2 ${
                    dateInfo.tone === 'hoy' || dateInfo.tone === 'proxima'
                      ? 'bg-[#115e59] text-white border border-[#0f766e] dark:bg-[#99f6e4]/18 dark:text-[#99f6e4] dark:border-[#99f6e4]/35'
                      : 'bg-[#F2F3F5] dark:bg-[#191919] text-[#334155] dark:text-neutral-200 border border-black/[0.06] dark:border-white/[0.08]'
                  }`}
                  title={dateInfo.message}
                >
                  {(dateInfo.tone === 'hoy' || dateInfo.tone === 'proxima') && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#fed7aa] dark:bg-[#99f6e4] flex-shrink-0" />
                  )}
                  <Calendar size={12} className="opacity-90 flex-shrink-0" />
                  <span className="truncate max-w-[205px] sm:max-w-none">{dateInfo.weekday ? `${dateInfo.weekday}, ${dateInfo.long}` : study.date}</span>
                  <span className="hidden sm:inline opacity-90 font-semibold">· {dateInfo.message}</span>
                </span>

                <span className="text-[11px] font-semibold px-2.5 sm:px-3 py-1 rounded-full bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-[var(--sn-muted)] inline-flex items-center gap-1 tabular-nums" title="Duración estimada">
                  <Clock size={11} className="opacity-75" />
                  <span>~{estimatedMinutes} min</span>
                </span>

                {study.isArchived && (
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[var(--sn-amber)]/15 text-[var(--sn-amber)] border border-[var(--sn-amber)]/30">
                    Archivado
                  </span>
                )}
              </div>

              {/* Grupo derecho: Zoom + Acciones del estudio + Panel Lateral */}
              <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 flex-wrap">
                {!isMainActive && (
                  <button
                    onClick={() => setActiveVerseId('main')}
                    className="sn-btn-primary flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
                  >
                    <ArrowLeft size={12} />
                    <span>Pasaje Central</span>
                  </button>
                )}

                <div className="flex items-center bg-[var(--sn-surface-2)] border border-[var(--sn-border)] rounded-[10px] p-0.5 text-xs">
                  <button
                    onClick={() => setFontScale(Math.max(85, fontScale - 10))}
                    className="h-6 px-2 text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] rounded-lg transition-colors active:translate-y-px"
                    title="Reducir tamaño de texto"
                  >
                    <ZoomOut size={12} className="hidden sm:inline mr-0.5" />
                    <span>A-</span>
                  </button>
                  <span className="px-1.5 text-[11px] font-mono font-semibold text-[var(--sn-text-strong)] tabular-nums">
                    {fontScale}%
                  </span>
                  <button
                    onClick={() => setFontScale(Math.min(165, fontScale + 10))}
                    className="h-6 px-2 text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] rounded-lg transition-colors active:translate-y-px"
                    title="Aumentar tamaño de texto"
                  >
                    <ZoomIn size={12} className="hidden sm:inline mr-0.5" />
                    <span>A+</span>
                  </button>
                </div>

                {/* Acciones del estudio en cápsula compacta h-7 */}
                <div className="flex items-center bg-[var(--sn-surface-2)] border border-[var(--sn-border)] rounded-[10px] p-0.5">
                  <button
                    onClick={() => setIsEditingHeader(true)}
                    className="h-6 w-7 inline-flex items-center justify-center rounded-lg text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] hover:bg-[var(--sn-surface)] transition-colors active:translate-y-px"
                    title="Editar título y subtítulo"
                  >
                    <Edit2 size={13} />
                  </button>
                  {onToggleArchiveStudy && (
                    <button
                      onClick={() => onToggleArchiveStudy(study.id)}
                      className="h-6 w-7 inline-flex items-center justify-center rounded-lg text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] hover:bg-[var(--sn-surface)] transition-colors active:translate-y-px"
                      title={study.isArchived ? "Restaurar prédica" : "Archivar prédica"}
                    >
                      {study.isArchived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
                    </button>
                  )}
                  {onDeleteStudy && (
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="h-6 w-7 inline-flex items-center justify-center rounded-lg text-[var(--sn-muted)] hover:text-[var(--sn-coral)] hover:bg-[var(--sn-coral)]/10 transition-colors active:translate-y-px"
                      title="Eliminar prédica"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                {onToggleOutline && (
                  <button
                    onClick={onToggleOutline}
                    className={isOutlineOpen ? 'panel-btn-compact-primary rounded-full px-3' : 'panel-btn-compact rounded-full px-3'}
                    title={isOutlineOpen ? "Ocultar panel lateral de apuntes" : "Mostrar panel lateral de apuntes"}
                  >
                    <PanelRight size={13} />
                    <span className="sm:hidden">Notas</span>
                    <span className="hidden sm:inline">{isOutlineOpen ? 'Ocultar Panel' : 'Panel Lateral'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Fila inferior: Título, subtítulo y mini-cuadros de resumen */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3.5 sm:gap-4">
              <div className="min-w-0">
                <h1 className="text-[22px] sm:text-[29px] font-bold text-[var(--sn-text-strong)] tracking-[-0.03em] leading-[1.2] sm:leading-tight">
                  {study.title}
                </h1>
                {study.subtitle && (
                  <p className="text-[13px] sm:text-[13.5px] text-[var(--sn-muted)] font-normal mt-1 leading-relaxed">
                    {study.subtitle}
                  </p>
                )}
              </div>

              {/* Resumen rápido inline con divisores 1px (diseno-app: cero tarjetas dentro de tarjetas) */}
              <div className="flex items-center gap-3 flex-wrap flex-shrink-0 text-xs font-medium text-[var(--sn-muted)] tabular-nums">
                {study.mainVerse?.reference && (
                  <span className="inline-flex items-center gap-1.5 text-[var(--sn-text-strong)] font-semibold">
                    <BookOpen size={13} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)] flex-shrink-0" />
                    <span>{study.mainVerse.reference}</span>
                  </span>
                )}
                {study.mainVerse?.reference && <span aria-hidden className="w-px h-3.5 bg-[var(--sn-border-strong)]" />}
                <span className="inline-flex items-center gap-1.5">
                  <Bookmark size={13} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)] flex-shrink-0" />
                  <span>{study.relatedVerses.length} citas</span>
                </span>
                <span aria-hidden className="w-px h-3.5 bg-[var(--sn-border-strong)]" />
                <span className="inline-flex items-center gap-1.5">
                  <ListOrdered size={13} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)] flex-shrink-0" />
                  <span>{study.outlinePoints.length} pts</span>
                </span>
              </div>
            </div>
          </header>
        )}
      </div>

      {/* 2. BARRA ÚNICA DE BÚSQUEDA INSTANTÁNEA Y VISTAS */}
      <div className={`order-2 p-2 rounded-[18px] bg-[var(--sn-surface)] border border-[var(--sn-border)] flex flex-col ${isOutlineOpen ? '2xl:flex-row 2xl:items-center' : 'xl:flex-row xl:items-center'} items-stretch gap-2 w-full`}>
        {/* Buscador instantáneo estilo pill */}
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sn-dim)]" />
          <input
            type="text"
            value={canvasQuery}
            onChange={(e) => setCanvasQuery(e.target.value)}
            placeholder="Buscar bosquejo o versículo..."
            className="w-full h-9 pl-9 pr-8 text-xs rounded-[10px] bg-[var(--sn-surface-2)] border border-[var(--sn-border)] focus:border-[var(--sn-emerald)] text-[var(--sn-text-strong)] placeholder:text-[var(--sn-dim)] outline-none transition-colors"
          />
          {canvasQuery && (
            <button
              type="button"
              onClick={() => setCanvasQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]"
              title="Limpiar búsqueda"
            >
              <X size={14} className="sm:w-[12px] sm:h-[12px]" />
            </button>
          )}
        </div>

        {/* Enfoques rápidos (iOS Segmented Control 4-col en móvil) + interruptores de módulos */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          <div className="grid grid-cols-4 sm:flex sm:flex-wrap items-center bg-[var(--sn-surface-2)] border border-[var(--sn-border)] p-0.5 rounded-xl text-[11px] font-medium">
            {([
              { key: 'todo', label: 'Todo', icon: Layers },
              { key: 'pasaje-notas', label: 'Exégesis', icon: Sparkles },
              { key: 'pasaje-bosquejo', label: 'Bosquejo', icon: ListOrdered },
              { key: 'solo-citas', label: 'Citas', icon: Bookmark },
            ] as const).map(p => (
              <button
                key={p.key}
                type="button"
                onClick={() => applyPreset(p.key)}
                className={`h-7 px-1.5 sm:px-3 rounded-[10px] transition-all duration-150 ease-out active:scale-[0.97] flex items-center justify-center gap-1 whitespace-nowrap ${
                  activePreset === p.key
                    ? 'sn-pill-active'
                    : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
                }`}
              >
                <p.icon size={12} className="hidden sm:inline flex-shrink-0" />
                <span>{p.label}</span>
              </button>
            ))}
          </div>

          <span className="hidden 2xl:block w-px h-5 bg-[var(--sn-border-strong)] flex-shrink-0" />

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 text-[11px] font-semibold">
            {([
              { key: 'pasaje', label: 'Pasaje', icon: BookOpen },
              { key: 'citas', label: `Citas (${study.relatedVerses.length})`, icon: Bookmark },
              { key: 'notas', label: 'Notas', icon: FileText },
              { key: 'bosquejo', label: `Bosquejo (${study.outlinePoints.length})`, icon: ListOrdered },
            ] as const).map(m => (
              <button
                key={m.key}
                type="button"
                onClick={() => toggleModule(m.key)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-full transition-all flex items-center justify-center sm:justify-start gap-1.5 sm:gap-1 whitespace-nowrap border tabular-nums flex-shrink-0 ${
                  modules[m.key]
                    ? 'bg-[#115e59] text-white border-transparent dark:bg-[#99f6e4]/15 dark:text-[#99f6e4] dark:border-[#99f6e4]/30'
                    : 'bg-transparent border-transparent text-[#8E8E93] hover:text-[#1C1C1E] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                }`}
              >
                <m.icon size={11} />
                <span>{m.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. ESPACIO DE TRABAJO BENTO DE ANCHO COMPLETO */}
      <div className="order-4 t-stagger transition-colors duration-200 space-y-2.5 sm:space-y-3">
        {isDuoPasajeNotas ? (
          <div className={`w-full grid gap-2.5 sm:gap-3 grid-cols-1 ${isOutlineOpen ? '2xl:grid-cols-2' : 'lg:grid-cols-2'} items-start`}>
            <div className="hidden lg:block">{renderMainHero()}</div>
            {renderNotasExegeticas()}
          </div>
        ) : hasLeftCol && hasRightCol ? (
          <div className={`w-full grid gap-2.5 sm:gap-3 grid-cols-1 ${isOutlineOpen ? '2xl:grid-cols-12' : 'xl:grid-cols-12'} items-start`}>
            {/* Columna principal (Pasaje + Bosquejo): flujo central de predicación */}
            <div className={`${isOutlineOpen ? '2xl:col-span-7' : 'xl:col-span-7'} space-y-2.5 sm:space-y-3 min-w-0`}>
              {modules.pasaje && <div className="hidden lg:block">{renderMainHero()}</div>}
              {modules.bosquejo && renderBosquejoSection()}
            </div>
            {/* Columna de apoyo (Módulo de Notas Múltiples + Notas exegéticas) */}
            <div className={`${isOutlineOpen ? '2xl:col-span-5' : 'xl:col-span-5'} space-y-2.5 sm:space-y-3 min-w-0`}>
              {modules.citas && (
                <MultiNotesCard
                  notes={study.customNotes || []}
                  onChangeNotes={(customNotes) => onUpdateStudy({ ...study, customNotes })}
                  fontScale={fontScale}
                />
              )}
              {modules.notas && renderNotasExegeticas()}
            </div>
          </div>
        ) : (
          <div className="w-full space-y-2.5 sm:space-y-3">
            {modules.pasaje && <div className="hidden lg:block">{renderMainHero()}</div>}
            {modules.citas && renderCitasBiblicasSection()}
            {modules.notas && renderNotasExegeticas()}
            {modules.bosquejo && renderBosquejoSection()}
          </div>
        )}

        {/* RECURSOS VISUALES Y MULTIMEDIA */}
        <MediaGallery
          images={study.images}
          videos={study.videos}
          onChangeImages={(images) => onUpdateStudy({ ...study, images })}
          onChangeVideos={(videos) => onUpdateStudy({ ...study, videos })}
        />

      </div>

      {/* MODAL DE CONFIRMACIÓN DE ELIMINAR */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-[#0f172a]/50 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="sn-dialog w-full max-w-sm p-6 space-y-4 animate-scaleIn">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-[var(--sn-coral)]/12 text-[var(--sn-coral)] flex items-center justify-center font-bold">
                <Trash2 size={18} />
              </div>
              <div>
                <h3 className="font-bold text-[var(--sn-text-strong)] text-sm">¿Eliminar Prédica?</h3>
                <p className="text-[11px] text-[var(--sn-muted)]">Esta acción no se puede deshacer</p>
              </div>
            </div>
            <p className="text-xs text-[var(--sn-muted)] leading-relaxed">
              ¿Estás seguro de que deseas eliminar permanentemente la prédica <strong className="text-[var(--sn-text-strong)]">"{study.title}"</strong>?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="sn-btn-sec px-4 py-2 text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteStudy) onDeleteStudy(study.id);
                  setShowDeleteConfirm(false);
                }}
                className="px-4 py-2 text-xs bg-[var(--sn-coral)] hover:opacity-90 text-white font-semibold rounded-full transition-all active:scale-95"
              >
                Eliminar Definitivamente
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VISTA PREVIA GIGANTE AL PROYECTAR */}
      {projectedItem && (
        <BigPreview
          items={[projectedItem]}
          index={0}
          onIndexChange={() => {}}
          onClose={() => setProjectedItem(null)}
          initialTheme="dark"
        />
      )}
    </main>
  );
};

export default StudyCanvas;

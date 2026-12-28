import React, { useState } from 'react';
import { 
  FileText, 
  StickyNote, 
  ListOrdered, 
  Plus, 
  Trash2, 
  BookA, 
  Edit3, 
  X,
  Check,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Copy,
  BookOpen,
  Lightbulb,
  Target,
  Calendar as CalendarIcon,
  Bell,
  BellRing
} from 'lucide-react';
import { Study, OutlinePoint, QuickNote, BibleVerse } from '../types';
import { getDateInfo } from '../utils/dateInfo';
import { MarkdownRenderer } from './MarkdownRenderer';
import { SmartNotesEditor } from './SmartNotesEditor';

interface PanelReminder {
  id: string;
  date: string; // YYYY-MM-DD
  daysBefore: number;
  note: string;
  dismissed?: boolean;
}

interface RightNotesPanelProps {
  study: Study;
  onUpdateStudy: (updated: Study) => void;
  isOpen: boolean;
  onToggle: () => void;
  onOpenVerseModal?: () => void;
}

type PanelMode = 'taller' | 'calendario';
type PanelTab = 'notas' | 'bosquejo' | 'avisos';

const WEEKDAYS_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const LEAD_OPTS = [
  { value: 0, label: 'El mismo día' },
  { value: 1, label: '1 día antes' },
  { value: 3, label: '3 días antes' },
  { value: 7, label: '1 semana antes' },
  { value: 14, label: '2 semanas antes' },
];
const toIso = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export const RightNotesPanel: React.FC<RightNotesPanelProps> = ({
  study,
  onUpdateStudy,
  isOpen,
  onToggle,
  onOpenVerseModal,
}) => {
  const [panelMode, setPanelMode] = useState<PanelMode>('taller');
  const [activeTab, setActiveTab] = useState<PanelTab>('notas');
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [selectedRefVerse, setSelectedRefVerse] = useState<BibleVerse | null>(null);
  const [copiedVerseId, setCopiedVerseId] = useState<string | null>(null);

  // Estado del Calendario y Recordatorios
  const now = new Date();
  const todayIso = toIso(now.getFullYear(), now.getMonth(), now.getDate());
  const [calYear, setCalYear] = useState(() => {
    if (study.date && /^\d{4}-\d{2}-\d{2}$/.test(study.date)) return Number(study.date.slice(0, 4));
    return now.getFullYear();
  });
  const [calMonth, setCalMonth] = useState(() => {
    if (study.date && /^\d{4}-\d{2}-\d{2}$/.test(study.date)) return Number(study.date.slice(5, 7)) - 1;
    return now.getMonth();
  });
  const [selectedIso, setSelectedIso] = useState<string>(study.date || todayIso);
  const [reminders, setReminders] = useState<PanelReminder[]>(() => {
    try {
      const saved = localStorage.getItem('predicas_reminders');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [remNote, setRemNote] = useState('');
  const [remDaysBefore, setRemDaysBefore] = useState(1);
  const [notifPerm, setNotifPerm] = useState<string>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  const saveReminders = (next: PanelReminder[]) => {
    setReminders(next);
    try {
      localStorage.setItem('predicas_reminders', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const requestNotifs = async () => {
    if (!('Notification' in window)) return;
    try {
      const p = await Notification.requestPermission();
      setNotifPerm(p);
      if (p === 'granted') {
        new Notification('Recordatorios activados', {
          body: 'Recibirás alertas para tus fechas de predicación.',
        });
      }
    } catch {
      // ignore
    }
  };


  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteTag, setNewNoteTag] = useState<QuickNote['tag']>('Recordatorio');

  const availableTags: Array<NonNullable<QuickNote['tag']>> = [
    'Recordatorio',
    'Énfasis',
    'Pausa',
    'Cita',
    'Llamado',
  ];

  const handleCopyVerse = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedVerseId(id);
    setTimeout(() => setCopiedVerseId(null), 1800);
  };

  const getAllVerses = (): BibleVerse[] => {
    const list: BibleVerse[] = [];
    if (study.mainVerse?.reference) {
      list.push(study.mainVerse);
    }
    list.push(...study.relatedVerses);
    return list;
  };

  const allVerses = getAllVerses();

  const currentSelectedVerse: BibleVerse | null = 
    selectedRefVerse || (study.mainVerse?.reference ? study.mainVerse : study.relatedVerses[0]) || null;

  const currentVerseIdx = currentSelectedVerse 
    ? allVerses.findIndex(v => v.id === currentSelectedVerse.id) 
    : 0;

  const handleStepVerse = (direction: 'prev' | 'next') => {
    if (allVerses.length === 0) return;
    const currentIdx = currentVerseIdx >= 0 ? currentVerseIdx : 0;
    let nextIdx = direction === 'next' ? currentIdx + 1 : currentIdx - 1;
    if (nextIdx >= allVerses.length) nextIdx = 0;
    if (nextIdx < 0) nextIdx = allVerses.length - 1;
    setSelectedRefVerse(allVerses[nextIdx]);
  };

  const handleDeleteRelatedVerse = (verseId: string) => {
    onUpdateStudy({
      ...study,
      relatedVerses: study.relatedVerses.filter(v => v.id !== verseId)
    });
    if (selectedRefVerse?.id === verseId) {
      setSelectedRefVerse(study.mainVerse || null);
    }
  };

  const handleInsertVerseIntoNotes = (verse: BibleVerse) => {
    const quoteText = `\n\n> **${verse.reference} (${verse.version}):** “${verse.text}”\n`;
    onUpdateStudy({
      ...study,
      detailedNotes: (study.detailedNotes || '') + quoteText
    });
  };

  const handleInsertLexicon = (lang: 'Griego' | 'Hebreo') => {
    const template = `\n\n**${lang} — [Término/Palabra]:** *transliteración* (Strong)\n- **Significado literal:** \n- **Contexto teológico:** \n`;
    onUpdateStudy({
      ...study,
      detailedNotes: (study.detailedNotes || '') + template
    });
    setIsEditingNotes(true);
  };

  const handleInsertBlock = (type: 'ilustracion' | 'aplicacion') => {
    const snippet = type === 'ilustracion'
      ? `\n\n### Ilustración Homilética\n> Describe aquí la historia, metáfora o ejemplo cotidiano que conecta con la audiencia...\n`
      : `\n\n### Aplicación Práctica\n- **Para la mente:** ¿Qué verdad debemos creer hoy?\n- **Para el corazón:** ¿Qué actitud debemos entregar a Dios?\n- **Para las manos:** ¿Qué paso concreto daremos esta semana?\n`;
    onUpdateStudy({
      ...study,
      detailedNotes: (study.detailedNotes || '') + snippet
    });
    setIsEditingNotes(true);
  };

  const handleAddQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;
    const newNote: QuickNote = {
      id: `note-${Date.now()}`,
      text: newNoteText.trim(),
      tag: newNoteTag,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    onUpdateStudy({
      ...study,
      quickNotes: [newNote, ...study.quickNotes]
    });
    setNewNoteText('');
  };

  const deleteQuickNote = (id: string) => {
    onUpdateStudy({
      ...study,
      quickNotes: study.quickNotes.filter(n => n.id !== id)
    });
  };

  const handleAddOutlinePoint = () => {
    const newNumber = (study.outlinePoints.length || 0) + 1;
    const newPoint: OutlinePoint = {
      id: `point-${Date.now()}`,
      number: newNumber,
      title: `Punto ${newNumber}: Nuevo Principio`,
      scriptureRef: '',
      content: 'Escribe aquí la base, explicación y aplicación práctica...'
    };
    onUpdateStudy({
      ...study,
      outlinePoints: [...study.outlinePoints, newPoint]
    });
  };

  const handleUpdatePoint = (pointId: string, updates: Partial<OutlinePoint>) => {
    const updated = study.outlinePoints.map(p => 
      p.id === pointId ? { ...p, ...updates } : p
    );
    onUpdateStudy({ ...study, outlinePoints: updated });
  };

  const handleMovePoint = (idx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= study.outlinePoints.length) return;
    const copy = [...study.outlinePoints];
    const temp = copy[idx];
    copy[idx] = copy[targetIdx];
    copy[targetIdx] = temp;
    const renumbered = copy.map((p, i) => ({ ...p, number: i + 1 }));
    onUpdateStudy({ ...study, outlinePoints: renumbered });
  };

  const handleDeletePoint = (pointId: string) => {
    const filtered = study.outlinePoints
      .filter(p => p.id !== pointId)
      .map((p, idx) => ({ ...p, number: idx + 1 }));
    onUpdateStudy({ ...study, outlinePoints: filtered });
  };

  if (!isOpen) return null;

  const renderCitasBiblicas = () => {
    if (allVerses.length === 0) return null;

    return (
      <div className="sn-tile p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="sn-icon-tile w-6 h-6 rounded-lg">
              <Bookmark size={12} />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--sn-text-strong)]">
              Citas Bíblicas
            </span>
            <span className="sn-live-chip text-[10px] font-bold px-2 py-0.5 tabular-nums">
              {allVerses.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center bg-[var(--sn-surface)] border border-[var(--sn-border)] p-0.5 rounded-full text-xs">
              <button
                type="button"
                onClick={() => handleStepVerse('prev')}
                className="p-1 px-1.5 text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] rounded-full transition-colors active:scale-95"
                title="Cita anterior"
              >
                <ChevronLeft size={13} />
              </button>
              <span className="px-1.5 text-[10px] font-bold text-[var(--sn-text-strong)] font-mono tabular-nums">
                {(currentVerseIdx >= 0 ? currentVerseIdx : 0) + 1}/{allVerses.length}
              </span>
              <button
                type="button"
                onClick={() => handleStepVerse('next')}
                className="p-1 px-1.5 text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] rounded-full transition-colors active:scale-95"
                title="Cita siguiente"
              >
                <ChevronRight size={13} />
              </button>
            </div>

            {onOpenVerseModal && (
              <button
                type="button"
                onClick={onOpenVerseModal}
                className="sn-btn-primary flex items-center gap-1 px-3 py-1.5 text-[11px] whitespace-nowrap"
                title="Añadir nueva cita bíblica"
              >
                <Plus size={12} />
                <span>Cita</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {study.mainVerse?.reference && (
            <button
              type="button"
              onClick={() => setSelectedRefVerse(study.mainVerse)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 whitespace-nowrap border ${
                currentSelectedVerse?.id === study.mainVerse.id
                  ? 'sn-pill-active border-transparent'
                  : 'bg-[var(--sn-surface)] border-[var(--sn-border)] text-[var(--sn-text)] hover:border-[var(--sn-border-strong)]'
              }`}
            >
              <BookOpen size={12} />
              <span>{study.mainVerse.reference}</span>
              <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                currentSelectedVerse?.id === study.mainVerse.id
                  ? 'bg-[#042f2e]/15 text-[#042f2e]'
                  : 'bg-[var(--sn-surface-2)] text-[var(--sn-muted)]'
              }`}>
                Base
              </span>
            </button>
          )}

          {study.relatedVerses.map((v) => {
            const isSelected = currentSelectedVerse?.id === v.id;
            return (
              <div
                key={v.id}
                onClick={() => setSelectedRefVerse(v)}
                className={`group flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap border ${
                  isSelected
                    ? 'sn-pill-active border-transparent'
                    : 'bg-[var(--sn-surface)] border-[var(--sn-border)] text-[var(--sn-text)] hover:border-[var(--sn-border-strong)]'
                }`}
              >
                <BookOpen size={12} className="opacity-75" />
                <span>{v.reference}</span>
                <span className="text-[10px] opacity-65">({v.version})</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteRelatedVerse(v.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded-full hover:bg-black/10 transition-opacity ml-0.5"
                  title="Eliminar cita"
                >
                  <Trash2 size={10} />
                </button>
              </div>
            );
          })}
        </div>

        {currentSelectedVerse && (
          <div className="p-3.5 bg-[var(--sn-surface)] border border-[var(--sn-border)] rounded-[12px] space-y-2 animate-fadeIn">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[var(--sn-text-strong)]">
                  {currentSelectedVerse.reference}
                </span>
                <span className="sn-live-chip text-[10px] px-2 py-0.5 font-bold">
                  {currentSelectedVerse.version}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleInsertVerseIntoNotes(currentSelectedVerse)}
                  className="sn-btn-soft text-[10px] flex items-center gap-1 px-2.5 py-1 rounded-full whitespace-nowrap"
                  title="Pegar esta cita dentro de las notas"
                >
                  <FileText size={10} />
                  <span>Insertar</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyVerse(currentSelectedVerse.text, currentSelectedVerse.id)}
                  className="sn-btn-soft text-[10px] flex items-center gap-1 px-2.5 py-1 rounded-full whitespace-nowrap"
                >
                  {copiedVerseId === currentSelectedVerse.id ? <Check size={10} className="text-[var(--sn-emerald)]" /> : <Copy size={10} />}
                  <span>{copiedVerseId === currentSelectedVerse.id ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </div>

            <p className="text-xs font-serif italic text-[var(--sn-text)] leading-relaxed select-text">
              “{currentSelectedVerse.text}”
            </p>

            {currentSelectedVerse.notes && (
              <p className="text-[11px] text-[var(--sn-muted)] pt-1">
                <span className="font-bold text-[var(--sn-text-strong)]">Nota:</span> {currentSelectedVerse.notes}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className="fixed inset-0 lg:inset-auto lg:static z-[70] lg:z-40 w-full lg:w-[400px] xl:w-[430px] flex-shrink-0 bg-[var(--sn-surface)] lg:border-l border-[var(--sn-border)] flex flex-col h-full min-h-0 select-none font-sans lg:shadow-none animate-sheetUp lg:animate-none overflow-hidden pb-[env(safe-area-inset-bottom,0px)] lg:pb-0">
      
      {/* 1. CABECERA PRINCIPAL */}
      <div className="px-4 sm:px-5 pt-[max(0.85rem,calc(env(safe-area-inset-top,0px)+0.5rem))] lg:pt-4 pb-3 lg:pb-4 flex items-center justify-between gap-3 border-b border-[var(--sn-border)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-[11px] bg-[var(--sn-forest)] text-[var(--sn-forest-ink)] flex items-center justify-center font-bold text-xs flex-shrink-0">
            <FileText size={15} />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-[15px] sm:text-sm text-[var(--sn-text-strong)] leading-tight tracking-[-0.01em] truncate">
              Taller de Estudio y Notas
            </h3>
            <span className="text-[12px] sm:text-[11px] text-[var(--sn-muted)] font-medium block truncate">
              Exégesis, bosquejo y avisos de púlpito
            </span>
          </div>
        </div>

        <button
          onClick={onToggle}
          className="h-9 px-3 rounded-full bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-xs font-semibold text-[var(--sn-text-strong)] inline-flex items-center gap-1 flex-shrink-0"
          title="Ocultar panel lateral"
        >
          <span className="hidden sm:inline">Cerrar</span>
          <X size={15} />
        </button>
      </div>

      {/* 1.5. DOS PESTAÑAS PRINCIPALES: Taller de Estudio y Notas | Calendario (radios concéntricos) */}
      <div className="px-4 pt-3 pb-1.5">
        <div className="grid grid-cols-2 bg-[var(--sn-surface-2)] border border-[var(--sn-border)] p-1 sm:p-0.5 rounded-2xl sm:rounded-xl gap-1 sm:gap-0.5">
          <button
            type="button"
            onClick={() => setPanelMode('taller')}
            className={`h-10 sm:h-8 px-3 rounded-xl sm:rounded-[10px] text-[13px] sm:text-xs font-medium dark:font-[460] transition-all duration-150 ease-out active:scale-[0.97] flex items-center justify-center gap-1.5 whitespace-nowrap ${
              panelMode === 'taller'
                ? 'bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e] font-semibold shadow-xs dark:shadow-none'
                : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
            }`}
          >
            <FileText size={14} className="sm:w-[13px] sm:h-[13px]" />
            <span>Taller y Notas</span>
          </button>
          <button
            type="button"
            onClick={() => setPanelMode('calendario')}
            className={`h-10 sm:h-8 px-3 rounded-xl sm:rounded-[10px] text-[13px] sm:text-xs font-medium dark:font-[460] transition-all duration-150 ease-out active:scale-[0.97] flex items-center justify-center gap-1.5 whitespace-nowrap ${
              panelMode === 'calendario'
                ? 'bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e] font-semibold shadow-xs dark:shadow-none'
                : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
            }`}
          >
            <CalendarIcon size={14} className="sm:w-[13px] sm:h-[13px]" />
            <span>Calendario</span>
            {reminders.filter(r => !r.dismissed && r.date >= todayIso).length > 0 && (
              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                panelMode === 'calendario'
                  ? 'bg-white/25 text-white dark:bg-black/15 dark:text-[#042f2e]'
                  : 'bg-[#fed7aa]/35 text-[#c2410c] dark:bg-[#fed7aa]/20 dark:text-[#fed7aa]'
              }`}>
                {reminders.filter(r => !r.dismissed && r.date >= todayIso).length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* MODO CALENDARIO Y RECORDATORIOS */}
      {panelMode === 'calendario' && (() => {
        const firstDay = new Date(calYear, calMonth, 1);
        const startWeekday = (firstDay.getDay() + 6) % 7;
        const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
        const prevDays = new Date(calYear, calMonth, 0).getDate();
        const cells: { iso: string; day: number; inMonth: boolean }[] = [];
        for (let i = startWeekday - 1; i >= 0; i--) {
          const d = prevDays - i;
          const pm = calMonth === 0 ? 11 : calMonth - 1;
          const py = calMonth === 0 ? calYear - 1 : calYear;
          cells.push({ iso: toIso(py, pm, d), day: d, inMonth: false });
        }
        for (let d = 1; d <= daysInMonth; d++) {
          cells.push({ iso: toIso(calYear, calMonth, d), day: d, inMonth: true });
        }
        const rem = cells.length % 7;
        if (rem !== 0) {
          const nm = calMonth === 11 ? 0 : calMonth + 1;
          const ny = calMonth === 11 ? calYear + 1 : calYear;
          for (let d = 1; d <= 7 - rem; d++) {
            cells.push({ iso: toIso(ny, nm, d), day: d, inMonth: false });
          }
        }
        const monthLabel = new Date(calYear, calMonth, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
        const selectedInfo = getDateInfo(selectedIso);
        const dayRems = reminders.filter(r => r.date === selectedIso);

        return (
          <div className="t-stagger flex-1 overflow-y-auto px-4 py-3 space-y-4 scrollbar-none pb-28 min-h-0">
            {/* Tarjeta del calendario compacto */}
            <div className="sn-tile p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-[var(--sn-text-strong)] capitalize">
                  {monthLabel}
                </h4>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (calMonth === 0) { setCalMonth(11); setCalYear(y => y - 1); }
                      else setCalMonth(m => m - 1);
                    }}
                    className="sn-circle-btn w-7 h-7"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (calMonth === 11) { setCalMonth(0); setCalYear(y => y + 1); }
                      else setCalMonth(m => m + 1);
                    }}
                    className="sn-circle-btn w-7 h-7"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center">
                {WEEKDAYS_SHORT.map(w => (
                  <div key={w} className="text-[10px] font-bold text-[var(--sn-muted)] py-0.5">{w}</div>
                ))}
                {cells.map(c => {
                  const isSel = c.iso === selectedIso;
                  const isStudyDay = c.iso === study.date;
                  const isToday = c.iso === todayIso;
                  const hasRem = reminders.some(r => r.date === c.iso && !r.dismissed);
                  return (
                    <button
                      key={c.iso}
                      type="button"
                      onClick={() => setSelectedIso(c.iso)}
                      className={`relative h-8 rounded-lg text-[11px] font-bold transition-all ${
                        isSel
                          ? 'bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e]'
                          : isStudyDay
                          ? 'bg-[#fed7aa]/40 text-[#431407] dark:bg-[#fed7aa]/20 dark:text-[#fed7aa]'
                          : isToday
                          ? 'bg-[var(--sn-surface)] border border-[var(--sn-forest)]/40 text-[var(--sn-text-strong)]'
                          : 'hover:bg-[var(--sn-surface)] text-[var(--sn-text)]'
                      } ${!c.inMonth ? 'opacity-35' : ''}`}
                    >
                      {c.day}
                      {hasRem && (
                        <span className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${
                          isSel ? 'bg-[#fed7aa]' : 'bg-[#ea580c] dark:bg-[#fed7aa]'
                        }`} />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--sn-border)]">
                <span className="text-[11px] text-[var(--sn-muted)] truncate">
                  {selectedInfo.long}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateStudy({ ...study, date: selectedIso })}
                  className="sn-btn-primary px-2.5 py-1 text-[10px] whitespace-nowrap"
                >
                  {study.date === selectedIso ? 'Fecha asignada' : 'Asignar a prédica'}
                </button>
              </div>
            </div>

            {/* Notificaciones del navegador */}
            {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
              <button
                type="button"
                onClick={requestNotifs}
                className="w-full sn-tile p-3 flex items-center justify-between gap-2 hover:border-[#ea580c]/50 transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--sn-text-strong)]">
                  <BellRing size={14} className="text-[#ea580c] dark:text-[#fed7aa]" />
                  <span>Activar notificaciones del navegador</span>
                </div>
                <ChevronRight size={14} className="text-[var(--sn-muted)]" />
              </button>
            )}

            {/* Crear recordatorio */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const next: PanelReminder = {
                  id: `rem-${Date.now()}`,
                  date: selectedIso,
                  daysBefore: remDaysBefore,
                  note: remNote.trim() || study.title,
                };
                saveReminders([next, ...reminders]);
                setRemNote('');
              }}
              className="sn-tile p-3.5 space-y-2.5"
            >
              <span className="sn-eyebrow block">Nuevo recordatorio · {selectedIso}</span>
              <input
                type="text"
                value={remNote}
                onChange={e => setRemNote(e.target.value)}
                placeholder={`Ej. Repasar «${study.title}»`}
                className="sn-input w-full px-3 py-2 text-xs"
              />
              <div className="flex items-center gap-2">
                <select
                  value={remDaysBefore}
                  onChange={e => setRemDaysBefore(Number(e.target.value))}
                  className="sn-input flex-1 px-2.5 py-2 text-xs"
                >
                  {LEAD_OPTS.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <button type="submit" className="sn-btn-primary px-3.5 py-2 text-xs whitespace-nowrap">
                  <Plus size={12} className="inline mr-1" />
                  Guardar
                </button>
              </div>
            </form>

            {/* Recordatorios del día y próximos */}
            <div className="space-y-2">
              <span className="sn-eyebrow block">
                Recordatorios ({dayRems.length > 0 ? `${dayRems.length} este día` : `${reminders.length} total`})
              </span>
              {(dayRems.length > 0 ? dayRems : reminders.slice(0, 8)).length === 0 ? (
                <div className="sn-tile p-4 text-center text-xs text-[var(--sn-muted)]">
                  Aún no hay recordatorios guardados.
                </div>
              ) : (
                (dayRems.length > 0 ? dayRems : reminders.slice(0, 8)).map(rem => (
                  <div key={rem.id} className="sn-tile p-3 flex items-start justify-between gap-2">
                    <div className={`min-w-0 ${rem.dismissed ? 'opacity-50 line-through' : ''}`}>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--sn-text-strong)] truncate">
                        <Bell size={11} className="text-[#ea580c] dark:text-[#fed7aa] flex-shrink-0" />
                        <span className="truncate">{rem.note}</span>
                      </div>
                      <p className="text-[10px] text-[var(--sn-muted)] mt-0.5">
                        {rem.date} · {LEAD_OPTS.find(o => o.value === rem.daysBefore)?.label || `${rem.daysBefore} días antes`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => saveReminders(reminders.map(r => r.id === rem.id ? { ...r, dismissed: !r.dismissed } : r))}
                        className="p-1.5 rounded-lg text-[#0d9488] hover:bg-black/5 dark:hover:bg-white/10"
                        title="Marcar listo"
                      >
                        <Check size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => saveReminders(reminders.filter(r => r.id !== rem.id))}
                        className="p-1.5 rounded-lg text-[var(--sn-muted)] hover:text-red-500 hover:bg-red-500/10"
                        title="Eliminar"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })()}

      {/* 2. PESTAÑAS SUPERIORES COMPACTAS (Segmented Control iOS) */}
      {panelMode === 'taller' && (
      <div className="px-4 pt-2 pb-2">
        <div className="grid grid-cols-3 bg-[var(--sn-surface-2)] border border-[var(--sn-border)] p-1 rounded-full gap-1">
          <button
            onClick={() => setActiveTab('notas')}
            className={`py-2 sm:py-1.5 px-2 rounded-full text-[11.5px] sm:text-xs font-semibold transition-all flex items-center justify-center gap-1 whitespace-nowrap ${
              activeTab === 'notas'
                ? 'sn-pill-active'
                : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
            }`}
          >
            <FileText size={13} className="flex-shrink-0" />
            <span>Exégesis</span>
          </button>

          <button
            onClick={() => setActiveTab('bosquejo')}
            className={`py-2 sm:py-1.5 px-2 rounded-full text-[11.5px] sm:text-xs font-semibold transition-all flex items-center justify-center gap-1 whitespace-nowrap tabular-nums ${
              activeTab === 'bosquejo'
                ? 'sn-pill-active'
                : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
            }`}
          >
            <ListOrdered size={13} className="flex-shrink-0" />
            <span>Bosquejo ({study.outlinePoints.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('avisos')}
            className={`py-2 sm:py-1.5 px-2 rounded-full text-[11.5px] sm:text-xs font-semibold transition-all flex items-center justify-center gap-1 whitespace-nowrap tabular-nums ${
              activeTab === 'avisos'
                ? 'sn-pill-active'
                : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
            }`}
          >
            <StickyNote size={13} className="flex-shrink-0" />
            <span>Avisos ({study.quickNotes.filter(n => !n.isArchived).length})</span>
          </button>
        </div>
      </div>
      )}

      {/* 3. CONTENIDO SEGÚN PESTAÑA */}
      {panelMode === 'taller' && (
      <div className="t-stagger flex-1 overflow-y-auto px-4 py-3 space-y-4 scrollbar-none pb-28 min-h-0">
        
        {/* PESTAÑA 1: NOTAS EXEGÉTICAS */}
        {activeTab === 'notas' && (
          <div className="space-y-4">
            {renderCitasBiblicas()}

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="sn-eyebrow">
                  Apuntes Teológicos
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleInsertLexicon('Griego')}
                    className="sn-btn-soft px-2.5 py-1 rounded-full text-[11px] flex items-center gap-1 whitespace-nowrap"
                  >
                    <BookA size={11} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
                    <span>+ Griego</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleInsertLexicon('Hebreo')}
                    className="sn-btn-soft px-2.5 py-1 rounded-full text-[11px] flex items-center gap-1 whitespace-nowrap"
                  >
                    <BookA size={11} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
                    <span>+ Hebreo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleInsertBlock('ilustracion')}
                    className="sn-btn-soft px-2.5 py-1 rounded-full text-[11px] flex items-center gap-1 whitespace-nowrap"
                    title="Insertar bloque de ilustración"
                  >
                    <Lightbulb size={11} className="text-[var(--sn-amber)]" />
                    <span>+ Ilustración</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleInsertBlock('aplicacion')}
                    className="sn-btn-soft px-2.5 py-1 rounded-full text-[11px] flex items-center gap-1 whitespace-nowrap"
                    title="Insertar bloque de aplicación práctica"
                  >
                    <Target size={11} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
                    <span>+ Aplicación</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsEditingNotes(!isEditingNotes)}
                    className="sn-btn-primary px-3 py-1 text-[11px] flex items-center gap-1 whitespace-nowrap"
                  >
                    {isEditingNotes ? (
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

              {isEditingNotes ? (
                <SmartNotesEditor
                  study={study}
                  value={study.detailedNotes}
                  onChange={(next) => onUpdateStudy({ ...study, detailedNotes: next })}
                  rows={12}
                  autoFocus
                />
              ) : (
                <div 
                  onClick={() => setIsEditingNotes(true)}
                  className="sn-tile w-full p-4 cursor-text min-h-[220px] hover:border-[var(--sn-border-strong)] transition-colors"
                >
                  {study.detailedNotes?.trim() ? (
                    <div className="text-xs sm:text-sm font-sans leading-relaxed text-[var(--sn-text)] select-text">
                      <MarkdownRenderer content={study.detailedNotes} />
                    </div>
                  ) : (
                    <div className="py-10 text-center text-xs text-[var(--sn-muted)] space-y-2">
                      <p>No hay notas exegéticas escritas aún.</p>
                      <span className="inline-block text-[var(--sn-text-strong)] font-semibold">
                        Toca aquí o usa los botones superiores para añadir términos en Griego o notas
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PESTAÑA 2: BOSQUEJO HOMILÉTICO */}
        {activeTab === 'bosquejo' && (
          <div className="space-y-4">
            {renderCitasBiblicas()}

            <div className="flex items-center justify-between px-1 pt-1">
              <span className="sn-eyebrow tabular-nums">
                Puntos del Bosquejo ({study.outlinePoints.length})
              </span>
              <button
                type="button"
                onClick={handleAddOutlinePoint}
                className="sn-btn-primary flex items-center gap-1.5 px-3.5 py-1.5 text-xs whitespace-nowrap"
              >
                <Plus size={13} />
                <span>Añadir Punto</span>
              </button>
            </div>

            <div className="space-y-3">
              {study.outlinePoints.map((point, idx) => (
                <div
                  key={point.id}
                  className="sn-tile p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 flex-1">
                      <span className="w-6 h-6 rounded-[8px] bg-[var(--sn-forest)] text-[var(--sn-forest-ink)] font-bold text-xs flex items-center justify-center flex-shrink-0 tabular-nums">
                        {point.number}
                      </span>
                      <input
                        type="text"
                        value={point.title}
                        onChange={(e) => handleUpdatePoint(point.id, { title: e.target.value })}
                        placeholder="Título del punto..."
                        className="w-full font-bold text-xs sm:text-sm bg-transparent outline-none text-[var(--sn-text-strong)]"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMovePoint(idx, 'up')}
                        className="p-1 text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] disabled:opacity-25 rounded-lg"
                        title="Subir punto"
                      >
                        <ChevronUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === study.outlinePoints.length - 1}
                        onClick={() => handleMovePoint(idx, 'down')}
                        className="p-1 text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] disabled:opacity-25 rounded-lg"
                        title="Bajar punto"
                      >
                        <ChevronDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePoint(point.id)}
                        className="p-1 text-[var(--sn-muted)] hover:text-[var(--sn-coral)] rounded-lg"
                        title="Eliminar punto"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={point.scriptureRef || ''}
                    onChange={(e) => handleUpdatePoint(point.id, { scriptureRef: e.target.value })}
                    placeholder="Cita bíblica de respaldo (ej. Juan 3:16)..."
                    className="w-full text-xs font-mono bg-[var(--sn-surface)] border border-[var(--sn-border)] focus:border-[var(--sn-emerald)] px-3 py-1.5 rounded-[10px] text-[var(--sn-text)] outline-none transition-colors"
                  />

                  <textarea
                    value={point.content}
                    onChange={(e) => handleUpdatePoint(point.id, { content: e.target.value })}
                    rows={3}
                    className="w-full text-xs leading-relaxed bg-[var(--sn-surface)] border border-[var(--sn-border)] focus:border-[var(--sn-emerald)] p-3 rounded-[10px] text-[var(--sn-text)] outline-none resize-y transition-colors"
                    placeholder="Contenido, explicación y aplicación..."
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PESTAÑA 3: AVISOS Y RECORDATORIOS DE PÚLPITO */}
        {activeTab === 'avisos' && (
          <div className="space-y-4">
            <form onSubmit={handleAddQuickNote} className="sn-tile p-4 space-y-3">
              <input
                type="text"
                placeholder="Escribe un recordatorio o pausa (ej. Hacer llamado al final)..."
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
                className="w-full text-xs p-3 bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] rounded-[12px] text-[var(--sn-text-strong)] outline-none transition-colors"
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 scrollbar-none">
                  {availableTags.map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setNewNoteTag(tag)}
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full transition-all whitespace-nowrap border ${
                        newNoteTag === tag
                          ? 'sn-pill-active border-transparent'
                          : 'bg-[var(--sn-surface)] border-[var(--sn-border)] text-[var(--sn-muted)]'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  className="sn-btn-primary px-4 py-1.5 text-xs whitespace-nowrap"
                >
                  Añadir
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {study.quickNotes.map(n => (
                <div
                  key={n.id}
                  className="sn-tile p-3.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="sn-live-chip text-[9px] font-bold uppercase px-2.5 py-1 whitespace-nowrap">
                      {n.tag || 'Nota'}
                    </span>
                    <span className="text-xs text-[var(--sn-text-strong)] truncate font-medium">
                      {n.text}
                    </span>
                  </div>
                  <button
                    onClick={() => deleteQuickNote(n.id)}
                    className="p-1.5 text-[var(--sn-muted)] hover:text-[var(--sn-coral)] rounded-lg"
                    title="Eliminar aviso"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
      )}
    </aside>
  );
};

export default RightNotesPanel;

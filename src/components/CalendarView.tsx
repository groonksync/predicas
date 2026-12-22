import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Bell,
  BellRing,
  BookOpen,
  Maximize2,
  Trash2,
  MapPin,
  Check,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { Study, Topic } from '../types';
import { getDateInfo } from '../utils/dateInfo';
import { SermonReminder } from './DashboardView';

interface CalendarViewProps {
  topics: Topic[];
  studiesMap: Record<string, Study[]>;
  reminders: SermonReminder[];
  onAddReminder: (reminder: SermonReminder) => void;
  onDeleteReminder: (id: string) => void;
  onToggleDismissReminder: (id: string) => void;
  onOpenStudy: (topicId: string, studyId: string) => void;
  onEnterPulpit: (topicId: string, studyId: string) => void;
  onCreateStudyForDate: (isoDate: string) => void;
  onAssignStudyDate: (topicId: string, studyId: string, isoDate: string) => void;
}

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

const LEAD_OPTIONS = [
  { value: 0, label: 'El mismo día' },
  { value: 1, label: '1 día antes' },
  { value: 3, label: '3 días antes' },
  { value: 7, label: '1 semana antes' },
  { value: 14, label: '2 semanas antes' },
];

const toIso = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export const CalendarView: React.FC<CalendarViewProps> = ({
  topics,
  studiesMap,
  reminders,
  onAddReminder,
  onDeleteReminder,
  onToggleDismissReminder,
  onOpenStudy,
  onEnterPulpit,
  onCreateStudyForDate,
  onAssignStudyDate,
}) => {
  const now = new Date();
  const todayIso = toIso(now.getFullYear(), now.getMonth(), now.getDate());

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedIso, setSelectedIso] = useState(todayIso);

  const [notifPermission, setNotifPermission] = useState<string>(
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  // Form state for adding a reminder on the selected day
  const [showRemForm, setShowRemForm] = useState(false);
  const [remStudyId, setRemStudyId] = useState('');
  const [remDaysBefore, setRemDaysBefore] = useState(1);
  const [remLocation, setRemLocation] = useState('');
  const [remNote, setRemNote] = useState('');

  const allStudies = useMemo(() => {
    const out: { study: Study; topicName: string; topicId: string }[] = [];
    topics.forEach(t => {
      (studiesMap[t.id] || []).forEach(s => {
        out.push({ study: s, topicName: t.name, topicId: t.id });
      });
    });
    return out;
  }, [topics, studiesMap]);

  const monthTitle = useMemo(() => {
    const dt = new Date(viewYear, viewMonth, 1);
    const s = dt.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }, [viewYear, viewMonth]);

  // Build calendar cells (Monday-first)
  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // 0 = Monday
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list: { iso: string; day: number; inMonth: boolean }[] = [];

    // Previous month padding
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const pm = viewMonth === 0 ? 11 : viewMonth - 1;
      const py = viewMonth === 0 ? viewYear - 1 : viewYear;
      list.push({ iso: toIso(py, pm, d), day: d, inMonth: false });
    }

    // Current month
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({ iso: toIso(viewYear, viewMonth, d), day: d, inMonth: true });
    }

    // Next month padding to complete 6 rows or full week
    const remainder = list.length % 7;
    if (remainder !== 0) {
      const need = 7 - remainder;
      const nm = viewMonth === 11 ? 0 : viewMonth + 1;
      const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
      for (let d = 1; d <= need; d++) {
        list.push({ iso: toIso(ny, nm, d), day: d, inMonth: false });
      }
    }
    return list;
  }, [viewYear, viewMonth]);

  const studiesByDate = useMemo(() => {
    const map: Record<string, { study: Study; topicName: string; topicId: string }[]> = {};
    allStudies.forEach(item => {
      if (!item.study.date) return;
      if (!map[item.study.date]) map[item.study.date] = [];
      map[item.study.date].push(item);
    });
    return map;
  }, [allStudies]);

  const remindersByDate = useMemo(() => {
    const map: Record<string, SermonReminder[]> = {};
    reminders.forEach(r => {
      if (!map[r.date]) map[r.date] = [];
      map[r.date].push(r);
    });
    return map;
  }, [reminders]);

  const selectedStudies = studiesByDate[selectedIso] || [];
  const selectedReminders = remindersByDate[selectedIso] || [];
  const selectedDateInfo = getDateInfo(selectedIso);

  const upcomingReminders = useMemo(() => {
    return [...reminders]
      .filter(r => !r.dismissed && r.date >= todayIso)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [reminders, todayIso]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedIso(todayIso);
  };

  const requestBrowserNotifications = async () => {
    if (!('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
      if (perm === 'granted') {
        new Notification('Recordatorios de Prédicas activados', {
          body: 'Te avisaremos cuando se acerque una fecha de predicación.',
        });
      }
    } catch {
      // Ignore permission errors
    }
  };

  const handleSaveReminder = (e: React.FormEvent) => {
    e.preventDefault();
    const matched = allStudies.find(x => x.study.id === remStudyId);
    const newRem: SermonReminder = {
      id: `rem-${Date.now()}`,
      studyId: matched?.study.id || '',
      topicId: matched?.topicId || '',
      date: selectedIso,
      daysBefore: remDaysBefore,
      location: remLocation.trim() || undefined,
      note: remNote.trim() || (matched ? matched.study.title : 'Prédica programada'),
    };
    onAddReminder(newRem);
    if (matched) {
      onAssignStudyDate(matched.topicId, matched.study.id, selectedIso);
    }
    setRemStudyId('');
    setRemLocation('');
    setRemNote('');
    setRemDaysBefore(1);
    setShowRemForm(false);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--sn-bg)] pb-28 md:pb-12">
      <div className="max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5 animate-fadeIn">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="sn-eyebrow">Agenda y Recordatorios</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--sn-text-strong)]">
              Calendario de Prédicas
            </h1>
            <p className="text-xs sm:text-sm text-[var(--sn-muted)]">
              Organiza tus fechas de predicación y recibe recordatorios anticipados.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={requestBrowserNotifications}
                className="sn-btn-sec px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <BellRing size={14} className="text-[#1ea952] dark:text-[#a5ec6d]" />
                <span>Activar alertas</span>
              </button>
            )}
            {notifPermission === 'granted' && (
              <span className="sn-live-chip px-3 py-1.5 text-[11px] font-bold inline-flex items-center gap-1.5">
                <Bell size={12} />
                Alertas activas
              </span>
            )}
            <button
              type="button"
              onClick={() => onCreateStudyForDate(selectedIso)}
              className="sn-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <Plus size={15} />
              <span>Agendar prédica</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Calendario Mensual */}
          <div className="lg:col-span-8 sn-card p-4 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="sn-icon-tile w-9 h-9">
                  <CalendarIcon size={17} />
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold text-[var(--sn-text-strong)]">
                  {monthTitle}
                </h2>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={goToday}
                  className="sn-btn-sec px-3 py-1.5 text-xs"
                >
                  Hoy
                </button>
                <button
                  type="button"
                  onClick={goPrevMonth}
                  className="sn-circle-btn w-8 h-8"
                  aria-label="Mes anterior"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={goNextMonth}
                  className="sn-circle-btn w-8 h-8"
                  aria-label="Mes siguiente"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {/* Días de semana */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {WEEKDAYS.map(w => (
                <div
                  key={w}
                  className="text-center text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[var(--sn-muted)] py-1"
                >
                  {w}
                </div>
              ))}
            </div>

            {/* Cuadrícula de días */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {cells.map(cell => {
                const isToday = cell.iso === todayIso;
                const isSelected = cell.iso === selectedIso;
                const dayStudies = studiesByDate[cell.iso] || [];
                const dayRems = (remindersByDate[cell.iso] || []).filter(r => !r.dismissed);
                const hasItems = dayStudies.length > 0 || dayRems.length > 0;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedIso(cell.iso)}
                    className={`min-h-[60px] sm:min-h-[84px] p-1.5 sm:p-2 rounded-2xl border text-left flex flex-col justify-between transition-all active:scale-[0.98] ${
                      isSelected
                        ? 'bg-[#a5ec6d]/22 border-[#1ea952] dark:border-[#a5ec6d]'
                        : isToday
                        ? 'bg-[var(--sn-surface-2)] border-[var(--sn-forest)]/40 dark:border-[#a5ec6d]/40'
                        : 'bg-[var(--sn-surface-2)]/50 border-[var(--sn-border)] hover:border-[var(--sn-border-strong)]'
                    } ${!cell.inMonth ? 'opacity-40' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center tabular-nums ${
                          isToday
                            ? 'bg-[#163a1c] text-white dark:bg-[#a5ec6d] dark:text-[#0d2210]'
                            : 'text-[var(--sn-text-strong)]'
                        }`}
                      >
                        {cell.day}
                      </span>
                      {hasItems && (
                        <span className="w-2 h-2 rounded-full bg-[#1ea952] dark:bg-[#a5ec6d] flex-shrink-0" />
                      )}
                    </div>

                    <div className="space-y-0.5 mt-1 overflow-hidden">
                      {dayStudies.slice(0, 2).map(item => (
                        <div
                          key={item.study.id}
                          className="hidden sm:block text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#163a1c] text-white dark:bg-[#a5ec6d] dark:text-[#0d2210] truncate"
                        >
                          {item.study.title}
                        </div>
                      ))}
                      {dayRems.slice(0, dayStudies.length > 0 ? 1 : 2).map(rem => (
                        <div
                          key={rem.id}
                          className="hidden sm:flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#1ea952]/18 text-[#163a1c] dark:text-[#a5ec6d] truncate"
                        >
                          <Bell size={8} className="flex-shrink-0" />
                          <span className="truncate">{rem.note || 'Recordatorio'}</span>
                        </div>
                      ))}
                      {hasItems && (
                        <div className="sm:hidden text-[9px] font-bold text-[#1ea952] dark:text-[#a5ec6d] truncate">
                          {dayStudies.length + dayRems.length} evt
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Panel lateral: Detalle del día seleccionado + Próximos recordatorios */}
          <div className="lg:col-span-4 space-y-5">
            {/* Día seleccionado */}
            <div className="sn-card p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="sn-eyebrow">{selectedDateInfo.weekday || 'Fecha'}</p>
                  <h3 className="text-lg font-extrabold text-[var(--sn-text-strong)]">
                    {selectedDateInfo.long}
                  </h3>
                  <p className="text-xs text-[var(--sn-muted)] mt-0.5">
                    {selectedDateInfo.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRemForm(v => !v)}
                  className="sn-btn-sec px-3 py-1.5 text-[11px] inline-flex items-center gap-1 flex-shrink-0"
                >
                  <Bell size={12} />
                  <span>Recordar</span>
                </button>
              </div>

              {/* Formulario rápido de recordatorio */}
              {showRemForm && (
                <form
                  onSubmit={handleSaveReminder}
                  className="sn-tile p-4 space-y-3 animate-fadeIn"
                >
                  <p className="text-xs font-bold text-[var(--sn-text-strong)]">
                    Nuevo recordatorio para este día
                  </p>
                  <div className="space-y-1">
                    <label className="sn-eyebrow block">Prédica vinculada (opcional)</label>
                    <select
                      value={remStudyId}
                      onChange={e => setRemStudyId(e.target.value)}
                      className="sn-input w-full px-3 py-2 text-xs"
                    >
                      <option value="">— Solo recordatorio de fecha —</option>
                      {allStudies.map(({ study, topicName }) => (
                        <option key={study.id} value={study.id}>
                          {study.title} ({topicName})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="sn-eyebrow block">Nota / Título</label>
                    <input
                      type="text"
                      value={remNote}
                      onChange={e => setRemNote(e.target.value)}
                      placeholder="Ej. Predicar sobre la gratitud"
                      className="sn-input w-full px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="sn-eyebrow block">Avisar</label>
                      <select
                        value={remDaysBefore}
                        onChange={e => setRemDaysBefore(Number(e.target.value))}
                        className="sn-input w-full px-2.5 py-2 text-xs"
                      >
                        {LEAD_OPTIONS.map(o => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="sn-eyebrow block">Lugar / Servicio</label>
                      <input
                        type="text"
                        value={remLocation}
                        onChange={e => setRemLocation(e.target.value)}
                        placeholder="Ej. Culto central"
                        className="sn-input w-full px-2.5 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowRemForm(false)}
                      className="sn-btn-sec px-3 py-1.5 text-xs"
                    >
                      Cancelar
                    </button>
                    <button type="submit" className="sn-btn-primary px-3.5 py-1.5 text-xs">
                      Guardar aviso
                    </button>
                  </div>
                </form>
              )}

              {/* Prédicas de este día */}
              <div className="space-y-2.5">
                {selectedStudies.map(({ study, topicId, topicName }) => (
                  <div key={study.id} className="sn-tile p-3.5 space-y-2.5">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#1ea952] dark:text-[#a5ec6d]">
                        {topicName}
                      </span>
                      <h4 className="text-sm font-bold text-[var(--sn-text-strong)]">
                        {study.title}
                      </h4>
                      <p className="text-xs text-[var(--sn-muted)] flex items-center gap-1.5">
                        <BookOpen size={12} />
                        {study.mainVerse?.reference || 'Sin pasaje central'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenStudy(topicId, study.id)}
                        className="sn-btn-sec flex-1 py-1.5 text-[11px] inline-flex items-center justify-center gap-1"
                      >
                        <span>Abrir</span>
                        <ArrowRight size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEnterPulpit(topicId, study.id)}
                        className="sn-btn-primary flex-1 py-1.5 text-[11px] inline-flex items-center justify-center gap-1"
                      >
                        <Maximize2 size={11} />
                        <span>Púlpito</span>
                      </button>
                    </div>
                  </div>
                ))}

                {selectedReminders.map(rem => (
                  <div
                    key={rem.id}
                    className={`sn-tile p-3.5 flex items-start justify-between gap-2 ${
                      rem.dismissed ? 'opacity-50' : ''
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Bell size={12} className="text-[#1ea952] dark:text-[#a5ec6d] flex-shrink-0" />
                        <span className="text-xs font-bold text-[var(--sn-text-strong)] truncate">
                          {rem.note || 'Recordatorio de prédica'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--sn-muted)] flex items-center gap-1.5 flex-wrap">
                        <Clock size={11} />
                        {LEAD_OPTIONS.find(o => o.value === rem.daysBefore)?.label || `${rem.daysBefore} días antes`}
                        {rem.location && (
                          <>
                            <span>·</span>
                            <MapPin size={11} />
                            <span>{rem.location}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleDismissReminder(rem.id)}
                        className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[#1ea952]"
                        title={rem.dismissed ? 'Reactivar' : 'Marcar listo'}
                      >
                        <Check size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteReminder(rem.id)}
                        className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--sn-muted)] hover:text-red-500"
                        title="Eliminar recordatorio"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}

                {selectedStudies.length === 0 && selectedReminders.length === 0 && (
                  <div className="sn-tile p-5 text-center space-y-2.5">
                    <p className="text-xs text-[var(--sn-muted)]">
                      No hay prédicas ni recordatorios para este día.
                    </p>
                    <button
                      type="button"
                      onClick={() => onCreateStudyForDate(selectedIso)}
                      className="sn-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
                    >
                      <Plus size={13} />
                      <span>Agendar aquí</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Próximos recordatorios */}
            <div className="sn-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[var(--sn-text-strong)]">
                  Próximos avisos
                </h4>
                <span className="sn-live-chip px-2 py-0.5 text-[10px] font-bold">
                  {upcomingReminders.length}
                </span>
              </div>
              {upcomingReminders.length === 0 ? (
                <p className="text-xs text-[var(--sn-muted)]">
                  Agrega recordatorios para no perder ninguna fecha de predicación.
                </p>
              ) : (
                <div className="space-y-2">
                  {upcomingReminders.slice(0, 5).map(rem => {
                    const info = getDateInfo(rem.date);
                    return (
                      <button
                        key={rem.id}
                        type="button"
                        onClick={() => setSelectedIso(rem.date)}
                        className="w-full sn-tile p-3 text-left flex items-center justify-between gap-2 hover:border-[#1ea952]/50 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[var(--sn-text-strong)] truncate">
                            {rem.note || 'Recordatorio'}
                          </p>
                          <p className="text-[10px] text-[var(--sn-muted)] truncate">
                            {info.long} · {info.message}
                          </p>
                        </div>
                        <ChevronRight size={14} className="text-[var(--sn-dim)] flex-shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarView;

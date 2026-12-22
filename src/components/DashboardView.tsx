import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Sparkles,
  Plus,
  Maximize2,
  Bell,
  CheckCircle2,
  Clock,
  Bookmark,
  FolderOpen,
  ArrowRight,
  ListOrdered,
  Printer,
  TrendingUp,
} from 'lucide-react';
import { Study, Topic } from '../types';
import { getDateInfo } from '../utils/dateInfo';
import { GoogleUserProfile, GoogleAvatarBadge } from './GoogleProfileModal';

export interface SermonReminder {
  id: string;
  studyId: string;
  topicId: string;
  date: string; // YYYY-MM-DD
  daysBefore: number; // 0, 1, 3, 7, 14
  note?: string;
  location?: string;
  dismissed?: boolean;
}

interface DashboardViewProps {
  topics: Topic[];
  studiesMap: Record<string, Study[]>;
  profile: GoogleUserProfile | null;
  reminders: SermonReminder[];
  onOpenStudy: (topicId: string, studyId: string) => void;
  onEnterPulpit: (topicId: string, studyId: string) => void;
  onCreateStudy: () => void;
  onGoToCalendar: () => void;
  onGoToAI: () => void;
  onOpenProfile: () => void;
  onOpenPrint?: () => void;
  onLoadSample?: () => void;
}

const CHART_COLORS = [
  '#1ea952',
  '#a5ec6d',
  '#163a1c',
  '#4ade80',
  '#65a30d',
  '#0f766e',
  '#84cc16',
];

const getStudyReadiness = (s: Study): number => {
  let score = 0;
  if (s.title?.trim()) score += 15;
  if (s.mainVerse?.reference?.trim()) score += 25;
  if (s.relatedVerses.length > 0) score += 15;
  if (s.outlinePoints.length >= 3) score += 25;
  else if (s.outlinePoints.length > 0) score += 12;
  if (s.detailedNotes?.trim()) score += 20;
  return Math.min(100, score);
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  topics,
  studiesMap,
  profile,
  reminders,
  onOpenStudy,
  onEnterPulpit,
  onCreateStudy,
  onGoToCalendar,
  onGoToAI,
  onOpenProfile,
  onOpenPrint,
  onLoadSample,
}) => {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const [hoveredTopicIdx, setHoveredTopicIdx] = useState<number | null>(null);

  const allStudies = useMemo(() => {
    const list: { study: Study; topicName: string; topicId: string }[] = [];
    topics.forEach(t => {
      (studiesMap[t.id] || []).forEach(s => {
        list.push({ study: s, topicName: t.name, topicId: t.id });
      });
    });
    return list;
  }, [topics, studiesMap]);

  const activeStudies = useMemo(
    () => allStudies.filter(x => !x.study.isArchived),
    [allStudies]
  );

  const archivedCount = allStudies.length - activeStudies.length;

  const totalVerses = useMemo(
    () =>
      allStudies.reduce((acc, { study }) => {
        return acc + (study.mainVerse?.reference ? 1 : 0) + study.relatedVerses.length;
      }, 0),
    [allStudies]
  );

  const upcomingStudies = useMemo(() => {
    return activeStudies
      .filter(({ study }) => {
        const info = getDateInfo(study.date);
        return info.tone === 'hoy' || info.tone === 'proxima' || info.tone === 'futura';
      })
      .sort((a, b) => (a.study.date || '').localeCompare(b.study.date || ''));
  }, [activeStudies]);

  const heroEntry = upcomingStudies[0] || activeStudies[0] || null;
  const heroInfo = heroEntry ? getDateInfo(heroEntry.study.date) : null;
  const heroReadiness = heroEntry ? getStudyReadiness(heroEntry.study) : 0;

  const avgReadiness = useMemo(() => {
    if (activeStudies.length === 0) return 0;
    const sum = activeStudies.reduce((acc, { study }) => acc + getStudyReadiness(study), 0);
    return Math.round(sum / activeStudies.length);
  }, [activeStudies]);

  // Alertas activas (recordatorios cuyo día de aviso ya llegó o están próximos)
  const activeAlerts = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return reminders.filter(r => {
      if (r.dismissed || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) return false;
      const [y, m, d] = r.date.split('-').map(Number);
      const target = new Date(y, m - 1, d).getTime();
      const diffDays = Math.round((target - today) / 86400000);
      return diffDays >= 0 && diffDays <= Math.max(r.daysBefore, 7);
    });
  }, [reminders]);

  // Gráfico de barras: últimos 4 meses + mes actual + próximos 3 meses
  const monthlyData = useMemo(() => {
    const now = new Date();
    const buckets: { key: string; label: string; count: number; isCurrent: boolean }[] = [];
    for (let offset = -4; offset <= 3; offset++) {
      const dt = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = dt.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '');
      buckets.push({
        key,
        label: label.charAt(0).toUpperCase() + label.slice(1),
        count: 0,
        isCurrent: offset === 0,
      });
    }
    allStudies.forEach(({ study }) => {
      if (!study.date || study.date.length < 7) return;
      const ym = study.date.slice(0, 7);
      const found = buckets.find(b => b.key === ym);
      if (found) found.count += 1;
    });
    return buckets;
  }, [allStudies]);

  const maxMonthlyCount = Math.max(1, ...monthlyData.map(d => d.count));

  // Gráfico Donut: distribución por categoría
  const topicDistribution = useMemo(() => {
    const rows = topics
      .map((t, i) => ({
        id: t.id,
        name: t.name,
        count: (studiesMap[t.id] || []).length,
        color: CHART_COLORS[i % CHART_COLORS.length],
      }))
      .filter(r => r.count > 0);
    const total = rows.reduce((a, b) => a + b.count, 0);
    return { rows, total };
  }, [topics, studiesMap]);

  // Cálculo de segmentos SVG para el Donut
  const donutSegments = useMemo(() => {
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;
    return topicDistribution.rows.map(row => {
      const pct = topicDistribution.total > 0 ? row.count / topicDistribution.total : 0;
      const dash = pct * circumference;
      const offset = -cumulative * circumference;
      cumulative += pct;
      return { ...row, pct: Math.round(pct * 100), dash, offset, circumference };
    });
  }, [topicDistribution]);

  const firstName = profile?.name ? profile.name.split(' ')[0] : 'Estudio';

  const todayFormatted = new Date().toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--sn-bg)] pb-28 md:pb-12">
      <div className="max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5 sm:space-y-6 animate-fadeIn">
        {/* Cabecera del Panel */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={onOpenProfile}
              className="flex-shrink-0 transition-transform active:scale-95"
              title={profile ? `Conectado como ${profile.email}` : 'Conectar cuenta Gmail'}
            >
              <GoogleAvatarBadge profile={profile} size="lg" />
            </button>
            <div className="min-w-0">
              <p className="sn-eyebrow">
                {todayFormatted.charAt(0).toUpperCase() + todayFormatted.slice(1)}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--sn-text-strong)] truncate">
                {profile ? `¡Hola, ${firstName}!` : 'Panel de Prédicas'}
              </h1>
              <p className="text-xs sm:text-sm text-[var(--sn-muted)] truncate">
                {profile
                  ? profile.email
                  : 'Organiza tus mensajes, fechas de predicación y bosquejos en un solo lugar.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGoToAI}
              className="sn-btn-sec px-3.5 py-2 text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles size={14} className="text-[#1ea952] dark:text-[#a5ec6d]" />
              <span>Asistente IA</span>
            </button>
            <button
              type="button"
              onClick={onGoToCalendar}
              className="sn-btn-sec px-3.5 py-2 text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Calendar size={14} />
              <span>Calendario</span>
            </button>
            <button
              type="button"
              onClick={onCreateStudy}
              className="sn-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus size={15} />
              <span>Nueva Prédica</span>
            </button>
          </div>
        </div>

        {/* Fila 1: Hero Card (Próxima Prédica) + Recordatorios y Herramientas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* HERO CARD estilo Finanzas */}
          <div className="lg:col-span-8 sn-hero-card p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden">
            {heroEntry ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#163a1c]/12 text-[#123117] dark:bg-[#a5ec6d]/18 dark:text-[#a5ec6d]">
                        <Clock size={12} />
                        {heroInfo?.message || 'Estudio activo'}
                      </span>
                      <span className="text-xs font-semibold opacity-75">
                        {heroEntry.topicName}
                      </span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                      {heroEntry.study.title}
                    </h2>
                    <p className="text-xs sm:text-sm opacity-80 flex items-center gap-1.5">
                      <BookOpen size={14} />
                      <span className="font-bold">
                        {heroEntry.study.mainVerse?.reference || 'Sin pasaje central'}
                      </span>
                      {heroEntry.study.date && (
                        <>
                          <span>·</span>
                          <span>
                            {heroInfo?.weekday}, {heroInfo?.long}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="sn-hero-sub px-4 py-2.5 rounded-2xl text-right flex-shrink-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                      Preparación
                    </div>
                    <div className="text-2xl font-extrabold tabular-nums">
                      {heroReadiness}%
                    </div>
                  </div>
                </div>

                {heroEntry.study.mainVerse?.text && (
                  <div className="sn-hero-sub p-4 rounded-2xl text-sm leading-relaxed line-clamp-2 italic">
                    “{heroEntry.study.mainVerse.text}”
                  </div>
                )}

                <div className="space-y-2.5">
                  <div className="w-full h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#163a1c] dark:bg-[#a5ec6d] transition-all duration-500"
                      style={{ width: `${heroReadiness}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold opacity-80">
                      <span>{heroEntry.study.outlinePoints.length} puntos</span>
                      <span>·</span>
                      <span>{heroEntry.study.relatedVerses.length} citas de apoyo</span>
                      <span>·</span>
                      <span>{heroEntry.study.quickNotes.length} notas</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenStudy(heroEntry.topicId, heroEntry.study.id)}
                        className="px-4 py-2 rounded-full text-xs font-bold bg-white/80 hover:bg-white text-[#123117] dark:bg-white/10 dark:hover:bg-white/15 dark:text-white transition-all active:scale-95 inline-flex items-center gap-1.5"
                      >
                        <span>Abrir Estudio</span>
                        <ArrowRight size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEnterPulpit(heroEntry.topicId, heroEntry.study.id)}
                        className="px-4 py-2 rounded-full text-xs font-bold bg-[#163a1c] hover:bg-[#1f4d26] text-white dark:bg-[#a5ec6d] dark:hover:bg-[#93e454] dark:text-[#0d2210] transition-all active:scale-95 inline-flex items-center gap-1.5"
                      >
                        <Maximize2 size={13} />
                        <span>Modo Púlpito</span>
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-6 flex flex-col items-start justify-center gap-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#163a1c]/12 text-[#123117] dark:bg-[#a5ec6d]/18 dark:text-[#a5ec6d]">
                  <Sparkles size={12} />
                  Listo para empezar
                </span>
                <div className="space-y-1">
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    Crea tu primera prédica
                  </h2>
                  <p className="text-sm opacity-80 max-w-md">
                    Asigna una fecha en el calendario, arma tu bosquejo con IA y predica con el Modo Púlpito.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onCreateStudy}
                    className="px-5 py-2.5 rounded-full text-xs font-bold bg-[#163a1c] text-white dark:bg-[#a5ec6d] dark:text-[#0d2210] active:scale-95 inline-flex items-center gap-1.5"
                  >
                    <Plus size={14} />
                    <span>Nueva Prédica</span>
                  </button>
                  {onLoadSample && (
                    <button
                      type="button"
                      onClick={onLoadSample}
                      className="px-4 py-2.5 rounded-full text-xs font-bold bg-white/75 text-[#123117] dark:bg-white/10 dark:text-white active:scale-95"
                    >
                      Cargar ejemplo
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Card lateral: Recordatorios + Herramientas rápidas */}
          <div className="lg:col-span-4 sn-card p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="sn-icon-tile w-8 h-8">
                    <Bell size={15} />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--sn-text-strong)]">Recordatorios</h3>
                    <p className="text-[11px] text-[var(--sn-muted)]">
                      {activeAlerts.length > 0
                        ? `${activeAlerts.length} aviso${activeAlerts.length > 1 ? 's' : ''} activo${activeAlerts.length > 1 ? 's' : ''}`
                        : 'Todo al día'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onGoToCalendar}
                  className="text-xs font-bold text-[#1ea952] dark:text-[#a5ec6d] hover:underline"
                >
                  Ver agenda
                </button>
              </div>

              {activeAlerts.length > 0 ? (
                <div className="space-y-2">
                  {activeAlerts.slice(0, 2).map(rem => {
                    const entry = allStudies.find(x => x.study.id === rem.studyId);
                    const dInfo = getDateInfo(rem.date);
                    return (
                      <button
                        key={rem.id}
                        type="button"
                        onClick={() =>
                          entry ? onOpenStudy(entry.topicId, entry.study.id) : onGoToCalendar()
                        }
                        className="w-full sn-tile p-3 text-left hover:border-[#1ea952]/50 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--sn-text-strong)] truncate">
                            {entry?.study.title || rem.note || 'Prédica programada'}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#a5ec6d]/25 text-[#163a1c] dark:text-[#a5ec6d] flex-shrink-0">
                            {dInfo.weekday ? dInfo.weekday.slice(0, 3) : rem.date}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--sn-muted)] mt-0.5">
                          {dInfo.message}
                          {rem.location ? ` · ${rem.location}` : ''}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="sn-tile p-3.5 text-xs text-[var(--sn-muted)] flex items-center gap-2.5">
                  <CheckCircle2 size={16} className="text-[#1ea952] flex-shrink-0" />
                  <span>No tienes avisos urgentes. Programa fechas en el Calendario.</span>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <p className="sn-eyebrow">Herramientas rápidas</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onGoToAI}
                  className="sn-btn-soft rounded-2xl p-3 text-left flex items-center gap-2.5 text-xs"
                >
                  <Sparkles size={15} className="text-[#1ea952] dark:text-[#a5ec6d] flex-shrink-0" />
                  <span className="truncate">Bosquejo IA</span>
                </button>
                <button
                  type="button"
                  onClick={onGoToCalendar}
                  className="sn-btn-soft rounded-2xl p-3 text-left flex items-center gap-2.5 text-xs"
                >
                  <Calendar size={15} className="text-[#1ea952] dark:text-[#a5ec6d] flex-shrink-0" />
                  <span className="truncate">Agendar</span>
                </button>
                <button
                  type="button"
                  onClick={onCreateStudy}
                  className="sn-btn-soft rounded-2xl p-3 text-left flex items-center gap-2.5 text-xs"
                >
                  <Plus size={15} className="text-[#1ea952] dark:text-[#a5ec6d] flex-shrink-0" />
                  <span className="truncate">Nueva Prédica</span>
                </button>
                {onOpenPrint && (
                  <button
                    type="button"
                    onClick={onOpenPrint}
                    className="sn-btn-soft rounded-2xl p-3 text-left flex items-center gap-2.5 text-xs"
                  >
                    <Printer size={15} className="text-[#1ea952] dark:text-[#a5ec6d] flex-shrink-0" />
                    <span className="truncate">Imprimir</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Fila 2: 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {[
            {
              label: 'Prédicas activas',
              value: activeStudies.length,
              sub: `${topics.length} categoría${topics.length === 1 ? '' : 's'}`,
              icon: FolderOpen,
            },
            {
              label: 'Próximas agendadas',
              value: upcomingStudies.length,
              sub: upcomingStudies[0] ? getDateInfo(upcomingStudies[0].study.date).message : 'Sin fecha futura',
              icon: Calendar,
            },
            {
              label: 'Versículos vinculados',
              value: totalVerses,
              sub: `Promedio ${activeStudies.length ? Math.round(totalVerses / activeStudies.length) : 0} por prédica`,
              icon: Bookmark,
            },
            {
              label: 'Preparación promedio',
              value: `${avgReadiness}%`,
              sub: `${archivedCount} archivada${archivedCount === 1 ? '' : 's'}`,
              icon: TrendingUp,
            },
          ].map(kpi => (
            <div key={kpi.label} className="sn-card p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--sn-muted)]">{kpi.label}</span>
                <span className="sn-icon-tile w-8 h-8">
                  <kpi.icon size={15} />
                </span>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--sn-text-strong)] tabular-nums">
                  {kpi.value}
                </div>
                <p className="text-[11px] text-[var(--sn-muted)] truncate mt-0.5">{kpi.sub}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Fila 3: Gráficos Interactivos (Actividad Mensual + Distribución por Categoría) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Bar Chart Mensual */}
          <div className="lg:col-span-7 sn-card p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[var(--sn-text-strong)]">
                  Actividad de Predicación
                </h3>
                <p className="text-xs text-[var(--sn-muted)]">
                  Prédicas registradas y programadas por mes
                </p>
              </div>
              <span className="sn-live-chip px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
                {allStudies.length} total
              </span>
            </div>

            <div className="h-52 flex items-end justify-between gap-2 sm:gap-3 pt-6 px-1">
              {monthlyData.map((d, i) => {
                const heightPct = d.count === 0 ? 6 : Math.max(18, Math.round((d.count / maxMonthlyCount) * 100));
                const isHovered = hoveredMonth === i;
                return (
                  <div
                    key={d.key}
                    onMouseEnter={() => setHoveredMonth(i)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    className="flex-1 flex flex-col items-center justify-end gap-2 h-full relative cursor-pointer group"
                  >
                    {/* Tooltip */}
                    <div
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-lg transition-all ${
                        isHovered || d.count > 0
                          ? 'opacity-100 translate-y-0 text-[var(--sn-text-strong)]'
                          : 'opacity-0 translate-y-1'
                      }`}
                    >
                      {d.count}
                    </div>
                    <div className="w-full max-w-[48px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-xl rounded-b-md transition-all duration-300 ${
                          d.isCurrent
                            ? 'bg-[#a5ec6d] shadow-[0_6px_18px_rgba(165,236,109,0.3)]'
                            : d.count > 0
                            ? 'bg-[#1ea952] dark:bg-[#1ea952]/80 group-hover:bg-[#a5ec6d]'
                            : 'bg-[var(--sn-surface-2)] border border-[var(--sn-border)]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`text-[11px] font-semibold ${
                        d.isCurrent
                          ? 'text-[var(--sn-text-strong)] font-bold'
                          : 'text-[var(--sn-muted)]'
                      }`}
                    >
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Donut Chart por Categoría */}
          <div className="lg:col-span-5 sn-card p-6 flex flex-col gap-5">
            <div>
              <h3 className="text-base font-bold text-[var(--sn-text-strong)]">
                Distribución por Categoría
              </h3>
              <p className="text-xs text-[var(--sn-muted)]">
                Balance de temas en tu biblioteca
              </p>
            </div>

            {topicDistribution.total > 0 ? (
              <div className="flex flex-col sm:flex-row items-center gap-6 flex-1">
                <div className="relative w-36 h-36 flex-shrink-0">
                  <svg viewBox="0 0 130 130" className="w-full h-full -rotate-90">
                    <circle
                      cx="65"
                      cy="65"
                      r="52"
                      fill="none"
                      stroke="var(--sn-surface-2)"
                      strokeWidth="16"
                    />
                    {donutSegments.map((seg, idx) => (
                      <circle
                        key={seg.id}
                        cx="65"
                        cy="65"
                        r="52"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={hoveredTopicIdx === idx ? 20 : 16}
                        strokeDasharray={`${seg.dash} ${seg.circumference}`}
                        strokeDashoffset={seg.offset}
                        strokeLinecap="round"
                        className="transition-all duration-300 cursor-pointer"
                        onMouseEnter={() => setHoveredTopicIdx(idx)}
                        onMouseLeave={() => setHoveredTopicIdx(null)}
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-2xl font-extrabold text-[var(--sn-text-strong)] tabular-nums">
                      {hoveredTopicIdx !== null
                        ? `${donutSegments[hoveredTopicIdx]?.pct ?? 0}%`
                        : topicDistribution.total}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--sn-muted)]">
                      {hoveredTopicIdx !== null ? 'del total' : 'prédicas'}
                    </span>
                  </div>
                </div>

                <div className="flex-1 w-full space-y-2 max-h-40 overflow-y-auto pr-1">
                  {donutSegments.map((seg, idx) => (
                    <div
                      key={seg.id}
                      onMouseEnter={() => setHoveredTopicIdx(idx)}
                      onMouseLeave={() => setHoveredTopicIdx(null)}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl transition-colors cursor-default ${
                        hoveredTopicIdx === idx ? 'bg-[var(--sn-surface-2)]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="text-xs font-semibold text-[var(--sn-text)] truncate">
                          {seg.name}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-[var(--sn-text-strong)] tabular-nums">
                        {seg.count} ({seg.pct}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-[var(--sn-muted)] sn-tile p-6">
                Crea prédicas para ver la distribución por categoría.
              </div>
            )}
          </div>
        </div>

        {/* Fila 4: Lista de Prédicas Recientes y Progreso */}
        <div className="sn-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[var(--sn-text-strong)]">
                Tus Prédicas y Progreso
              </h3>
              <p className="text-xs text-[var(--sn-muted)]">
                Abre cualquier estudio directamente o lánzalo al púlpito
              </p>
            </div>
            <button
              type="button"
              onClick={onCreateStudy}
              className="sn-btn-sec px-3.5 py-1.5 text-xs inline-flex items-center gap-1"
            >
              <Plus size={13} />
              <span>Añadir</span>
            </button>
          </div>

          {activeStudies.length === 0 ? (
            <div className="sn-tile p-8 text-center text-xs text-[var(--sn-muted)]">
              No hay prédicas activas todavía.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {activeStudies.slice(0, 6).map(({ study, topicName, topicId }) => {
                const readiness = getStudyReadiness(study);
                const info = getDateInfo(study.date);
                const soon = info.tone === 'hoy' || info.tone === 'proxima';
                return (
                  <div
                    key={study.id}
                    onClick={() => onOpenStudy(topicId, study.id)}
                    className="sn-tile p-4 flex flex-col justify-between gap-3 cursor-pointer hover:border-[#1ea952]/50 dark:hover:border-[#a5ec6d]/40 transition-all group"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--sn-muted)] truncate">
                          {topicName}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                            soon
                              ? 'bg-[#a5ec6d] text-[#123117]'
                              : 'bg-black/[0.05] dark:bg-white/[0.07] text-[var(--sn-muted)]'
                          }`}
                        >
                          {info.weekday ? `${info.weekday.slice(0, 3)} ${study.date.slice(8, 10)}/${study.date.slice(5, 7)}` : 'Sin fecha'}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-[var(--sn-text-strong)] line-clamp-1 group-hover:text-[#1ea952] dark:group-hover:text-[#a5ec6d] transition-colors">
                        {study.title}
                      </h4>
                      <p className="text-xs text-[var(--sn-muted)] flex items-center gap-1.5 truncate">
                        <BookOpen size={12} />
                        <span>{study.mainVerse?.reference || 'Sin pasaje'}</span>
                        <span>·</span>
                        <ListOrdered size={12} />
                        <span>{study.outlinePoints.length} pts</span>
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-[var(--sn-muted)]">Preparación</span>
                        <span className="text-[var(--sn-text-strong)] tabular-nums">{readiness}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#1ea952] dark:bg-[#a5ec6d]"
                          style={{ width: `${readiness}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardView;

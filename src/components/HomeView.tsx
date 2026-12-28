import React, { useMemo, useState } from 'react';
import {
  FolderOpen,
  BookOpen,
  Plus,
  Search,
  Calendar,
  Maximize2,
  ListOrdered,
  Archive,
  ArchiveRestore,
  Trash2,
  Sparkles,
  ArrowRight,
  X,
} from 'lucide-react';
import { Study, Topic } from '../types';
import { getDateInfo } from '../utils/dateInfo';

interface HomeViewProps {
  topics: Topic[];
  studiesMap: Record<string, Study[]>;
  activeTopicId: string;
  activeStudyId: string;
  onSelectTopic: (topicId: string) => void;
  onOpenStudy: (topicId: string, studyId: string) => void;
  onEnterPulpit: (topicId: string, studyId: string) => void;
  onCreateStudy: () => void;
  onAddTopic: (name: string, description: string) => void;
  onToggleArchiveStudy: (topicId: string, studyId: string) => void;
  onDeleteStudy: (topicId: string, studyId: string) => void;
  onDeleteTopic: (topicId: string) => void;
  onLoadSample: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  topics,
  studiesMap,
  activeTopicId,
  activeStudyId,
  onSelectTopic,
  onOpenStudy,
  onEnterPulpit,
  onCreateStudy,
  onAddTopic,
  onToggleArchiveStudy,
  onDeleteStudy,
  onDeleteTopic,
  onLoadSample,
}) => {
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [filterTab, setFilterTab] = useState<'activos' | 'archivados' | 'todos'>('activos');
  const [query, setQuery] = useState('');
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const allEntries = useMemo(() => {
    const out: { study: Study; topicId: string; topicName: string }[] = [];
    topics.forEach(t => {
      (studiesMap[t.id] || []).forEach(s => {
        out.push({ study: s, topicId: t.id, topicName: t.name });
      });
    });
    return out;
  }, [topics, studiesMap]);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allEntries.filter(({ study, topicId, topicName }) => {
      if (selectedFolder !== 'all' && topicId !== selectedFolder) return false;
      if (filterTab === 'activos' && study.isArchived) return false;
      if (filterTab === 'archivados' && !study.isArchived) return false;
      if (q) {
        const hay = `${study.title} ${study.subtitle || ''} ${study.mainVerse?.reference || ''} ${topicName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allEntries, selectedFolder, filterTab, query]);

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFolderName.trim();
    if (!clean) return;
    onAddTopic(clean, '');
    setNewFolderName('');
    setIsAddingFolder(false);
  };

  const activeTotal = allEntries.filter(e => !e.study.isArchived).length;
  const archivedTotal = allEntries.length - activeTotal;
  const upcomingTotal = allEntries.filter(e => {
    if (e.study.isArchived) return false;
    const tone = getDateInfo(e.study.date).tone;
    return tone === 'hoy' || tone === 'proxima';
  }).length;

  return (
    <div className="flex-1 min-h-0 lg:overflow-y-auto bg-[#F4F6F9] dark:bg-[#080809] pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] sm:pb-10">
      <div className="max-w-[1440px] mx-auto px-2 sm:px-3.5 lg:px-5 py-2.5 sm:py-3.5 space-y-2.5 sm:space-y-3 animate-fadeIn">
        {/* Cabecera */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="sn-eyebrow">Inicio</p>
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#0F172A] dark:text-white leading-tight">
              Mis Carpetas y Prédicas
            </h1>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setIsAddingFolder(v => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#141417] px-3 text-xs font-medium dark:font-[460] text-[#0F172A] dark:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#1D1D22] transition-colors active:not-aria-[haspopup]:translate-y-px"
            >
              <FolderOpen size={15} className="text-[#0d9488] dark:text-[#99f6e4]" />
              <span>Nueva Carpeta</span>
            </button>
            <button
              type="button"
              onClick={onCreateStudy}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#115e59] hover:bg-[#0f766e] text-white dark:bg-[#99f6e4] dark:hover:bg-[#5eead4] dark:text-[#042f2e] px-3.5 text-xs font-semibold transition-colors active:not-aria-[haspopup]:translate-y-px"
            >
              <Plus size={15} />
              <span>Nueva Prédica</span>
            </button>
          </div>
        </div>

        {/* Franja KPI unificada en línea con divisores 1px (diseno-app) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl bg-white dark:bg-[#111113] border border-black/[0.06] dark:border-white/[0.08] px-5 py-3.5 dark:shadow-none">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {[
              { label: 'Carpetas', value: topics.length },
              { label: 'Activas', value: activeTotal },
              { label: 'Próximas', value: upcomingTotal, accent: upcomingTotal > 0 },
              { label: 'Archivo', value: archivedTotal },
            ].map((kpi, idx) => (
              <React.Fragment key={kpi.label}>
                {idx > 0 && <span aria-hidden className="hidden sm:block w-px h-7 bg-black/[0.07] dark:bg-white/[0.08]" />}
                <div className="flex flex-col">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#8E8E93]">
                    {kpi.label}
                  </span>
                  <span className={`text-xl font-semibold tracking-tight tabular-nums leading-tight mt-0.5 ${
                    kpi.accent ? 'text-[#0d9488] dark:text-[#99f6e4]' : 'text-[#0F172A] dark:text-white'
                  }`}>
                    {kpi.value}
                  </span>
                </div>
              </React.Fragment>
            ))}
          </div>

          {/* Buscador integrado (h-9 rounded-xl) */}
          <div className="relative w-full lg:w-80 flex-shrink-0">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8E93]" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Buscar prédica, pasaje o carpeta..."
              className="h-9 w-full pl-9 pr-8 rounded-[10px] bg-[#F4F6F9] dark:bg-[#17171A] border border-transparent focus:border-[#0d9488]/60 dark:focus:border-[#99f6e4]/50 text-xs sm:text-[13px] text-[#0F172A] dark:text-white placeholder:text-[#8E8E93] outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#8E8E93] hover:text-[#0F172A] dark:hover:text-white"
                aria-label="Limpiar búsqueda"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Formulario inline para nueva carpeta */}
        {isAddingFolder && (
          <form
            onSubmit={handleCreateFolder}
            className="p-4 rounded-2xl bg-white dark:bg-[#141417] border border-black/[0.06] dark:border-white/[0.08] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-xl animate-fadeIn"
          >
            <input
              type="text"
              value={newFolderName}
              onChange={e => setNewFolderName(e.target.value)}
              placeholder="Nombre de la nueva carpeta o categoría..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F2F4F7] dark:bg-[#0D0D10] text-sm text-[#0F172A] dark:text-white placeholder:text-[#8E8E93] outline-none"
              autoFocus
            />
            <div className="flex items-center gap-2 justify-end">
              <button
                type="button"
                onClick={() => setIsAddingFolder(false)}
                className="px-3.5 py-2 text-xs font-semibold text-[#8E8E93] hover:text-[#0F172A] dark:hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e] active:scale-95"
              >
                Crear carpeta
              </button>
            </div>
          </form>
        )}

        {/* SECCIÓN: CARPETAS / CATEGORÍAS */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
              Carpetas · {topics.length}
            </h2>
            {selectedFolder !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedFolder('all')}
                className="panel-btn-compact"
              >
                Ver todas
              </button>
            )}
          </div>

          <div className="t-stagger grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-2.5">
            {/* Tarjeta: Todas las carpetas */}
            <button
              type="button"
              onClick={() => setSelectedFolder('all')}
              style={{ ['--stagger-index' as string]: 0 }}
              className={`p-4 rounded-2xl border text-left transition-[border-color,background-color] duration-150 flex flex-col justify-between gap-3 ${
                selectedFolder === 'all'
                  ? 'bg-[#115e59] text-white border-[#115e59] dark:bg-[#99f6e4] dark:text-[#042f2e] dark:border-[#99f6e4]'
                  : 'bg-white dark:bg-[#141417] text-[#0F172A] dark:text-white border-black/[0.05] dark:border-white/[0.07] hover:border-[#0d9488]/40 dark:shadow-none'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  selectedFolder === 'all'
                    ? 'bg-white/18 dark:bg-black/12'
                    : 'bg-[#F2F4F7] dark:bg-[#1E1E22] text-[#0d9488] dark:text-[#99f6e4]'
                }`}
              >
                <BookOpen size={17} />
              </span>
              <div>
                <div className="text-sm font-semibold dark:font-[520] truncate">Todas</div>
                <div className={`text-[11px] mt-0.5 tabular-nums ${selectedFolder === 'all' ? 'opacity-80' : 'text-[#8E8E93]'}`}>
                  {allEntries.length} {allEntries.length === 1 ? 'prédica' : 'prédicas'}
                </div>
              </div>
            </button>

            {topics.map((t, i) => {
              const count = (studiesMap[t.id] || []).length;
              const isSelected = selectedFolder === t.id;
              return (
                <div
                  key={t.id}
                  style={{ ['--stagger-index' as string]: i + 1 }}
                  onClick={() => {
                    setSelectedFolder(t.id);
                    onSelectTopic(t.id);
                  }}
                  className={`group relative p-4 rounded-2xl border text-left cursor-pointer transition-[border-color,background-color] duration-150 flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#115e59] text-white border-[#115e59] dark:bg-[#99f6e4] dark:text-[#042f2e] dark:border-[#99f6e4]'
                      : 'bg-white dark:bg-[#141417] text-[#0F172A] dark:text-white border-black/[0.05] dark:border-white/[0.07] hover:border-[#0d9488]/40 dark:shadow-none'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        isSelected
                          ? 'bg-white/18 dark:bg-black/12'
                          : 'bg-[#F2F4F7] dark:bg-[#1E1E22] text-[#0d9488] dark:text-[#99f6e4]'
                      }`}
                    >
                      <FolderOpen size={17} />
                    </span>
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        if (window.confirm(`¿Eliminar la carpeta "${t.name}" y todas sus prédicas?`)) {
                          onDeleteTopic(t.id);
                          if (selectedFolder === t.id) setSelectedFolder('all');
                        }
                      }}
                      className={`p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity ${
                        isSelected
                          ? 'hover:bg-white/15 dark:hover:bg-black/10'
                          : 'text-[#8E8E93] hover:text-red-500 hover:bg-red-500/10'
                      }`}
                      title="Eliminar carpeta"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{t.name}</div>
                    <div className={`text-[11px] mt-0.5 ${isSelected ? 'opacity-80' : 'text-[#8E8E93]'}`}>
                      {count} {count === 1 ? 'prédica' : 'prédicas'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECCIÓN: PRÉDICAS / PROYECTOS */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
              {selectedFolder === 'all'
                ? 'Todas las Prédicas'
                : `Prédicas en «${topics.find(t => t.id === selectedFolder)?.name || ''}»`}{' '}
              · {filteredEntries.length}
            </h2>

            <div role="radiogroup" className="inline-flex items-center rounded-xl bg-white dark:bg-[#141417] border border-black/[0.06] dark:border-white/[0.08] p-0.5 text-xs self-start sm:self-auto">
              {([
                { key: 'activos', label: 'Activos', count: activeTotal },
                { key: 'archivados', label: 'Archivo', count: archivedTotal },
                { key: 'todos', label: 'Todos', count: allEntries.length },
              ] as const).map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  data-pressed={filterTab === tab.key ? '' : undefined}
                  onClick={() => setFilterTab(tab.key)}
                  className={`h-7 px-3 rounded-[10px] text-xs font-medium dark:font-[460] transition-all duration-150 ease-out active:scale-[0.97] tabular-nums ${
                    filterTab === tab.key
                      ? 'bg-[#F2F4F7] dark:bg-[#222227] text-[#0F172A] dark:text-white font-semibold shadow-xs dark:shadow-none'
                      : 'text-[#8E8E93] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {tab.label} <span className="opacity-60">{tab.count}</span>
                </button>
              ))}
            </div>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white dark:bg-[#111113] border border-black/[0.05] dark:border-white/[0.07] text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F2F4F7] dark:bg-[#1C1C20] flex items-center justify-center text-[#0d9488] dark:text-[#99f6e4]">
                <Sparkles size={20} />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                  No hay prédicas en esta vista
                </h3>
                <p className="text-xs text-[#8E8E93] max-w-sm mx-auto">
                  {query
                    ? 'Prueba con otra búsqueda o limpia el filtro.'
                    : 'Crea tu primera prédica o carga un ejemplo para explorar todas las herramientas.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onCreateStudy}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e] active:scale-95"
                >
                  <Plus size={14} />
                  <span>Nueva Prédica</span>
                </button>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold bg-[#F2F4F7] dark:bg-[#1C1C20] text-[#0F172A] dark:text-white active:scale-95"
                >
                  <Sparkles size={14} />
                  <span>Cargar ejemplo</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="t-stagger grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 sm:gap-2.5">
              {filteredEntries.map(({ study, topicId, topicName }, idx) => {
                const info = getDateInfo(study.date);
                const isCurrent = topicId === activeTopicId && study.id === activeStudyId;
                const soon = info.tone === 'hoy' || info.tone === 'proxima';

                return (
                  <div
                    key={study.id}
                    style={{ ['--stagger-index' as string]: idx }}
                    onClick={() => onOpenStudy(topicId, study.id)}
                    className={`group p-5 rounded-3xl bg-white dark:bg-[#111113] border transition-[border-color] duration-150 cursor-pointer flex flex-col justify-between gap-4 hover:border-[#0d9488]/50 dark:hover:border-[#99f6e4]/40 dark:shadow-none ${
                      isCurrent
                        ? 'border-[#0d9488]/55 dark:border-[#99f6e4]/45 shadow-sm'
                        : 'border-black/[0.05] dark:border-white/[0.07]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#F2F4F7] dark:bg-[#1B1B1F] text-[#64748B] dark:text-[#A1A1AA] truncate">
                          <FolderOpen size={10} />
                          <span className="truncate">{topicName}</span>
                        </span>

                        <div className="flex items-center gap-0.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              onToggleArchiveStudy(topicId, study.id);
                            }}
                            className="p-1.5 rounded-lg text-[#8E8E93] hover:text-[#0F172A] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                            title={study.isArchived ? 'Restaurar' : 'Archivar'}
                          >
                            {study.isArchived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
                          </button>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              if (window.confirm(`¿Eliminar definitivamente "${study.title}"?`)) {
                                onDeleteStudy(topicId, study.id);
                              }
                            }}
                            className="p-1.5 rounded-lg text-[#8E8E93] hover:text-red-500 hover:bg-red-500/10"
                            title="Eliminar"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <h3 className="text-base font-bold text-[#0F172A] dark:text-white leading-snug line-clamp-2 group-hover:text-[#0d9488] dark:group-hover:text-[#99f6e4] transition-colors">
                        {study.title}
                      </h3>

                      {study.subtitle && (
                        <p className="text-xs text-[#8E8E93] line-clamp-1">{study.subtitle}</p>
                      )}

                      <div className="flex items-center gap-2 flex-wrap pt-1 text-xs text-[#64748B] dark:text-[#9E9EA8]">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#c2410c] dark:text-[#fed7aa]">
                          <BookOpen size={12} />
                          {study.mainVerse?.reference || 'Sin pasaje'}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <ListOrdered size={12} />
                          {study.outlinePoints.length} pts
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-black/[0.05] dark:border-white/[0.06]">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full ${
                          soon
                            ? 'bg-[#fed7aa] text-[#431407]'
                            : 'bg-[#F2F4F7] dark:bg-[#1B1B1F] text-[#64748B] dark:text-[#A1A1AA]'
                        }`}
                      >
                        <Calendar size={10} />
                        {info.weekday ? `${info.weekday.slice(0, 3)} ${info.long.replace(/ de \d{4}$/, '')}` : 'Sin fecha'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            onEnterPulpit(topicId, study.id);
                          }}
                          className="p-2 rounded-xl bg-[#F2F4F7] hover:bg-[#115e59] hover:text-white dark:bg-[#1B1B1F] dark:hover:bg-[#99f6e4] dark:hover:text-[#042f2e] text-[#0F172A] dark:text-neutral-300 transition-colors"
                          title="Modo Púlpito"
                        >
                          <Maximize2 size={13} />
                        </button>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e]">
                          Abrir
                          <ArrowRight size={12} />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default HomeView;

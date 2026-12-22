import React, { useState } from 'react';
import { 
  Maximize2, 
  Printer, 
  Sun, 
  Moon,
  BookOpen,
  Plus,
  FolderOpen,
  PanelLeft,
  PanelLeftClose,
  Archive,
  ArchiveRestore,
  Trash2,
  Search,
  Sparkles,
  Calendar,
  ChevronRight
} from 'lucide-react';
import { Topic, Study } from '../types';
import { getDateInfo } from '../utils/dateInfo';

interface NavbarProps {
  topics: Topic[];
  activeTopicId: string;
  onSelectTopic: (topicId: string) => void;
  studies: Study[];
  activeStudyId: string;
  onSelectStudy: (studyId: string) => void;
  onAddStudy: () => void;
  onAddTopic: (name: string, description: string) => void;
  onDeleteTopic?: (topicId: string) => void;
  onKeepOnlyTopic?: (topicId: string) => void;
  onToggleArchiveStudy?: (studyId: string) => void;
  onDeleteStudy?: (studyId: string) => void;
  onEnterPulpitMode: () => void;
  onOpenPrintPreview?: () => void;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  activeTopicName?: string;
  activeStudyTitle?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  topics,
  activeTopicId,
  onSelectTopic,
  studies,
  activeStudyId,
  onSelectStudy,
  onAddStudy,
  onAddTopic,
  onDeleteTopic,
  onKeepOnlyTopic,
  onToggleArchiveStudy,
  onDeleteStudy,
  onEnterPulpitMode,
  onOpenPrintPreview,
  theme,
  setTheme,
  activeTopicName,
  activeStudyTitle,
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAddingTopic, setIsAddingTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState('');
  const [studyFilter, setStudyFilter] = useState<'activos' | 'archivados' | 'todos'>('activos');
  const [studySearch, setStudySearch] = useState('');
  const [studyToDelete, setStudyToDelete] = useState<Study | null>(null);

  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim()) return;
    onAddTopic(newTopicName.trim(), '');
    setNewTopicName('');
    setIsAddingTopic(false);
  };

  const currentTopic = topics.find(t => t.id === activeTopicId);

  const filteredStudies = studies.filter(s => {
    const matchesTab =
      studyFilter === 'activos' ? !s.isArchived :
      studyFilter === 'archivados' ? !!s.isArchived : true;
    const matchesQuery =
      !studySearch.trim() ||
      s.title.toLowerCase().includes(studySearch.toLowerCase()) ||
      s.mainVerse?.reference?.toLowerCase().includes(studySearch.toLowerCase());
    return matchesTab && matchesQuery;
  });

  return (
    <>
      <header className="h-16 bg-[var(--sn-topbar-bg)] backdrop-blur-md border-b border-[var(--sn-border)] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 z-30 select-none font-sans flex-shrink-0 transition-colors duration-200">
        
        {/* Izquierda: Pill de Biblioteca y Creación Directa */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="flex items-center gap-2.5 pl-3 pr-2.5 py-1.5 rounded-full bg-[var(--sn-surface)] border border-[var(--sn-border)] hover:border-[var(--sn-border-strong)] text-[var(--sn-text-strong)] transition-all duration-200 active:scale-[0.98]"
            title="Abrir biblioteca de temas y prédicas"
          >
            <PanelLeft size={15} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)] flex-shrink-0" />
            <span className="font-semibold text-xs sm:text-[13px] truncate max-w-[130px] sm:max-w-[190px]">
              {activeTopicName || "Biblioteca"}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--sn-chip-bg)] text-[var(--sn-chip-ink)] border border-[var(--sn-chip-border)] tabular-nums">
              {studies.filter(s => !s.isArchived).length}
            </span>
          </button>

          {/* Botón Directo: Nueva Prédica */}
          <button
            onClick={onAddStudy}
            className="sn-btn-sec flex items-center gap-1.5 px-3.5 py-1.5 text-xs whitespace-nowrap"
            title="Crear nueva prédica o estudio bíblico"
          >
            <Plus size={14} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
            <span className="hidden sm:inline">Nueva Prédica</span>
          </button>

          {/* Indicador del estudio activo */}
          {activeStudyTitle && (
            <div className="hidden lg:flex items-center gap-2 pl-1 text-xs text-[var(--sn-muted)] font-medium truncate max-w-[300px] xl:max-w-[400px]">
              <ChevronRight size={13} className="opacity-50 flex-shrink-0" />
              <span className="truncate text-[var(--sn-text-strong)] font-semibold">
                {activeStudyTitle}
              </span>
            </div>
          )}
        </div>

        {/* Derecha: Botón circular de Tema (estilo Finanzas), Imprimir y Modo Prédica */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Botón Imprimir / Exportar */}
          {activeStudyTitle && (
            <button
              onClick={() => (onOpenPrintPreview ? onOpenPrintPreview() : window.print())}
              className="hidden md:flex items-center gap-1.5 px-4 py-2 text-xs sn-btn-sec whitespace-nowrap"
              title="Vista previa de impresión y hoja de púlpito"
            >
              <Printer size={14} className="text-[var(--sn-muted)]" />
              <span>Imprimir</span>
            </button>
          )}

          {/* Modo Prédica (CTA primario Forest / Lime) */}
          {activeStudyTitle && (
            <button
              onClick={onEnterPulpitMode}
              className="sn-btn-primary flex items-center gap-2 px-4 py-2 text-xs whitespace-nowrap"
              title="Abrir Modo Atril / Púlpito a pantalla completa"
            >
              <Maximize2 size={13} />
              <span>Modo Prédica</span>
            </button>
          )}

          {/* Botón circular de cambio de tema (exacto al botón de Finanzas) */}
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="sn-circle-btn w-[38px] h-[38px] flex-shrink-0"
            title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      {/* PANEL LATERAL DESLIZABLE (BIBLIOTECA ESTILO FINANZAS) */}
      {isSidebarOpen && (
        <>
          <div 
            className="fixed inset-0 z-40 bg-[#0f172a]/45 dark:bg-black/65 backdrop-blur-sm transition-opacity duration-200"
            onClick={() => setIsSidebarOpen(false)}
          />

          <aside className="fixed top-0 left-0 bottom-0 w-[88vw] max-w-[400px] bg-[var(--sn-bg)] border-r border-[var(--sn-border)] z-50 shadow-2xl flex flex-col font-sans select-none animate-slideRight">
            
            {/* Cabecera */}
            <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="sn-eyebrow">Biblioteca</p>
                <h3 className="font-bold text-xl tracking-[-0.03em] text-[var(--sn-text-strong)] leading-tight mt-0.5">
                  Mis Estudios
                </h3>
              </div>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="sn-circle-btn w-9 h-9"
                title="Cerrar biblioteca"
              >
                <PanelLeftClose size={15} />
              </button>
            </div>

            {/* Buscador global estilo pill */}
            <div className="px-6 pb-4">
              <div className="relative">
                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sn-dim)]" />
                <input
                  type="text"
                  value={studySearch}
                  onChange={(e) => setStudySearch(e.target.value)}
                  placeholder="Buscar por título o pasaje..."
                  className="w-full pl-10 pr-4 py-2.5 text-xs rounded-full bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] text-[var(--sn-text-strong)] placeholder:text-[var(--sn-dim)] focus:border-[var(--sn-emerald)] outline-none transition-colors"
                />
              </div>
            </div>

            {/* Contenido */}
            <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-6 scrollbar-none">

              {/* CATEGORÍAS */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="sn-eyebrow">
                    Categorías · {topics.length}
                  </h4>
                  <button
                    onClick={() => setIsAddingTopic(!isAddingTopic)}
                    className="text-[11px] font-semibold text-[var(--sn-emerald)] dark:text-[var(--sn-lime)] hover:underline flex items-center gap-1 transition-colors"
                  >
                    <Plus size={12} />
                    <span>Nueva</span>
                  </button>
                </div>

                {isAddingTopic && (
                  <form onSubmit={handleCreateTopic} className="sn-card p-3.5 space-y-2.5 animate-fadeIn">
                    <input
                      type="text"
                      placeholder="Nombre de la categoría..."
                      value={newTopicName}
                      onChange={(e) => setNewTopicName(e.target.value)}
                      className="sn-input w-full text-xs px-3.5 py-2.5"
                      autoFocus
                    />
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setIsAddingTopic(false)} className="px-3 py-1.5 text-xs text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] font-semibold">
                        Cancelar
                      </button>
                      <button type="submit" className="sn-btn-primary px-4 py-1.5 text-xs">
                        Guardar
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-1.5">
                  {topics.map((t) => {
                    const isActive = t.id === activeTopicId;
                    return (
                      <div
                        key={t.id}
                        className={`group flex items-center rounded-[14px] border transition-all duration-150 ${
                          isActive
                            ? 'bg-[var(--sn-surface)] border-[var(--sn-border-strong)]'
                            : 'bg-transparent border-transparent hover:bg-[var(--sn-surface)] hover:border-[var(--sn-border)]'
                        }`}
                      >
                        <button
                          onClick={() => onSelectTopic(t.id)}
                          className="flex-1 min-w-0 flex items-center gap-3 px-3 py-2.5 text-left"
                        >
                          <span className={`w-8 h-8 rounded-[10px] flex items-center justify-center flex-shrink-0 transition-colors ${
                            isActive
                              ? 'bg-[var(--sn-forest)] text-[var(--sn-forest-ink)]'
                              : 'sn-icon-tile'
                          }`}>
                            <FolderOpen size={14} />
                          </span>
                          <span className={`text-sm truncate ${
                            isActive ? 'font-bold text-[var(--sn-text-strong)]' : 'font-medium text-[var(--sn-text)]'
                          }`}>
                            {t.name}
                          </span>
                          {isActive && <span className="ml-auto w-2 h-2 rounded-full bg-[var(--sn-emerald)] dark:bg-[var(--sn-lime)] flex-shrink-0" />}
                        </button>
                        {onDeleteTopic && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`¿Eliminar la categoría "${t.name}" y todas sus prédicas?`)) {
                                onDeleteTopic(t.id);
                              }
                            }}
                            className="p-2 mr-2 rounded-lg text-[var(--sn-dim)] opacity-0 group-hover:opacity-100 hover:text-[var(--sn-coral)] transition-all"
                            title="Eliminar categoría"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {onKeepOnlyTopic && topics.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`¿Conservar solo "${currentTopic?.name}" y eliminar las demás categorías?`)) {
                        onKeepOnlyTopic(activeTopicId);
                      }
                    }}
                    className="w-full text-[11px] font-semibold py-2 rounded-full text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] bg-[var(--sn-surface)] border border-[var(--sn-border)] hover:border-[var(--sn-border-strong)] transition-colors"
                  >
                    Conservar solo «{currentTopic?.name}»
                  </button>
                )}
              </section>

              {/* PRÉDICAS */}
              <section className="space-y-3">
                <h4 className="sn-eyebrow truncate">
                  Prédicas · {currentTopic?.name || 'Tema'}
                </h4>

                <div className="flex bg-[var(--sn-surface)] border border-[var(--sn-border)] p-1 rounded-full text-[11px] font-semibold">
                  {([
                    { key: 'activos', label: 'Activos', count: studies.filter(s => !s.isArchived).length },
                    { key: 'archivados', label: 'Archivo', count: studies.filter(s => s.isArchived).length },
                    { key: 'todos', label: 'Todos', count: studies.length },
                  ] as const).map(tab => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStudyFilter(tab.key)}
                      className={`flex-1 py-1.5 rounded-full transition-all tabular-nums ${
                        studyFilter === tab.key
                          ? 'sn-pill-active'
                          : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
                      }`}
                    >
                      {tab.label} <span className="opacity-70">{tab.count}</span>
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5">
                  {filteredStudies.length === 0 ? (
                    <div className="sn-card py-10 px-4 text-center text-xs text-[var(--sn-muted)] space-y-2">
                      <Sparkles size={18} className="mx-auto text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
                      <p>
                        {studySearch.trim()
                          ? 'Sin resultados para tu búsqueda.'
                          : studyFilter === 'archivados'
                            ? 'No hay prédicas archivadas.'
                            : 'Aún no hay prédicas en esta categoría.'}
                      </p>
                    </div>
                  ) : (
                    filteredStudies.map((s) => {
                      const isSelected = s.id === activeStudyId;
                      const info = getDateInfo(s.date);
                      const soon = info.tone === 'hoy' || info.tone === 'proxima';
                      return (
                        <div
                          key={s.id}
                          onClick={() => {
                            onSelectStudy(s.id);
                            setIsSidebarOpen(false);
                          }}
                          className={`group relative p-4 rounded-[18px] cursor-pointer border transition-all duration-150 ${
                            isSelected
                              ? 'bg-[var(--sn-surface)] border-[var(--sn-forest)]'
                              : 'bg-[var(--sn-surface)] border-[var(--sn-border)] hover:border-[var(--sn-border-strong)] hover:-translate-y-[1px]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h5 className="font-bold text-sm leading-snug text-[var(--sn-text-strong)] line-clamp-2">
                              {s.title}
                            </h5>
                            <div className="flex items-center gap-0.5 flex-shrink-0 -mr-1.5 -mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {onToggleArchiveStudy && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); onToggleArchiveStudy(s.id); }}
                                  className="p-1.5 rounded-lg text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] hover:bg-[var(--sn-surface-2)]"
                                  title={s.isArchived ? 'Restaurar prédica' : 'Archivar prédica'}
                                >
                                  {s.isArchived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
                                </button>
                              )}
                              {onDeleteStudy && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); setStudyToDelete(s); }}
                                  className="p-1.5 rounded-lg text-[var(--sn-muted)] hover:text-[var(--sn-coral)] hover:bg-[var(--sn-coral)]/10"
                                  title="Eliminar prédica"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </div>

                          <p className="text-xs text-[var(--sn-muted)] mt-1 flex items-center gap-1.5">
                            <BookOpen size={11} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)] flex-shrink-0" />
                            <span className="truncate">{s.mainVerse?.reference || 'Sin pasaje central'}</span>
                            <span>·</span>
                            <span className="whitespace-nowrap tabular-nums">{s.outlinePoints.length} pts</span>
                          </p>

                          <div className="mt-3 flex items-center gap-2 flex-wrap">
                            <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full ${
                              soon
                                ? 'sn-live-chip'
                                : 'bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-[var(--sn-muted)]'
                            }`}>
                              <Calendar size={10} />
                              {info.weekday ? `${info.weekday.slice(0, 3)}. ${info.long.replace(/ de \d{4}$/, '')}` : 'Sin fecha'}
                            </span>
                            {info.tone !== 'vacia' && (
                              <span className="text-[10px] font-medium text-[var(--sn-muted)]">{info.message}</span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

            </div>

            {/* Acción principal fija */}
            <div className="px-6 py-4 bg-[var(--sn-surface)] border-t border-[var(--sn-border)]">
              <button
                onClick={() => {
                  setIsSidebarOpen(false);
                  onAddStudy();
                }}
                className="sn-btn-primary w-full flex items-center justify-center gap-2 py-3 text-sm"
              >
                <Plus size={16} />
                <span>Nueva Prédica</span>
              </button>
            </div>
          </aside>

          {/* Modal de Confirmación para Eliminar Prédica */}
          {studyToDelete && (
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
                  ¿Estás seguro de que deseas eliminar permanentemente <strong className="text-[var(--sn-text-strong)]">"{studyToDelete.title}"</strong>?
                </p>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setStudyToDelete(null)}
                    className="sn-btn-sec px-4 py-2 text-xs"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onDeleteStudy) onDeleteStudy(studyToDelete.id);
                      setStudyToDelete(null);
                    }}
                    className="px-4 py-2 text-xs bg-[var(--sn-coral)] hover:opacity-90 text-white font-semibold rounded-full transition-all active:scale-95"
                  >
                    Eliminar Definitivamente
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
};

export default Navbar;

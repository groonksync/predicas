import React, { useState } from 'react';
import { 
  Maximize2, 
  Printer, 
  Sun, 
  Moon,
  BookOpen,
  Plus,
  FolderOpen,
  PanelLeftClose,
  Archive,
  ArchiveRestore,
  Trash2,
  Search,
  Sparkles,
  Calendar,
  ChevronRight,
  Lock,
  ShieldCheck
} from 'lucide-react';
import { Topic, Study } from '../types';
import { getDateInfo } from '../utils/dateInfo';
import { BibleBrandIcon } from './BibleBrandIcon';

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
  hasLockPin?: boolean;
  onLockApp?: () => void;
  onConfigureLock?: () => void;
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
  hasLockPin,
  onLockApp,
  onConfigureLock,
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
      <header className="h-14 sm:h-16 bg-white/95 dark:bg-[#0B0B0D]/95 backdrop-blur-2xl border-b border-black/[0.05] dark:border-white/[0.07] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 z-30 select-none font-sans flex-shrink-0 transition-colors duration-200">
        
        {/* Izquierda: Icono limpio de Biblia, Biblioteca y Creación Directa */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="flex items-center gap-2 px-2.5 sm:px-3.5 py-2 rounded-2xl bg-[#F2F4F7] hover:bg-[#E6EAF0] dark:bg-[#141417] dark:hover:bg-[#1D1D22] text-[#0F172A] dark:text-white border border-black/[0.04] dark:border-white/[0.06] transition-all duration-200 active:scale-95 min-w-0"
            title="Abrir biblioteca de temas y prédicas"
          >
            <BibleBrandIcon size={17} className="text-[#0284C7] dark:text-white flex-shrink-0" />
            <span className="font-bold text-xs sm:text-sm truncate max-w-[105px] sm:max-w-[190px]">
              {activeTopicName || "Biblioteca"}
            </span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/12 text-[#0284C7] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8] flex-shrink-0">
              {studies.filter(s => !s.isArchived).length}
            </span>
          </button>

          {/* Botón Directo: Nueva Prédica en 1 clic */}
          <button
            onClick={onAddStudy}
            className="flex items-center justify-center gap-1.5 w-9 h-9 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 rounded-2xl bg-[#F2F4F7] hover:bg-[#E6EAF0] dark:bg-[#141417] dark:hover:bg-[#1D1D22] text-[#0F172A] dark:text-white border border-black/[0.04] dark:border-white/[0.06] text-xs font-bold transition-all duration-200 active:scale-95 whitespace-nowrap flex-shrink-0"
            title="Crear nueva prédica o estudio bíblico"
            aria-label="Nueva Prédica"
          >
            <Plus size={15} className="text-[#0284C7] dark:text-[#38BDF8]" />
            <span className="hidden sm:inline">Nueva Prédica</span>
          </button>

          {/* Indicador del estudio activo */}
          {activeStudyTitle && (
            <div className="hidden lg:flex items-center gap-2 pl-1 text-xs text-[#8E8E93] font-medium truncate max-w-[280px] xl:max-w-[380px]">
              <ChevronRight size={13} className="opacity-50 flex-shrink-0" />
              <span className="truncate text-[#0F172A]/80 dark:text-neutral-300 font-semibold">
                {activeStudyTitle}
              </span>
            </div>
          )}
        </div>

        {/* Derecha: Tema, Bloqueo, Imprimir y Modo Prédica Celestial */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          {/* Toggle rápido de tema en móvil */}
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="sm:hidden w-9 h-9 rounded-2xl bg-[#F2F4F7] dark:bg-[#141417] border border-black/[0.04] dark:border-white/[0.06] text-[#0F172A] dark:text-white flex items-center justify-center active:scale-95"
            title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          {/* Selector de Modo Claro / Oscuro en escritorio/tablet */}
          <div className="hidden sm:flex items-center bg-[#F2F4F7] dark:bg-[#141417] border border-black/[0.04] dark:border-white/[0.06] p-1 rounded-2xl text-xs font-medium">
            <button
              onClick={() => setTheme('light')}
              className={`px-3 py-1.5 rounded-xl transition-all duration-200 whitespace-nowrap flex items-center gap-1.5 ${
                theme === 'light'
                  ? 'bg-white text-[#0F172A] shadow-xs font-bold'
                  : 'text-[#8E8E93] hover:text-[#0F172A] dark:hover:text-white'
              }`}
              title="Modo Claro"
            >
              <Sun size={13} />
              <span>Claro</span>
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`px-3 py-1.5 rounded-xl transition-all duration-200 whitespace-nowrap flex items-center gap-1.5 ${
                theme === 'dark'
                  ? 'bg-[#222227] text-white shadow-xs font-bold'
                  : 'text-[#8E8E93] hover:text-[#0F172A] dark:hover:text-white'
              }`}
              title="Modo Oscuro"
            >
              <Moon size={13} />
              <span>Oscuro</span>
            </button>
          </div>

          {/* Botón de Bloqueo Privado (PIN) */}
          {onLockApp && (
            <button
              type="button"
              onClick={onLockApp}
              onContextMenu={(e) => {
                if (onConfigureLock) {
                  e.preventDefault();
                  onConfigureLock();
                }
              }}
              className={`w-9 h-9 rounded-2xl flex items-center justify-center border transition-all active:scale-95 ${
                hasLockPin
                  ? 'bg-sky-500/10 border-sky-500/25 text-[#0284C7] dark:bg-[#38BDF8]/12 dark:border-[#38BDF8]/25 dark:text-[#38BDF8]'
                  : 'bg-[#F2F4F7] dark:bg-[#141417] border-black/[0.04] dark:border-white/[0.06] text-[#64748B] dark:text-[#8E8E93] hover:text-[#0F172A] dark:hover:text-white'
              }`}
              title={hasLockPin ? 'Bloquear pantalla ahora (clic derecho para cambiar PIN)' : 'Activar bloqueo con PIN'}
            >
              {hasLockPin ? <ShieldCheck size={15} /> : <Lock size={14} />}
            </button>
          )}

          {/* Botón Imprimir */}
          {activeStudyTitle && (
            <button
              onClick={() => (onOpenPrintPreview ? onOpenPrintPreview() : window.print())}
              className="hidden md:flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#0F172A] dark:text-neutral-200 bg-[#F2F4F7] hover:bg-[#E6EAF0] dark:bg-[#141417] dark:hover:bg-[#1D1D22] border border-black/[0.04] dark:border-white/[0.06] rounded-2xl transition-all duration-200 active:scale-95 whitespace-nowrap"
              title="Vista previa de impresión y hoja de púlpito"
            >
              <Printer size={14} className="text-[var(--sn-muted)]" />
              <span>Imprimir</span>
            </button>
          )}

          {/* Modo Prédica (Púlpito) en Acento Celestial */}
          {activeStudyTitle && (
            <button
              onClick={onEnterPulpitMode}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-bold bg-[#0284C7] hover:bg-[#0369A1] text-white dark:bg-[#38BDF8] dark:hover:bg-[#7DD3FC] dark:text-[#04121E] rounded-2xl shadow-sm transition-all duration-200 active:scale-95 whitespace-nowrap"
              title="Abrir Modo Atril / Púlpito a pantalla completa"
            >
              <Maximize2 size={13} />
              <span className="hidden xs:inline sm:inline">Prédica</span>
            </button>
          )}

          {/* Botón circular de cambio de tema */}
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
        </div>
      </header>

      {/* PANEL LATERAL DESLIZABLE (BIBLIOTECA iOS 27 / ESCRITORIO) */}
      {isSidebarOpen && (
        <>
          <div 
            className="fixed inset-0 z-40 bg-[#0f172a]/45 dark:bg-black/65 backdrop-blur-sm transition-opacity duration-200"
            onClick={() => setIsSidebarOpen(false)}
          />

          <aside className="fixed top-0 left-0 bottom-0 w-[88vw] max-w-[400px] bg-[var(--sn-bg)] border-r border-[var(--sn-border)] rounded-r-[28px] sm:rounded-none z-50 shadow-2xl flex flex-col font-sans select-none animate-slideRight overflow-hidden">
            
            {/* Cabecera con safe-area iOS */}
            <div className="px-5 sm:px-6 pt-[max(1.25rem,env(safe-area-inset-top,0px))] pb-4 flex items-start justify-between gap-3">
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

            {/* Acción rápida móvil: Imprimir / Exportar PDF */}
            {activeStudyTitle && (
              <div className="px-5 pb-3 md:hidden">
                <button
                  type="button"
                  onClick={() => {
                    setIsSidebarOpen(false);
                    if (onOpenPrintPreview) onOpenPrintPreview();
                    else window.print();
                  }}
                  className="sn-btn-sec w-full py-2.5 px-4 text-xs flex items-center justify-center gap-2"
                >
                  <Printer size={14} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)]" />
                  <span>Vista previa e Imprimir prédica</span>
                </button>
              </div>
            )}

            {/* Buscador global estilo pill */}
            <div className="px-5 sm:px-6 pb-4">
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
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] space-y-6 scrollbar-none">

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
                          {isActive && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#38BDF8] flex-shrink-0" />}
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
                className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold bg-[#0284C7] text-white dark:bg-[#38BDF8] dark:text-[#04121E] hover:opacity-90 active:scale-[0.98] transition-all shadow-sm"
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

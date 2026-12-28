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
  Lock,
  ShieldCheck,
  Home,
  Bookmark,
  ListOrdered,
  StickyNote,
  BookMarked,
  X
} from 'lucide-react';
import { Topic, Study } from '../types';
import { getDateInfo } from '../utils/dateInfo';
import { BibleBrandIcon } from './BibleBrandIcon';
import { QuickActionKey } from './QuickAccess';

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
  activeView?: 'home' | 'studio';
  onChangeView?: (view: 'home' | 'studio') => void;
  onQuickAction?: (key: QuickActionKey) => void;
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
  activeView = 'studio',
  onChangeView,
  onQuickAction,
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
      <header className="sticky top-0 lg:relative bg-white/95 dark:bg-[#0B0B0D]/95 backdrop-blur-2xl border-b border-black/[0.05] dark:border-white/[0.07] pt-[max(0.5rem,env(safe-area-inset-top,0px))] pb-2 sm:py-2.5 px-2 sm:px-3.5 lg:px-5 min-h-[3.5rem] sm:min-h-[3.75rem] flex items-center justify-between gap-2 z-30 select-none font-sans flex-shrink-0 transition-colors duration-200">
        
        {/* Izquierda: Inicio, Icono limpio de Biblia, Biblioteca y Creación Directa */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          {onChangeView && (
            <button
              type="button"
              onClick={() => onChangeView(activeView === 'home' ? 'studio' : 'home')}
              className={`size-9 rounded-[10px] flex items-center justify-center border transition-colors duration-150 active:not-aria-[haspopup]:translate-y-px flex-shrink-0 ${
                activeView === 'home'
                  ? 'bg-[#115e59] text-white border-[#115e59] dark:bg-[#99f6e4] dark:text-[#042f2e] dark:border-[#99f6e4]'
                  : 'bg-[#F2F4F7] hover:bg-[#E6EAF0] dark:bg-[#141417] dark:hover:bg-[#1D1D22] text-[#0F172A] dark:text-white border-black/[0.06] dark:border-white/[0.08]'
              }`}
              title={activeView === 'home' ? 'Volver al estudio actual' : 'Ir al panel de Inicio'}
              aria-label="Inicio"
            >
              <Home size={16} />
            </button>
          )}
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="flex h-9 items-center gap-2 px-2.5 sm:px-3 rounded-[10px] bg-[#F2F4F7] hover:bg-[#E6EAF0] dark:bg-[#141417] dark:hover:bg-[#1D1D22] text-[#0F172A] dark:text-white border border-black/[0.06] dark:border-white/[0.08] transition-colors duration-150 active:not-aria-[haspopup]:translate-y-px min-w-0"
            title="Abrir biblioteca de temas y prédicas"
          >
            <BibleBrandIcon size={16} className="text-[#0d9488] dark:text-white flex-shrink-0" />
            <span className="font-semibold dark:font-[520] text-xs sm:text-[13px] truncate max-w-[105px] sm:max-w-[190px]">
              {activeTopicName || "Biblioteca"}
            </span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/12 text-[#0d9488] dark:bg-[#99f6e4]/15 dark:text-[#99f6e4] flex-shrink-0 tabular-nums">
              {studies.filter(s => !s.isArchived).length}
            </span>
          </button>

          {/* Botón Directo: Nueva Prédica en 1 clic */}
          <button
            onClick={onAddStudy}
            className="flex items-center justify-center gap-1.5 size-9 sm:w-auto sm:h-9 sm:px-3 rounded-[10px] bg-[#F2F4F7] hover:bg-[#E6EAF0] dark:bg-[#141417] dark:hover:bg-[#1D1D22] text-[#0F172A] dark:text-white border border-black/[0.06] dark:border-white/[0.08] text-xs font-medium dark:font-[460] transition-colors duration-150 active:not-aria-[haspopup]:translate-y-px whitespace-nowrap flex-shrink-0"
            title="Crear nueva prédica o estudio bíblico"
          >
            <Plus size={15} className="text-[#0d9488] dark:text-[#99f6e4]" />
            <span className="hidden sm:inline">Nueva Prédica</span>
          </button>
        </div>

        {/* Centro (Solo Escritorio): Menú de herramientas siempre centrado */}
        {activeView === 'studio' && activeStudyTitle && onQuickAction && (
          <nav className="hidden md:flex md:absolute md:left-1/2 md:-translate-x-1/2 items-center p-0.5 rounded-full bg-[#F2F4F7] dark:bg-[#141417] border border-black/[0.06] dark:border-white/[0.08] gap-0.5 flex-shrink-0">
            {([
              { key: 'buscar', label: 'Buscar', icon: Search },
              { key: 'pasaje', label: 'Pasaje', icon: BookOpen },
              { key: 'citas', label: 'Citas', icon: Bookmark },
              { key: 'bosquejo', label: 'Bosquejo', icon: ListOrdered },
              { key: 'notas', label: 'Notas', icon: StickyNote },
              { key: 'biblia', label: 'Biblia', icon: BookMarked },
            ] as const).map(item => (
              <button
                key={item.key}
                type="button"
                onClick={() => onQuickAction(item.key)}
                className="flex h-7 items-center gap-1.5 px-3 rounded-full text-xs font-medium dark:font-[460] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#115e59] dark:hover:text-[#042f2e] hover:bg-[#99f6e4]/85 transition-all duration-150 ease-out active:not-aria-[haspopup]:translate-y-px whitespace-nowrap"
                title={item.key === 'buscar' ? 'Buscar (⌘K)' : item.label}
              >
                <item.icon size={13} />
                <span className="hidden lg:inline">{item.label}</span>
              </button>
            ))}
          </nav>
        )}

        {/* Derecha: Tema (solo icono), Bloqueo, Imprimir y Modo Prédica */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          {/* Toggle rápido de tema (solo icono en móvil y escritorio) */}
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="size-9 rounded-[10px] bg-[#F2F4F7] hover:bg-[#E6EAF0] dark:bg-[#141417] dark:hover:bg-[#1D1D22] border border-black/[0.06] dark:border-white/[0.08] text-[#0F172A] dark:text-white flex items-center justify-center transition-colors duration-150 active:not-aria-[haspopup]:translate-y-px"
            title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            aria-label={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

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
                  ? 'bg-teal-500/10 border-teal-500/25 text-[#0d9488] dark:bg-[#99f6e4]/12 dark:border-[#99f6e4]/25 dark:text-[#99f6e4]'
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
              <Printer size={14} />
              <span>Imprimir</span>
            </button>
          )}

          {/* Modo Prédica (Púlpito) en Acento Celestial */}
          {activeStudyTitle && (
            <button
              onClick={onEnterPulpitMode}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-bold bg-[#115e59] hover:bg-[#0f766e] text-white dark:bg-[#99f6e4] dark:hover:bg-[#5eead4] dark:text-[#042f2e] rounded-2xl shadow-sm transition-all duration-200 active:scale-95 whitespace-nowrap"
              title="Abrir Modo Atril / Púlpito a pantalla completa"
            >
              <Maximize2 size={13} />
              <span className="hidden xs:inline sm:inline">Prédica</span>
            </button>
          )}
        </div>
      </header>

      {/* PANEL LATERAL DESLIZABLE (BIBLIOTECA DE TEMAS Y PRÉDICAS SIN TRAZOS) */}
      {isSidebarOpen && (
        <>
          <div 
            className="fixed inset-0 z-40 bg-black/40 dark:bg-black/60 backdrop-blur-xs transition-opacity duration-200"
            onClick={() => setIsSidebarOpen(false)}
          />

          <aside className="fixed inset-0 sm:right-auto w-full sm:w-[400px] sm:max-w-[400px] bg-[#F6F7F9] dark:bg-[#060606] sm:border-r border-black/[0.05] dark:border-white/[0.06] z-50 sm:shadow-2xl flex flex-col font-sans select-none animate-fadeIn sm:animate-slideRight">
            
            {/* Cabecera */}
            <div className="px-4 sm:px-6 pt-[max(1rem,calc(env(safe-area-inset-top,0px)+0.65rem))] pb-3.5 sm:pb-4 flex items-center justify-between gap-3 border-b border-black/[0.05] dark:border-white/[0.06] sm:border-b-0">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#64748B] dark:text-[#8E8E93]">Biblioteca</p>
                <h3 className="font-bold text-lg sm:text-xl tracking-tight text-[#0F172A] dark:text-white leading-tight">
                  Mis Estudios
                </h3>
              </div>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="w-10 h-10 sm:w-9 sm:h-9 rounded-full sm:rounded-xl bg-white dark:bg-[#141414] border border-black/[0.06] dark:border-white/[0.08] text-[#0F172A] dark:text-white flex items-center justify-center transition-colors active:scale-95 flex-shrink-0"
                title="Cerrar biblioteca"
                aria-label="Cerrar biblioteca"
              >
                <PanelLeftClose size={17} className="hidden sm:block" />
                <X size={18} className="sm:hidden" />
              </button>
            </div>

            {/* Buscador global */}
            <div className="px-4 sm:px-6 pt-3 sm:pt-0 pb-3 sm:pb-4">
              <div className="relative">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E8E93]" />
                <input
                  type="text"
                  value={studySearch}
                  onChange={(e) => setStudySearch(e.target.value)}
                  placeholder="Buscar por título o pasaje..."
                  className="w-full h-11 sm:h-10 pl-10 pr-3 text-[13px] sm:text-xs rounded-full sm:rounded-xl bg-white dark:bg-[#141414] border border-black/[0.06] dark:border-white/[0.08] text-[#1C1C1E] dark:text-white placeholder:text-[#8E8E93] outline-none transition-colors"
                />
              </div>
            </div>

            {/* Contenido */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pb-6 space-y-6 sm:space-y-7 scrollbar-none">

              {/* CATEGORÍAS */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#8E8E93]">
                    Categorías · {topics.length}
                  </h4>
                  <button
                    onClick={() => setIsAddingTopic(!isAddingTopic)}
                    className="text-[11px] font-bold text-[#636366] dark:text-neutral-300 hover:text-[#1C1C1E] dark:hover:text-white flex items-center gap-1 transition-colors"
                  >
                    <Plus size={12} />
                    <span>Nueva</span>
                  </button>
                </div>

                {isAddingTopic && (
                  <form onSubmit={handleCreateTopic} className="p-3 bg-white dark:bg-[#141414] rounded-2xl space-y-2.5 animate-fadeIn">
                    <input
                      type="text"
                      placeholder="Nombre de la categoría..."
                      value={newTopicName}
                      onChange={(e) => setNewTopicName(e.target.value)}
                      className="w-full text-xs px-3.5 py-2.5 bg-[#F2F3F5] dark:bg-[#131316] rounded-xl text-[#1C1C1E] dark:text-white focus:outline-none"
                      autoFocus
                    />
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setIsAddingTopic(false)} className="px-3 py-1.5 text-xs text-[#8E8E93] font-semibold">
                        Cancelar
                      </button>
                      <button type="submit" className="px-4 py-1.5 text-xs bg-[#1C1C1E] dark:bg-white text-white dark:text-[#121214] font-bold rounded-xl">
                        Guardar
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-1">
                  {topics.map((t) => {
                    const isActive = t.id === activeTopicId;
                    return (
                      <div
                        key={t.id}
                        className={`group flex items-center rounded-xl transition-all duration-200 ${
                          isActive ? 'bg-white dark:bg-[#141414] shadow-xs' : 'hover:bg-white/70 dark:hover:bg-[#1A1A1E]'
                        }`}
                      >
                        <button
                          onClick={() => onSelectTopic(t.id)}
                          className="flex-1 min-w-0 flex items-center gap-3 px-3.5 py-3 text-left"
                        >
                          <span className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            isActive
                              ? 'bg-[#1C1C1E] text-white dark:bg-[#E5E5E5] dark:text-black'
                              : 'bg-[#E9EAEE] dark:bg-[#1B1B1B] text-[#8E8E93]'
                          }`}>
                            <FolderOpen size={14} />
                          </span>
                          <span className={`text-sm truncate ${
                            isActive ? 'font-bold text-[#1C1C1E] dark:text-white' : 'font-medium text-[#48484D] dark:text-neutral-300'
                          }`}>
                            {t.name}
                          </span>
                          {isActive && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#99f6e4] flex-shrink-0" />}
                        </button>
                        {onDeleteTopic && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`¿Eliminar la categoría "${t.name}" y todas sus prédicas?`)) {
                                onDeleteTopic(t.id);
                              }
                            }}
                            className="p-2 mr-2 rounded-lg text-[#8E8E93] opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all"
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
                    className="w-full text-[11px] font-bold py-2 rounded-xl text-[#636366] dark:text-neutral-400 hover:text-[#1C1C1E] dark:hover:text-white bg-black/[0.04] dark:bg-white/[0.05] transition-colors"
                  >
                    Conservar solo «{currentTopic?.name}»
                  </button>
                )}
              </section>

              {/* PRÉDICAS */}
              <section className="space-y-3">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#8E8E93] truncate">
                  Prédicas · {currentTopic?.name || 'Tema'}
                </h4>

                <div className="flex bg-[#E9EAEE] dark:bg-[#141414] p-1 rounded-2xl sm:rounded-xl text-[13px] sm:text-[11px] font-semibold">
                  {([
                    { key: 'activos', label: 'Activos', count: studies.filter(s => !s.isArchived).length },
                    { key: 'archivados', label: 'Archivo', count: studies.filter(s => s.isArchived).length },
                    { key: 'todos', label: 'Todos', count: studies.length },
                  ] as const).map(tab => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStudyFilter(tab.key)}
                      className={`flex-1 h-10 sm:h-auto sm:py-2 rounded-xl sm:rounded-lg transition-all flex items-center justify-center gap-1 ${
                        studyFilter === tab.key
                          ? 'bg-white dark:bg-[#222222] text-[#1C1C1E] dark:text-white shadow-xs'
                          : 'text-[#8E8E93] hover:text-[#1C1C1E] dark:hover:text-white'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="opacity-60 tabular-nums">{tab.count}</span>
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5">
                  {filteredStudies.length === 0 ? (
                    <div className="py-10 text-center text-xs text-[#8E8E93] space-y-2">
                      <Sparkles size={20} className="mx-auto" />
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
                            if (onChangeView) onChangeView('studio');
                            setIsSidebarOpen(false);
                          }}
                          className={`group relative p-4 rounded-2xl cursor-pointer transition-all duration-200 ${
                            isSelected
                              ? 'bg-white dark:bg-[#141414] shadow-md'
                              : 'bg-white/60 dark:bg-[#111111] hover:bg-white dark:hover:bg-[#1A1A1A]'
                          }`}
                        >
                          {isSelected && <span className="absolute left-0 top-4 bottom-4 w-1 rounded-r-full bg-[#1C1C1E] dark:bg-white" />}

                          <div className="flex items-start justify-between gap-2">
                            <h5 className="font-bold text-sm leading-snug text-[#1C1C1E] dark:text-white line-clamp-2">
                              {s.title}
                            </h5>
                            <div className="flex items-center gap-0.5 flex-shrink-0 -mr-1.5 -mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {onToggleArchiveStudy && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); onToggleArchiveStudy(s.id); }}
                                  className="p-1.5 rounded-lg text-[#8E8E93] hover:text-[#1C1C1E] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                                  title={s.isArchived ? 'Restaurar prédica' : 'Archivar prédica'}
                                >
                                  {s.isArchived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
                                </button>
                              )}
                              {onDeleteStudy && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); setStudyToDelete(s); }}
                                  className="p-1.5 rounded-lg text-[#8E8E93] hover:text-red-500 hover:bg-red-500/10"
                                  title="Eliminar prédica"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </div>

                          <p className="text-xs text-[#8E8E93] mt-1 flex items-center gap-1.5">
                            <BookOpen size={11} />
                            <span className="truncate">{s.mainVerse?.reference || 'Sin pasaje central'}</span>
                            <span>·</span>
                            <span className="whitespace-nowrap">{s.outlinePoints.length} pts</span>
                          </p>

                          <div className="mt-3 flex items-center gap-2 flex-wrap">
                            <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-lg ${
                              soon
                                ? 'bg-[#1C1C1E] text-white dark:bg-[#E5E5E5] dark:text-black'
                                : 'bg-black/[0.05] dark:bg-white/[0.07] text-[#636366] dark:text-neutral-300'
                            }`}>
                              <Calendar size={10} />
                              {info.weekday ? `${info.weekday.slice(0, 3)}. ${info.long.replace(/ de \d{4}$/, '')}` : 'Sin fecha'}
                            </span>
                            {info.tone !== 'vacia' && (
                              <span className="text-[10px] font-medium text-[#8E8E93]">{info.message}</span>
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
            <div className="px-4 sm:px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom,0px))] sm:py-4 bg-[#F6F7F9] dark:bg-[#060606] border-t border-black/[0.05] dark:border-white/[0.06] sm:border-t-0">
              <button
                onClick={() => {
                  setIsSidebarOpen(false);
                  onAddStudy();
                }}
                className="w-full h-12 sm:h-auto flex items-center justify-center gap-2 sm:py-3 rounded-2xl text-sm font-bold bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e] hover:opacity-90 active:scale-[0.98] transition-all shadow-sm"
              >
                <Plus size={17} />
                <span>Nueva Prédica</span>
              </button>
            </div>
          </aside>

          {/* Modal de Confirmación para Eliminar Prédica */}
          {studyToDelete && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white dark:bg-[#111111] w-full max-w-sm rounded-3xl p-6 shadow-2xl space-y-4 animate-scaleIn">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-black/[0.05] dark:bg-white/[0.08] text-[#1C1C1E] dark:text-white flex items-center justify-center font-bold">
                    <Trash2 size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-[#1C1C1E] dark:text-white text-sm">¿Eliminar Prédica?</h3>
                    <p className="text-[11px] text-[#8E8E93]">Esta acción no se puede deshacer</p>
                  </div>
                </div>
                <p className="text-xs text-[#636366] dark:text-neutral-300 leading-relaxed">
                  ¿Estás seguro de que deseas eliminar permanentemente <strong className="text-[#1C1C1E] dark:text-white">"{studyToDelete.title}"</strong>?
                </p>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setStudyToDelete(null)}
                    className="px-4 py-2 text-xs font-semibold text-[#8E8E93] hover:text-[#1C1C1E] dark:hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onDeleteStudy) onDeleteStudy(studyToDelete.id);
                      setStudyToDelete(null);
                    }}
                    className="px-4 py-2 text-xs bg-[#1C1C1E] dark:bg-white text-white dark:text-[#121214] font-bold rounded-xl transition-all active:scale-95 shadow-xs"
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

import React, { useState, useEffect } from 'react';
import { 
  Minimize2, 
  Play, 
  Pause, 
  RotateCcw, 
  Clock, 
  ZoomIn, 
  ZoomOut, 
  ArrowLeft, 
  FileText, 
  StickyNote, 
  ListOrdered, 
  BookOpen, 
  Bookmark, 
  CheckCircle2,
  Sparkles,
  Maximize2 as ProjectIcon,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon
} from 'lucide-react';
import { Study, BibleVerse } from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';
import { QuickAccess, BigPreview, PreviewItem } from './QuickAccess';

interface PulpitModeProps {
  study: Study;
  initialTheme?: 'dark' | 'light';
  onThemeChange?: (theme: 'dark' | 'light') => void;
  onExit: () => void;
  onAddVerse?: (verse: BibleVerse) => void;
}

export const PulpitMode: React.FC<PulpitModeProps> = ({ 
  study, 
  initialTheme = 'dark',
  onThemeChange,
  onExit, 
  onAddVerse 
}) => {
  // Cronómetro y meta de tiempo del sermón (en minutos)
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(true);
  const [targetMinutes, setTargetMinutes] = useState<number>(45);
  const [currentTime, setCurrentTime] = useState('');
  
  // Tema sincronizado con la aplicación principal
  const [pulpitTheme, setPulpitTheme] = useState<'dark' | 'light'>(initialTheme);

  useEffect(() => {
    setPulpitTheme(initialTheme);
  }, [initialTheme]);

  const handleSetPulpitTheme = (newTheme: 'dark' | 'light') => {
    setPulpitTheme(newTheme);
    if (onThemeChange) {
      onThemeChange(newTheme);
    }
  };

  // Escala tipográfica para el atril
  const [fontScale, setFontScale] = useState(120);

  // Punto del bosquejo seleccionado
  const [activePointIndex, setActivePointIndex] = useState<number>(0);

  // Cita bíblica actualmente activa: 'main' o verse.id
  const [activeVerseId, setActiveVerseId] = useState<string>('main');

  // MÓDULOS ACTIVOS
  const [modules, setModules] = useState({
    pasaje: true,
    notas: true,
    citas: true,
    bosquejo: true,
    avisos: true,
  });

  const [activePreset, setActivePreset] = useState<'todo' | 'pasaje-notas' | 'pasaje-bosquejo' | 'solo-citas'>('todo');
  const [projectedItem, setProjectedItem] = useState<PreviewItem | null>(null);

  // WakeLock para mantener la pantalla encendida en el atril
  useEffect(() => {
    let wakeLock: any = null;
    const requestLock = async () => {
      try {
        if ('wakeLock' in navigator) {
          wakeLock = await (navigator as any).wakeLock.request('screen');
        }
      } catch {
        // Ignorar si no está soportado
      }
    };
    requestLock();
    return () => {
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
    };
  }, []);

  // Cronómetro en segundo plano
  useEffect(() => {
    let interval: any = null;
    if (isRunning) {
      interval = setInterval(() => {
        setSeconds(s => s + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  // Reloj en vivo
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const clockInterval = setInterval(updateTime, 1000);
    return () => clearInterval(clockInterval);
  }, []);

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercent = Math.min(100, Math.round((seconds / (targetMinutes * 60)) * 100));

  const toggleModule = (mod: keyof typeof modules) => {
    setModules(prev => ({ ...prev, [mod]: !prev[mod] }));
  };

  const applyPreset = (presetKey: 'todo' | 'pasaje-notas' | 'pasaje-bosquejo' | 'solo-citas') => {
    setActivePreset(presetKey);
    if (presetKey === 'pasaje-notas') {
      setModules({ pasaje: true, notas: true, citas: false, bosquejo: false, avisos: false });
    } else if (presetKey === 'pasaje-bosquejo') {
      setModules({ pasaje: true, notas: false, citas: false, bosquejo: true, avisos: false });
    } else if (presetKey === 'solo-citas') {
      setModules({ pasaje: false, notas: false, citas: true, bosquejo: false, avisos: false });
    } else {
      setModules({ pasaje: true, notas: true, citas: true, bosquejo: true, avisos: true });
    }
  };

  const isMainActive = activeVerseId === 'main';
  const currentActiveVerse: BibleVerse = isMainActive
    ? study.mainVerse
    : study.relatedVerses.find(v => v.id === activeVerseId) || study.mainVerse;

  const isLight = pulpitTheme === 'light';

  return (
    <div
      className={`fixed inset-0 z-50 overflow-y-auto flex flex-col font-sans select-none ${
        isLight ? 'bg-[#f3f4f6] text-[#18181b]' : 'bg-[#080809] text-[#e4e4e7]'
      }`}
    >
      
      {/* 1. BARRA SUPERIOR DE CONTROL DEL PÚLPITO */}
      <header className={`sticky top-0 backdrop-blur-xl px-3.5 sm:px-6 lg:px-8 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 z-20 border-b ${
        isLight ? 'bg-[#f3f4f6]/92 border-[#eaedf2]' : 'bg-[#080809]/92 border-[#202023]'
      }`}>
        
        {/* Izquierda: Reloj, Cronómetro y Meta */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
          <div className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full text-xs font-bold whitespace-nowrap border ${
            isLight ? 'bg-white border-[#eaedf2] text-[#09090b]' : 'bg-[#111113] border-[#202023] text-[#f4f4f5]'
          }`}>
            <Clock size={13} className={isLight ? 'text-[#0EA5E9]' : 'text-[#38BDF8]'} />
            <span className="font-mono tracking-wide tabular-nums">{currentTime}</span>
          </div>

          <div className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full whitespace-nowrap border ${
            isLight ? 'bg-white border-[#eaedf2] text-[#09090b]' : 'bg-[#111113] border-[#202023] text-[#f4f4f5]'
          }`}>
            <span className="font-mono text-xs sm:text-sm font-extrabold tracking-wider tabular-nums">
              {formatTimer(seconds)}
            </span>
            <button
              onClick={() => setIsRunning(!isRunning)}
              className={`p-1 rounded-full transition-colors ${isLight ? 'hover:bg-black/5' : 'hover:bg-white/10'}`}
              title={isRunning ? "Pausar cronómetro" : "Iniciar cronómetro"}
            >
              {isRunning ? <Pause size={13} /> : <Play size={13} />}
            </button>
            <button
              onClick={() => { setSeconds(0); setIsRunning(false); }}
              className="p-1 rounded-full opacity-60 hover:opacity-100 transition-opacity"
              title="Reiniciar cronómetro"
            >
              <RotateCcw size={13} />
            </button>

            {/* Selector rápido de meta de tiempo */}
            <div className="hidden sm:flex items-center gap-1 pl-1">
              {[30, 45, 60].map(m => (
                <button
                  key={m}
                  onClick={() => setTargetMinutes(m)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-all tabular-nums ${
                    targetMinutes === m
                      ? 'bg-[#38BDF8] text-[#082F49]'
                      : 'opacity-55 hover:opacity-100'
                  }`}
                  title={`Meta de ${m} minutos`}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Centro: Navegador Rápido de Puntos del Bosquejo */}
        {study.outlinePoints.length > 0 && (
          <div className={`hidden xl:flex items-center gap-2 px-2.5 py-1 rounded-full border ${
            isLight ? 'bg-white border-[#eaedf2]' : 'bg-[#111113] border-[#202023]'
          }`}>
            <button
              onClick={() => setActivePointIndex(prev => Math.max(0, prev - 1))}
              disabled={activePointIndex <= 0}
              className={`p-1.5 rounded-full disabled:opacity-30 transition-colors ${isLight ? 'hover:bg-black/5' : 'hover:bg-white/10'}`}
              title="Punto anterior"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="text-xs font-bold px-2 truncate max-w-[260px] tabular-nums">
              Punto {activePointIndex + 1}/{study.outlinePoints.length}: {study.outlinePoints[activePointIndex]?.title}
            </span>
            <button
              onClick={() => setActivePointIndex(prev => Math.min(study.outlinePoints.length - 1, prev + 1))}
              disabled={activePointIndex >= study.outlinePoints.length - 1}
              className={`p-1.5 rounded-full disabled:opacity-30 transition-colors ${isLight ? 'hover:bg-black/5' : 'hover:bg-white/10'}`}
              title="Siguiente punto"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}

        {/* Derecha: Zoom, Salir y Botón circular de Tema */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Control de tamaño de letra */}
          <div className={`hidden sm:flex items-center rounded-full p-1 text-xs font-bold gap-0.5 border ${
            isLight ? 'bg-white border-[#eaedf2]' : 'bg-[#111113] border-[#202023]'
          }`}>
            <button
              onClick={() => setFontScale(Math.max(80, fontScale - 15))}
              className="px-2 py-1 opacity-75 hover:opacity-100 active:scale-90 transition-all whitespace-nowrap rounded-full"
              title="Reducir tamaño de letra"
            >
              <ZoomOut size={14} className="inline mr-0.5" />
              <span>A-</span>
            </button>
            <span className="px-2 font-mono text-xs font-bold min-w-[48px] text-center tabular-nums">{fontScale}%</span>
            <button
              onClick={() => setFontScale(Math.min(220, fontScale + 15))}
              className="px-2 py-1 opacity-75 hover:opacity-100 active:scale-90 transition-all whitespace-nowrap rounded-full"
              title="Aumentar tamaño de letra"
            >
              <ZoomIn size={14} className="inline mr-0.5" />
              <span>A+</span>
            </button>
          </div>

          <button
            onClick={onExit}
            className={`flex items-center gap-1.5 px-3.5 sm:px-4 h-[36px] sm:h-auto sm:py-2 rounded-full text-xs font-semibold transition-all active:scale-95 whitespace-nowrap ${
              isLight ? 'bg-[#0EA5E9] text-white hover:bg-[#38BDF8]' : 'bg-[#38BDF8] text-[#082F49] hover:bg-[#7DD3FC]'
            }`}
          >
            <Minimize2 size={13} />
            <span className="hidden sm:inline">Salir del Púlpito</span>
            <span className="sm:hidden">Salir</span>
          </button>

          <button
            type="button"
            onClick={() => handleSetPulpitTheme(isLight ? 'dark' : 'light')}
            className={`w-[36px] h-[36px] sm:w-[38px] sm:h-[38px] rounded-full border flex items-center justify-center transition-all active:scale-95 ${
              isLight
                ? 'bg-white border-[#eaedf2] hover:border-[#dde2ea] text-[#18181b]'
                : 'bg-[#111113] border-[#202023] hover:border-[#2c2c31] text-[#e4e4e7]'
            }`}
            title={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
          >
            {isLight ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </header>

      {/* Barra sutil de progreso del tiempo del sermón */}
      <div className={`w-full h-1 ${isLight ? 'bg-[#e8ecf1]' : 'bg-[#1e1f23]'}`}>
        <div
          className={`h-full transition-all duration-500 ${isLight ? 'bg-[#0EA5E9]' : 'bg-[#38BDF8]'}`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* 2. BARRA DE COORDINACIÓN MODULAR (Flujo natural en móvil para más espacio de lectura, sticky en escritorio) */}
      <nav className={`px-3.5 sm:px-6 lg:px-8 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 z-10 lg:sticky lg:top-[62px] backdrop-blur-md border-b ${
        isLight ? 'bg-[#f3f4f6]/92 border-[#eaedf2]' : 'bg-[#080809]/92 border-[#202023]'
      }`}>
        
        {/* Fila rápida móvil: Zoom tipográfico + Stepper de puntos */}
        <div className="flex sm:hidden items-center justify-between gap-2">
          <div className={`flex items-center rounded-full p-0.5 text-xs font-bold border ${
            isLight ? 'bg-white border-[#eaedf2]' : 'bg-[#111113] border-[#202023]'
          }`}>
            <button
              onClick={() => setFontScale(Math.max(80, fontScale - 15))}
              className="px-2.5 py-1 opacity-80 active:scale-90 rounded-full"
            >
              A-
            </button>
            <span className="px-1.5 font-mono text-[11px] font-bold tabular-nums">{fontScale}%</span>
            <button
              onClick={() => setFontScale(Math.min(220, fontScale + 15))}
              className="px-2.5 py-1 opacity-80 active:scale-90 rounded-full"
            >
              A+
            </button>
          </div>

          {study.outlinePoints.length > 0 && (
            <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-xs ${
              isLight ? 'bg-white border-[#eaedf2]' : 'bg-[#111113] border-[#202023]'
            }`}>
              <button
                onClick={() => setActivePointIndex(prev => Math.max(0, prev - 1))}
                disabled={activePointIndex <= 0}
                className="p-1 rounded-full disabled:opacity-30"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="text-[11px] font-bold px-1 tabular-nums">
                Pt {activePointIndex + 1}/{study.outlinePoints.length}
              </span>
              <button
                onClick={() => setActivePointIndex(prev => Math.min(study.outlinePoints.length - 1, prev + 1))}
                disabled={activePointIndex >= study.outlinePoints.length - 1}
                className="p-1 rounded-full disabled:opacity-30"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>

        <div className={`grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1 p-1 rounded-[18px] sm:rounded-full text-[11px] sm:text-xs border ${
          isLight ? 'bg-white border-[#eaedf2]' : 'bg-[#111113] border-[#202023]'
        }`}>
          {([
            { key: 'pasaje-notas', label: 'Pasaje + Notas', icon: Sparkles },
            { key: 'pasaje-bosquejo', label: 'Pasaje + Bosquejo' },
            { key: 'solo-citas', label: 'Solo Citas' },
            { key: 'todo', label: 'Todo' },
          ] as const).map(p => (
            <button
              key={p.key}
              onClick={() => applyPreset(p.key)}
              className={`px-2.5 sm:px-3.5 py-1.5 rounded-full font-semibold transition-all flex items-center justify-center gap-1 whitespace-nowrap ${
                activePreset === p.key
                  ? 'bg-[#38BDF8] text-[#082F49] font-bold'
                  : 'opacity-65 hover:opacity-100'
              }`}
            >
              {'icon' in p && p.icon && <p.icon size={12} />}
              <span>{p.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 py-0.5">
          {[
            { key: 'pasaje' as const, label: 'Pasaje', icon: BookOpen },
            { key: 'notas' as const, label: 'Notas y Léxico', icon: FileText },
            { key: 'citas' as const, label: `Citas (${study.relatedVerses.length})`, icon: Bookmark },
            { key: 'bosquejo' as const, label: `Bosquejo (${study.outlinePoints.length})`, icon: ListOrdered },
            ...(study.quickNotes.length > 0
              ? [{ key: 'avisos' as const, label: `Avisos (${study.quickNotes.length})`, icon: StickyNote }]
              : []),
          ].map(({ key, label, icon: Icon }) => {
            const active = modules[key];
            return (
              <button
                key={key}
                onClick={() => toggleModule(key)}
                className={`px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all flex items-center gap-1.5 active:scale-95 whitespace-nowrap border tabular-nums ${
                  active
                    ? isLight
                      ? 'bg-[#0EA5E9] text-white border-transparent'
                      : 'bg-[#38BDF8] text-[#082F49] border-transparent font-bold'
                    : isLight
                      ? 'bg-white border-[#eaedf2] text-[#6b7280] hover:border-[#dde2ea]'
                      : 'bg-[#111113] border-[#202023] text-[#8c8c94] hover:border-[#2c2c31]'
                }`}
              >
                <Icon size={12} className="sm:w-[13px] sm:h-[13px]" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* 3. ESCENARIO DE PÚLPITO BENTO */}
      <main 
        className={`flex-1 w-full px-3.5 sm:px-6 lg:px-8 py-5 sm:py-6 pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))] sm:pb-32 space-y-5 sm:space-y-6 ${
          isLight ? 'bg-[#f3f4f6] text-[#18181b]' : 'bg-[#080809] text-[#e4e4e7]'
        }`}
      >
        {(modules.pasaje || modules.notas) && (
          <div className={`w-full grid gap-5 ${
            modules.pasaje && modules.notas ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
          }`}>
            
            {modules.pasaje && (
              <section className={`rounded-[26px] p-6 sm:p-8 flex flex-col justify-between border ${
                isLight
                  ? 'bg-[#38BDF8] border-[#7DD3FC] text-[#082F49]'
                  : 'bg-[#13161B] border-[#38BDF8]/30 text-[#f4f4f5]'
              }`}>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em]">
                        {currentActiveVerse.reference || 'Sin Pasaje Asignado'}
                      </span>
                      {isMainActive ? (
                        <span className={`text-[10px] px-3 py-1 font-bold rounded-full uppercase tracking-wider whitespace-nowrap ${
                          isLight ? 'bg-[#0EA5E9] text-white' : 'bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/30'
                        }`}>
                          Pasaje Base
                        </span>
                      ) : (
                        <button
                          onClick={() => setActiveVerseId('main')}
                          className={`flex items-center gap-1.5 text-xs px-3.5 py-1.5 font-bold rounded-full active:scale-95 transition-all whitespace-nowrap ${
                            isLight ? 'bg-[#0EA5E9] text-white' : 'bg-[#38BDF8] text-[#082F49]'
                          }`}
                        >
                          <ArrowLeft size={12} />
                          <span>Volver al Base</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {currentActiveVerse.text && (
                        <button
                          onClick={() => setProjectedItem({
                            id: currentActiveVerse.id,
                            kind: 'verse',
                            label: `${isMainActive ? 'Pasaje Base Central' : 'Cita de Apoyo'} · ${currentActiveVerse.version}`,
                            title: currentActiveVerse.reference,
                            body: currentActiveVerse.text
                          })}
                          className={`flex items-center gap-1.5 text-xs px-3.5 py-1.5 font-semibold rounded-full transition-all active:scale-95 whitespace-nowrap border ${
                            isLight
                              ? 'bg-white/55 border-white/75 text-[#082F49] hover:bg-white/80'
                              : 'bg-white/[0.06] border-white/[0.12] text-[#f4f4f5] hover:bg-white/[0.12]'
                          }`}
                        >
                          <ProjectIcon size={13} />
                          <span>Proyectar</span>
                        </button>
                      )}
                      <span className={`text-xs px-3 py-1 font-bold rounded-full border ${
                        isLight
                          ? 'bg-white/55 border-white/75 text-[#082F49]'
                          : 'bg-white/[0.06] border-white/[0.12] text-[#38BDF8]'
                      }`}>
                        {currentActiveVerse.version}
                      </span>
                    </div>
                  </div>

                  <p 
                    className="font-serif font-medium leading-relaxed tracking-normal select-text"
                    style={{ fontSize: `calc(2.15rem * ${fontScale / 100})`, lineHeight: 1.4 }}
                  >
                    “{currentActiveVerse.text}”
                  </p>
                </div>

                {currentActiveVerse.notes && (
                  <div className={`mt-5 p-3.5 rounded-[14px] text-sm border ${
                    isLight
                      ? 'bg-white/55 border-white/75 text-[#082F49]'
                      : 'bg-white/[0.05] border-white/[0.1] text-[#e4e4e7]'
                  }`}>
                    <span className="font-bold">Nota de cita:</span> {currentActiveVerse.notes}
                  </div>
                )}
              </section>
            )}

            {modules.notas && (
              <section className={`rounded-[26px] p-6 sm:p-8 flex flex-col justify-between border ${
                isLight ? 'bg-white border-[#eaedf2]' : 'bg-[#111113] border-[#202023]'
              }`}>
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-2.5">
                      <FileText size={18} className={isLight ? 'text-[#0EA5E9]' : 'text-[#38BDF8]'} />
                      <h3 className="text-sm font-bold uppercase tracking-wider">
                        Notas Exegéticas y Apuntes Teológicos
                      </h3>
                    </div>
                    {study.detailedNotes && (
                      <button
                        onClick={() => setProjectedItem({
                          id: 'exegesis',
                          kind: 'exegesis',
                          label: 'Notas Exegéticas y Léxico',
                          title: 'Apuntes Teológicos',
                          body: study.detailedNotes,
                          markdown: true
                        })}
                        className={`flex items-center gap-1.5 text-xs px-3.5 py-1.5 font-semibold rounded-full border transition-all whitespace-nowrap ${
                          isLight
                            ? 'bg-[#f4f6f8] border-[#dde2ea] text-[#09090b] hover:border-[#0EA5E9]'
                            : 'bg-[#171719] border-[#2c2c31] text-[#f4f4f5] hover:border-[#38BDF8]'
                        }`}
                      >
                        <ProjectIcon size={12} />
                        <span>Ver en Grande</span>
                      </button>
                    )}
                  </div>

                  <div 
                    className="font-sans font-medium leading-relaxed space-y-2 select-text"
                    style={{ fontSize: `calc(1.15rem * ${fontScale / 100})`, lineHeight: 1.6 }}
                  >
                    {study.detailedNotes ? (
                      <MarkdownRenderer content={study.detailedNotes} />
                    ) : (
                      <div className="py-8 text-center text-xs opacity-50">
                        No hay notas exegéticas o apuntes registrados para este estudio.
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

          </div>
        )}

        {/* CITAS COMPLEMENTARIAS */}
        {modules.citas && study.relatedVerses.length > 0 && (
          <section className="w-full space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2 opacity-70">
                <Bookmark size={15} className={isLight ? 'text-[#0EA5E9]' : 'text-[#38BDF8]'} />
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  Citas Bíblicas de Referencia ({study.relatedVerses.length})
                </h3>
              </div>
              <span className="text-xs opacity-60">
                Toca cualquier cita para colocarla en el visor principal
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {study.relatedVerses.map(verse => {
                const isSelected = activeVerseId === verse.id;
                return (
                  <button
                    key={verse.id}
                    onClick={() => setActiveVerseId(verse.id)}
                    className={`p-5 rounded-[20px] text-left transition-all active:scale-[0.99] flex flex-col justify-between border ${
                      isSelected
                        ? isLight
                          ? 'bg-[#0EA5E9] text-white border-transparent'
                          : 'bg-[#38BDF8] text-[#082F49] border-transparent'
                        : isLight
                          ? 'bg-white border-[#eaedf2] hover:border-[#dde2ea]'
                          : 'bg-[#111113] border-[#202023] hover:border-[#2c2c31]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-sm sm:text-base truncate">
                          {verse.reference}
                        </span>
                        <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                          isSelected
                            ? isLight ? 'bg-white/15 text-white' : 'bg-[#082F49]/15 text-[#082F49]'
                            : isLight ? 'bg-[#f4f6f8] text-[#6b7280]' : 'bg-[#171719] text-[#8c8c94]'
                        }`}>
                          {verse.version}
                        </span>
                      </div>
                      <p 
                        className="leading-relaxed line-clamp-3 opacity-85"
                        style={{ fontSize: `calc(0.92rem * ${fontScale / 100})`, lineHeight: 1.5 }}
                      >
                        “{verse.text}”
                      </p>
                    </div>
                    <div className="text-[10px] mt-3 font-bold opacity-75">
                      {isSelected ? '● En visor principal' : 'Tocar para mostrar'}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* BOSQUEJO Y AVISOS */}
        {(modules.bosquejo || modules.avisos) && (
          <div className={`w-full grid gap-5 ${
            modules.bosquejo && modules.avisos && study.quickNotes.length > 0 ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
          }`}>
            
            {modules.bosquejo && (
              <div className={modules.avisos && study.quickNotes.length > 0 ? 'lg:col-span-8 space-y-4' : 'w-full space-y-4'}>
                <div className="flex items-center justify-between px-1 opacity-70">
                  <div className="flex items-center gap-2">
                    <ListOrdered size={16} className={isLight ? 'text-[#0EA5E9]' : 'text-[#38BDF8]'} />
                    <h3 className="text-xs font-bold uppercase tracking-wider">
                      Puntos del Bosquejo ({study.outlinePoints.length})
                    </h3>
                  </div>
                  <span className="text-xs">Toca para enfocar la exposición</span>
                </div>

                <div className="space-y-3.5">
                  {study.outlinePoints.map((point, idx) => {
                    const isSelected = activePointIndex === idx;
                    return (
                      <div
                        key={point.id}
                        onClick={() => setActivePointIndex(idx)}
                        className={`p-6 sm:p-7 rounded-[24px] transition-all cursor-pointer border ${
                          isSelected
                            ? isLight
                              ? 'bg-[#0EA5E9] text-white border-transparent'
                              : 'bg-[#13161B] text-[#f4f4f5] border-[#38BDF8]/45'
                            : isLight
                              ? 'bg-white border-[#eaedf2] text-[#09090b] hover:border-[#dde2ea]'
                              : 'bg-[#111113] border-[#202023] text-[#f4f4f5] hover:border-[#2c2c31]'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                          <div className="flex items-center gap-3">
                            <span className={`w-8 h-8 rounded-[10px] font-bold text-sm flex items-center justify-center flex-shrink-0 tabular-nums ${
                              isSelected
                                ? 'bg-[#38BDF8] text-[#082F49]'
                                : isLight ? 'bg-[#0EA5E9]/10 text-[#0EA5E9]' : 'bg-[#38BDF8]/15 text-[#38BDF8]'
                            }`}>
                              {point.number}
                            </span>
                            {isSelected && (
                              <span className="flex items-center gap-1.5 text-xs font-bold text-[#38BDF8]">
                                <CheckCircle2 size={14} />
                                <span>En exposición</span>
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            {point.scriptureRef && (
                              <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                                isSelected
                                  ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                                  : isLight ? 'bg-[#f4f6f8] text-[#0EA5E9]' : 'bg-[#171719] text-[#38BDF8]'
                              }`}>
                                {point.scriptureRef}
                              </span>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setProjectedItem({
                                  id: point.id,
                                  kind: 'point',
                                  label: `Punto ${point.number}${point.scriptureRef ? ` · ${point.scriptureRef}` : ''}`,
                                  title: point.title,
                                  body: point.content
                                });
                              }}
                              className="p-2 rounded-full opacity-70 hover:opacity-100 transition-opacity"
                              title="Proyectar punto a pantalla completa"
                            >
                              <ProjectIcon size={14} />
                            </button>
                          </div>
                        </div>

                        <h4 
                          className="font-extrabold mb-2 tracking-[-0.02em]"
                          style={{ fontSize: `calc(1.45rem * ${fontScale / 100})`, lineHeight: 1.25 }}
                        >
                          {point.title}
                        </h4>

                        <p 
                          className="leading-relaxed font-medium opacity-90"
                          style={{ fontSize: `calc(1.12rem * ${fontScale / 100})`, lineHeight: 1.6 }}
                        >
                          {point.content}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {modules.avisos && study.quickNotes.length > 0 && (
              <div className={modules.bosquejo ? 'lg:col-span-4 space-y-4' : 'w-full space-y-4'}>
                <div className="flex items-center gap-2 px-1 opacity-70">
                  <StickyNote size={16} className={isLight ? 'text-[#0EA5E9]' : 'text-[#38BDF8]'} />
                  <h3 className="text-xs font-bold uppercase tracking-wider">
                    Avisos de Púlpito ({study.quickNotes.length})
                  </h3>
                </div>

                <div className="space-y-3">
                  {study.quickNotes.map((note) => (
                    <div
                      key={note.id}
                      className={`rounded-[20px] p-5 flex flex-col justify-between border ${
                        isLight ? 'bg-white border-[#eaedf2]' : 'bg-[#111113] border-[#202023]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                          isLight
                            ? 'bg-[#0EA5E9]/10 text-[#0EA5E9]'
                            : 'bg-[#38BDF8]/15 text-[#38BDF8]'
                        }`}>
                          {note.tag || 'RECORDATORIO'}
                        </span>
                        <span className="text-[11px] opacity-60 font-semibold tabular-nums">{note.createdAt}</span>
                      </div>
                      <p 
                        className="font-bold leading-relaxed"
                        style={{ fontSize: `calc(1.05rem * ${fontScale / 100})`, lineHeight: 1.5 }}
                      >
                        {note.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}
      </main>

      {!projectedItem && (
        <QuickAccess study={study} onAddVerse={onAddVerse} variant="pulpit" />
      )}

      {projectedItem && (
        <BigPreview
          items={[projectedItem]}
          index={0}
          onIndexChange={() => {}}
          onClose={() => setProjectedItem(null)}
          initialTheme="dark"
        />
      )}
    </div>
  );
};

export default PulpitMode;

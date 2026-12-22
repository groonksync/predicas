import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Sparkles, ArrowRight, ListOrdered, BookMarked, ShieldCheck, Clock } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { StudyCanvas } from './components/StudyCanvas';
import { RightNotesPanel } from './components/RightNotesPanel';
import { PulpitMode } from './components/PulpitMode';
import { VerseModal } from './components/VerseModal';
import { ImageModal } from './components/ImageModal';
import { CreateStudyModal } from './components/CreateStudyModal';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { QuickAccess } from './components/QuickAccess';
import { LockScreen } from './components/LockScreen';
import { INITIAL_TOPICS, INITIAL_STUDIES } from './data/initialData';
import { Topic, Study, BibleVerse } from './types';

export const App: React.FC = () => {
  // Theme state: 'light' (default Finanzas) | 'dark'
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('study_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const CLEAN_VERSION = 'v3_empty_clean';
  if (typeof window !== 'undefined' && localStorage.getItem('study_platform_version') !== CLEAN_VERSION) {
    localStorage.setItem('study_platform_version', CLEAN_VERSION);
    localStorage.removeItem('study_data_map');
    localStorage.removeItem('study_active_study');
  }

  const [topics, setTopics] = useState<Topic[]>(() => {
    const saved = localStorage.getItem('study_topics');
    return saved ? JSON.parse(saved) : INITIAL_TOPICS;
  });

  const [activeTopicId, setActiveTopicId] = useState<string>(() => {
    return localStorage.getItem('study_active_topic') || 'salvacion';
  });

  const [studiesMap, setStudiesMap] = useState<Record<string, Study[]>>(() => {
    const saved = localStorage.getItem('study_data_map');
    if (!saved) return INITIAL_STUDIES;
    try {
      return JSON.parse(saved);
    } catch {
      return INITIAL_STUDIES;
    }
  });

  const [activeStudyId, setActiveStudyId] = useState<string>(() => {
    const currentList = studiesMap[activeTopicId] || [];
    return currentList[0]?.id || '';
  });

  const [isOutlineOpen, setIsOutlineOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [isPulpitMode, setIsPulpitMode] = useState(false);

  const [verseModalOpen, setVerseModalOpen] = useState(false);
  const [isVerseModalForMain, setIsVerseModalForMain] = useState(false);
  const [isCreateStudyModalOpen, setIsCreateStudyModalOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [imageModalData, setImageModalData] = useState<{ url: string; title: string } | null>(null);

  // Bloqueo privado con PIN (estilo Finanzas /acceso)
  const [lockPin, setLockPin] = useState<string>(() => localStorage.getItem('predicas_lock_pin') || '');
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const pin = localStorage.getItem('predicas_lock_pin');
    return Boolean(pin) && localStorage.getItem('predicas_locked') !== 'false';
  });
  const [isSettingUpLock, setIsSettingUpLock] = useState(false);

  useEffect(() => {
    localStorage.setItem('study_theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.setAttribute('data-theme', theme);
    document.body.style.backgroundColor = theme === 'dark' ? '#080809' : '#f3f4f6';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#080809' : '#f3f4f6');
    }
  }, [theme]);

  useEffect(() => {
    if (activeStudyId) {
      localStorage.setItem('study_active_study', activeStudyId);
    }
  }, [activeStudyId]);

  useEffect(() => {
    localStorage.setItem('study_topics', JSON.stringify(topics));
  }, [topics]);

  useEffect(() => {
    localStorage.setItem('study_active_topic', activeTopicId);
  }, [activeTopicId]);

  useEffect(() => {
    localStorage.setItem('study_data_map', JSON.stringify(studiesMap));
  }, [studiesMap]);

  const currentTopic = topics.find(t => t.id === activeTopicId) || topics[0];
  const currentStudies = studiesMap[activeTopicId] || [];
  const currentStudy = currentStudies.find(s => s.id === activeStudyId) || currentStudies[0] || null;

  const handleUpdateStudy = (updated: Study) => {
    setStudiesMap(prev => {
      const topicStudies = prev[activeTopicId] || [];
      const newTopicStudies = topicStudies.map(s => s.id === updated.id ? updated : s);
      return {
        ...prev,
        [activeTopicId]: newTopicStudies
      };
    });
  };

  const handleToggleArchiveStudy = (studyId: string) => {
    setStudiesMap(prev => {
      const topicStudies = prev[activeTopicId] || [];
      const newTopicStudies = topicStudies.map(s => {
        if (s.id === studyId) {
          return { ...s, isArchived: !s.isArchived };
        }
        return s;
      });
      return {
        ...prev,
        [activeTopicId]: newTopicStudies
      };
    });
  };

  const handleDeleteStudy = (studyId: string) => {
    setStudiesMap(prev => {
      const topicStudies = prev[activeTopicId] || [];
      const filtered = topicStudies.filter(s => s.id !== studyId);
      
      if (activeStudyId === studyId) {
        const nextActive = filtered.find(s => !s.isArchived) || filtered[0] || null;
        setActiveStudyId(nextActive ? nextActive.id : '');
      }

      return {
        ...prev,
        [activeTopicId]: filtered
      };
    });
  };

  const handleAddTopic = (name: string, description: string) => {
    const newId = `topic-${Date.now()}`;
    const newTopic: Topic = {
      id: newId,
      name,
      description: description || 'Estudio temático de las Escrituras',
      colorBadge: 'amber',
      iconName: 'BookOpen'
    };

    const initialStudy: Study = {
      id: `study-${Date.now()}`,
      topicId: newId,
      title: `${name}: Fundamento Bíblico`,
      subtitle: 'Introducción al estudio y pasajes clave',
      date: new Date().toISOString().split('T')[0],
      mainVerse: {
        id: `mv-${Date.now()}`,
        reference: '2 Timoteo 3:16-17',
        version: 'RVR1960',
        text: 'Toda la Escritura es inspirada por Dios, y útil para enseñar, para redargüir, para corregir, para instruir en justicia.'
      },
      relatedVerses: [],
      outlinePoints: [
        {
          id: `p-${Date.now()}-1`,
          number: 1,
          title: '1. Introducción al Principio Divino',
          scriptureRef: '',
          content: 'Escribe aquí la base y propósito del mensaje...'
        }
      ],
      detailedNotes: '',
      images: [],
      videos: [],
      quickNotes: []
    };

    setTopics([...topics, newTopic]);
    setStudiesMap(prev => ({
      ...prev,
      [newId]: [initialStudy]
    }));
    setActiveTopicId(newId);
    setActiveStudyId(initialStudy.id);
  };

  // Elimina una categoría con todas sus prédicas
  const handleDeleteTopic = (topicId: string) => {
    const remaining = topics.filter(t => t.id !== topicId);
    setTopics(remaining);
    setStudiesMap(prev => {
      const copy = { ...prev };
      delete copy[topicId];
      return copy;
    });
    if (activeTopicId === topicId) {
      const next = remaining[0];
      setActiveTopicId(next ? next.id : '');
      const nextStudy = next ? (studiesMap[next.id] || [])[0] : undefined;
      setActiveStudyId(nextStudy ? nextStudy.id : '');
    }
  };

  // Conserva únicamente la categoría indicada
  const handleKeepOnlyTopic = (topicId: string) => {
    const keep = topics.filter(t => t.id === topicId);
    setTopics(keep);
    setStudiesMap(prev => (prev[topicId] ? { [topicId]: prev[topicId] } : {}));
    setActiveTopicId(topicId);
    const first = (studiesMap[topicId] || [])[0];
    setActiveStudyId(first ? first.id : '');
  };

  const handleCreateTopicOnly = (name: string): string => {
    const newId = `topic-${Date.now()}`;
    const newTopic: Topic = {
      id: newId,
      name: name.trim(),
      description: 'Estudio temático de las Escrituras',
      colorBadge: 'blue',
      iconName: 'BookOpen'
    };
    setTopics(prev => [...prev, newTopic]);
    setStudiesMap(prev => ({
      ...prev,
      [newId]: []
    }));
    return newId;
  };

  const handleAddStudy = () => {
    setIsCreateStudyModalOpen(true);
  };

  const handleConfirmCreateStudy = (newStudy: Study, topicId: string) => {
    setStudiesMap(prev => ({
      ...prev,
      [topicId]: [newStudy, ...(prev[topicId] || [])]
    }));
    setActiveTopicId(topicId);
    setActiveStudyId(newStudy.id);
  };

  // Cargar un estudio modelo completo con 1 clic para explorar todas las herramientas
  const handleLoadSampleStudy = () => {
    const sampleStudy: Study = {
      id: `study-sample-${Date.now()}`,
      topicId: activeTopicId,
      title: 'El Regalo Inmerecido de la Gracia',
      subtitle: 'Exposición homilética sobre la salvación por medio de la fe y no por obras',
      date: new Date().toISOString().split('T')[0],
      mainVerse: {
        id: 'mv-sample',
        reference: 'Efesios 2:8-9',
        version: 'RVR1960',
        text: 'Porque por gracia sois salvos por medio de la fe; y esto no de vosotros, pues es don de Dios; no por obras, para que nadie se gloríe.'
      },
      relatedVerses: [
        {
          id: 'rv-1',
          reference: 'Romanos 5:8',
          version: 'RVR1960',
          text: 'Mas Dios muestra su amor para con nosotros, en que siendo aún pecadores, Cristo murió por nosotros.'
        },
        {
          id: 'rv-2',
          reference: 'Tito 3:5',
          version: 'RVR1960',
          text: 'Nos salvó, no por obras de justicia que nosotros hubiéramos hecho, sino por su misericordia.'
        }
      ],
      outlinePoints: [
        {
          id: 'pt-1',
          number: 1,
          title: 'El Origen Divino de la Salvación (La Gracia)',
          scriptureRef: 'Efesios 2:8a',
          content: 'La iniciativa nace íntegramente en el corazón de Dios (Cháris) y no en el mérito humano.'
        },
        {
          id: 'pt-2',
          number: 2,
          title: 'El Canal de Recepción (Por Medio de la Fe)',
          scriptureRef: 'Efesios 2:8b',
          content: 'La fe (Pístis) no es una obra meritoria, sino la mano vacía que recibe el regalo de Cristo.'
        },
        {
          id: 'pt-3',
          number: 3,
          title: 'El Propósito Final: Cero Jactancia y Vida Nueva',
          scriptureRef: 'Efesios 2:9-10',
          content: 'Somos hechura suya (Poíema), creados en Cristo Jesús para buenas obras como fruto, no como raíz.'
        }
      ],
      detailedNotes: `**Griego — Gracia:** *Cháris* (Strong G5485)\n- **Significado literal:** Favor inmerecido, don gratuito que produce gozo.\n- **Contexto teológico:** En Pablo, la gracia se contrapone al salario por deuda; es la generosidad soberana de Dios hacia quien no tenía ningún mérito.\n\n> "La gracia nos encuentra donde estamos, pero jamás nos deja como estábamos."`,
      images: [],
      videos: [],
      quickNotes: [
        {
          id: 'qn-1',
          text: 'Hacer pausa de silencio después de leer Efesios 2:8-9',
          tag: 'Pausa',
          createdAt: '09:30'
        },
        {
          id: 'qn-2',
          text: 'Enfatizar que somos "Poíema" (obra de arte de Dios) en el versículo 10',
          tag: 'Énfasis',
          createdAt: '09:35'
        }
      ]
    };

    handleConfirmCreateStudy(sampleStudy, activeTopicId);
  };

  const handleAddVerseToCurrentStudy = (verse: BibleVerse) => {
    if (!currentStudy) return;
    if (isVerseModalForMain) {
      handleUpdateStudy({
        ...currentStudy,
        mainVerse: verse
      });
    } else {
      handleUpdateStudy({
        ...currentStudy,
        relatedVerses: [...currentStudy.relatedVerses, verse]
      });
    }
  };

  const handleAddMultipleVersesToCurrentStudy = (verses: BibleVerse[]) => {
    if (!currentStudy || verses.length === 0) return;
    if (isVerseModalForMain) {
      handleUpdateStudy({
        ...currentStudy,
        mainVerse: verses[0]
      });
    } else {
      handleUpdateStudy({
        ...currentStudy,
        relatedVerses: [...currentStudy.relatedVerses, ...verses]
      });
    }
  };

  const handleSelectTopic = (topicId: string) => {
    setActiveTopicId(topicId);
    const studies = studiesMap[topicId] || [];
    setActiveStudyId(studies.length > 0 ? studies[0].id : '');
  };

  const getThemeClass = () => {
    if (theme === 'dark') return 'dark bg-[#080809] text-[#F5F5F7]';
    return 'bg-[#F4F6F9] text-[#0F172A]';
  };

  return (
    <div className={`h-[100dvh] w-full overflow-hidden flex flex-col ${getThemeClass()} transition-colors duration-200`}>
      {(isLocked || isSettingUpLock) && (
        <LockScreen
          mode={isSettingUpLock ? 'setup' : 'unlock'}
          savedPin={lockPin}
          theme={theme}
          onToggleTheme={() => setTheme(t => (t === 'dark' ? 'light' : 'dark'))}
          onUnlock={() => {
            setIsLocked(false);
            localStorage.setItem('predicas_locked', 'false');
          }}
          onSavePin={(newPin) => {
            setLockPin(newPin);
            localStorage.setItem('predicas_lock_pin', newPin);
            localStorage.setItem('predicas_locked', 'true');
            setIsSettingUpLock(false);
            setIsLocked(true);
          }}
          onCancelSetup={() => setIsSettingUpLock(false)}
          onRemovePin={() => {
            setLockPin('');
            localStorage.removeItem('predicas_lock_pin');
            localStorage.removeItem('predicas_locked');
            setIsSettingUpLock(false);
            setIsLocked(false);
          }}
        />
      )}

      <Navbar
        topics={topics}
        activeTopicId={activeTopicId}
        onSelectTopic={handleSelectTopic}
        studies={currentStudies}
        activeStudyId={activeStudyId}
        onSelectStudy={setActiveStudyId}
        onAddStudy={handleAddStudy}
        onAddTopic={handleAddTopic}
        onDeleteTopic={handleDeleteTopic}
        onKeepOnlyTopic={handleKeepOnlyTopic}
        onToggleArchiveStudy={handleToggleArchiveStudy}
        onDeleteStudy={handleDeleteStudy}
        onEnterPulpitMode={() => setIsPulpitMode(true)}
        onOpenPrintPreview={() => setIsPrintPreviewOpen(true)}
        theme={theme}
        setTheme={setTheme}
        activeTopicName={currentTopic?.name}
        activeStudyTitle={currentStudy?.title}
        hasLockPin={Boolean(lockPin)}
        onLockApp={() => {
          if (lockPin) {
            localStorage.setItem('predicas_locked', 'true');
            setIsLocked(true);
          } else {
            setIsSettingUpLock(true);
          }
        }}
        onConfigureLock={() => setIsSettingUpLock(true)}
      />

      <div className="flex-1 flex overflow-hidden min-h-0">
        {currentStudy ? (
          <StudyCanvas
            study={currentStudy}
            onUpdateStudy={handleUpdateStudy}
            onToggleArchiveStudy={handleToggleArchiveStudy}
            onDeleteStudy={handleDeleteStudy}
            onOpenVerseModal={() => {
              setIsVerseModalForMain(false);
              setVerseModalOpen(true);
            }}
            onOpenApplyMainVerse={() => {
              setIsVerseModalForMain(true);
              setVerseModalOpen(true);
            }}
            onOpenImagePreview={(url, title) => setImageModalData({ url, title })}
            onToggleOutline={() => setIsOutlineOpen(!isOutlineOpen)}
            isOutlineOpen={isOutlineOpen}
          />
        ) : (
          <div className="flex-1 overflow-y-auto flex items-start lg:items-center justify-center p-3.5 sm:p-8 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] bg-[var(--sn-bg)]">
            <div className="w-full max-w-[980px] grid grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] gap-3.5 sm:gap-[18px] animate-scaleIn">
              {/* Tarjeta Izquierda: Resumen del espacio de estudio (en móvil va debajo de las acciones) */}
              <section className="order-2 lg:order-1 sn-card p-5 sm:p-7 flex flex-col justify-between gap-5">
                <div className="space-y-4 sm:space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="sn-live-chip inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold tracking-[0.05em] uppercase">
                      <Sparkles size={13} />
                      <span>Estudio Bíblico</span>
                    </span>
                    <span className="text-[11px] font-medium text-[var(--sn-muted)]">
                      RVR1960 · Strong
                    </span>
                  </div>

                  {/* Tarjeta Hero interna destacada */}
                  <div className="sn-hero-card p-4 sm:p-6 space-y-2.5 sm:space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-75">
                        Palabra Viva · 2 Timoteo 3:16
                      </span>
                      <span className="sn-hero-sub px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                        66 Libros
                      </span>
                    </div>
                    <p className="font-serif text-[15px] sm:text-lg font-medium leading-relaxed">
                      “Toda la Escritura es inspirada por Dios, y útil para enseñar, para redargüir, para corregir, para instruir en justicia.”
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="text-[18px] sm:text-[19px] font-bold text-[var(--sn-text-strong)] tracking-[-0.02em] leading-snug">
                      Control total de tus prédicas, bosquejos y citas
                    </h2>
                    <p className="text-[13px] text-[var(--sn-muted)] leading-relaxed">
                      Centraliza pasajes bíblicos, apuntes exegéticos en Griego y Hebreo, recursos visuales y presentación directa en modo Púlpito.
                    </p>
                  </div>
                </div>

                {/* Dos cuadros anidados */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="sn-tile p-3 flex items-center gap-3">
                    <div className="sn-icon-tile w-8 h-8">
                      <BookMarked size={15} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--sn-text-strong)] truncate">Biblia y Léxico</p>
                      <p className="text-[11px] text-[var(--sn-muted)] truncate">RVR1960 y diccionario Strong</p>
                    </div>
                  </div>
                  <div className="sn-tile p-3 flex items-center gap-3">
                    <div className="sn-icon-tile w-8 h-8">
                      <ListOrdered size={15} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--sn-text-strong)]">Bosquejo y Púlpito</p>
                      <p className="text-[11px] text-[var(--sn-muted)]">Proyección e impresión directa</p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Tarjeta Derecha: Acciones principales (primero en iPhone para acceso instantáneo) */}
              <section className="order-1 lg:order-2 sn-card p-5 sm:p-7 flex flex-col justify-between gap-5 sm:gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-12 h-12 rounded-[14px] bg-[#163a1c] text-[#a5ec6d] flex items-center justify-center shadow-sn-btn">
                      <BookOpen size={22} />
                    </div>
                    <div className="w-11 h-11 rounded-[14px] bg-[var(--sn-surface-2)] border border-[var(--sn-border)] text-[var(--sn-emerald)] dark:text-[var(--sn-lime)] flex items-center justify-center">
                      <Sparkles size={19} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h1 className="text-2xl font-bold text-[var(--sn-text-strong)] tracking-[-0.03em] leading-[1.18]">
                      Organiza y predica con claridad
                    </h1>
                    <p className="text-[13.5px] text-[var(--sn-muted)] leading-relaxed">
                      Crea una nueva prédica desde cero o carga un estudio modelo completo para explorar todas las herramientas.
                    </p>
                  </div>

                  {/* Botones de acción principales estilo Finanzas */}
                  <div className="space-y-2.5 pt-1">
                    <button
                      onClick={() => setIsCreateStudyModalOpen(true)}
                      className="sn-btn-primary w-full h-[52px] px-5 flex items-center justify-between text-[14.5px] shadow-sn-btn"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-full bg-white/15 dark:bg-black/15 flex items-center justify-center">
                          <Plus size={15} />
                        </span>
                        <span>Nueva Prédica</span>
                      </span>
                      <ArrowRight size={16} />
                    </button>

                    <button
                      onClick={handleLoadSampleStudy}
                      className="w-full h-[50px] px-5 rounded-[15px] bg-[var(--sn-surface)] hover:bg-[var(--sn-surface-2)] border border-[var(--sn-border-strong)] hover:border-[var(--sn-forest)] text-[var(--sn-text-strong)] font-semibold text-sm flex items-center justify-between transition-all hover:-translate-y-[1px] active:scale-[0.98] shadow-sn-btn"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-full bg-[var(--sn-chip-bg)] text-[var(--sn-chip-ink)] flex items-center justify-center">
                          <Sparkles size={14} />
                        </span>
                        <span>Cargar Prédica de Ejemplo</span>
                      </span>
                      <ArrowRight size={15} className="text-[var(--sn-muted)]" />
                    </button>
                  </div>
                </div>

                {/* Bloque inferior informativo (exacto al trust box de Finanzas) */}
                <div className="space-y-3">
                  <div className="sn-tile p-3.5 space-y-2.5 text-xs text-[var(--sn-muted)]">
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck size={15} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)] flex-shrink-0" />
                      <span>Guardado automático local con respaldo instantáneo en tu navegador</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Clock size={15} className="text-[var(--sn-emerald)] dark:text-[var(--sn-lime)] flex-shrink-0" />
                      <span>Cronómetro de púlpito, búsqueda rápida (⌘K) y hoja lista para imprimir</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-[var(--sn-dim)] leading-relaxed">
                    Tus estudios se mantienen privados en este dispositivo y listos para el atril incluso sin conexión.
                  </p>
                </div>
              </section>
            </div>
          </div>
        )}

        {currentStudy && isOutlineOpen && (
          <>
            <div
              className="lg:hidden fixed inset-0 z-30 bg-[#0f172a]/40 dark:bg-black/60 backdrop-blur-sm animate-fadeIn"
              onClick={() => setIsOutlineOpen(false)}
            />
            <RightNotesPanel
              study={currentStudy}
              onUpdateStudy={handleUpdateStudy}
              isOpen={isOutlineOpen}
              onToggle={() => setIsOutlineOpen(!isOutlineOpen)}
              onOpenVerseModal={() => {
                setIsVerseModalForMain(false);
                setVerseModalOpen(true);
              }}
            />
          </>
        )}
      </div>

      {isPulpitMode && currentStudy && (
        <PulpitMode
          study={currentStudy}
          initialTheme={theme}
          onThemeChange={setTheme}
          onExit={() => setIsPulpitMode(false)}
          onAddVerse={handleAddVerseToCurrentStudy}
        />
      )}

      {!isPulpitMode && currentStudy && (
        <QuickAccess
          study={currentStudy}
          onAddVerse={handleAddVerseToCurrentStudy}
          variant="normal"
          onOpenNotesPanel={() => setIsOutlineOpen(true)}
          rightPanelOpen={isOutlineOpen}
        />
      )}

      <VerseModal
        isOpen={verseModalOpen}
        onClose={() => setVerseModalOpen(false)}
        onAddVerse={handleAddVerseToCurrentStudy}
        onAddMultipleVerses={handleAddMultipleVersesToCurrentStudy}
        isMainVerse={isVerseModalForMain}
      />

      <CreateStudyModal
        isOpen={isCreateStudyModalOpen}
        onClose={() => setIsCreateStudyModalOpen(false)}
        topics={topics}
        activeTopicId={activeTopicId}
        onCreateStudy={handleConfirmCreateStudy}
        onCreateTopicOnly={handleCreateTopicOnly}
        theme={theme}
      />

      <PrintPreviewModal
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        study={currentStudy}
        topicName={currentTopic?.name}
      />

      {imageModalData && (
        <ImageModal
          isOpen={!!imageModalData}
          onClose={() => setImageModalData(null)}
          imageUrl={imageModalData.url}
          title={imageModalData.title}
        />
      )}
    </div>
  );
};

export default App;

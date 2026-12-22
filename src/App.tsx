import React, { useState, useEffect, useMemo } from 'react';
import { BookOpen, Plus, Sparkles, LayoutDashboard, Calendar } from 'lucide-react';
import { Navbar, AppView } from './components/Navbar';
import { StudyCanvas } from './components/StudyCanvas';
import { RightNotesPanel } from './components/RightNotesPanel';
import { PulpitMode } from './components/PulpitMode';
import { VerseModal } from './components/VerseModal';
import { ImageModal } from './components/ImageModal';
import { CreateStudyModal } from './components/CreateStudyModal';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { QuickAccess } from './components/QuickAccess';
import { LockScreen } from './components/LockScreen';
import { DashboardView, SermonReminder } from './components/DashboardView';
import { CalendarView } from './components/CalendarView';
import { AIAssistantView } from './components/AIAssistantView';
import { GoogleProfileModal, GoogleUserProfile } from './components/GoogleProfileModal';
import { INITIAL_TOPICS, INITIAL_STUDIES } from './data/initialData';
import { Topic, Study, BibleVerse } from './types';

export const App: React.FC = () => {
  // Theme state: 'light' (Luz) | 'dark' (Gris oscuro)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('study_theme');
    return saved === 'light' ? 'light' : 'dark';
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

  const [isOutlineOpen, setIsOutlineOpen] = useState(true);
  const [isPulpitMode, setIsPulpitMode] = useState(false);

  // Vista principal (Panel / Estudio / Calendario / Asistente IA)
  const [activeView, setActiveView] = useState<AppView>(() => {
    const saved = localStorage.getItem('predicas_active_view');
    if (saved === 'dashboard' || saved === 'studio' || saved === 'calendar' || saved === 'ai') return saved;
    return 'dashboard';
  });

  // Perfil Google / Gmail
  const [googleProfile, setGoogleProfile] = useState<GoogleUserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('predicas_google_profile');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isGoogleProfileOpen, setIsGoogleProfileOpen] = useState(false);

  // Recordatorios del Calendario
  const [reminders, setReminders] = useState<SermonReminder[]>(() => {
    try {
      const saved = localStorage.getItem('predicas_reminders');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [createStudyDefaultDate, setCreateStudyDefaultDate] = useState<string | undefined>(undefined);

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
    document.body.style.backgroundColor = theme === 'dark' ? '#080809' : '#f3f4f6';
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('predicas_active_view', activeView);
  }, [activeView]);

  useEffect(() => {
    try {
      localStorage.setItem('predicas_reminders', JSON.stringify(reminders));
    } catch {
      // ignore
    }
  }, [reminders]);

  const activeAlertsCount = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return reminders.filter(r => {
      if (r.dismissed || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) return false;
      const [y, m, d] = r.date.split('-').map(Number);
      const target = new Date(y, m - 1, d).getTime();
      const diffDays = Math.round((target - today) / 86400000);
      return diffDays >= 0 && diffDays <= Math.max(r.daysBefore, 7);
    }).length;
  }, [reminders]);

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
    setCreateStudyDefaultDate(undefined);
    setActiveView('studio');
  };

  const handleOpenStudyById = (topicId: string, studyId: string) => {
    setActiveTopicId(topicId);
    setActiveStudyId(studyId);
    setActiveView('studio');
  };

  const handleEnterPulpitById = (topicId: string, studyId: string) => {
    setActiveTopicId(topicId);
    setActiveStudyId(studyId);
    setIsPulpitMode(true);
  };

  const handleAssignStudyDate = (topicId: string, studyId: string, isoDate: string) => {
    setStudiesMap(prev => {
      const list = prev[topicId] || [];
      return {
        ...prev,
        [topicId]: list.map(s => (s.id === studyId ? { ...s, date: isoDate } : s)),
      };
    });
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
    if (theme === 'dark') return 'dark bg-[#080809] text-[#f4f4f5]';
    return 'bg-[#f3f4f6] text-[#18181b]';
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
        activeView={activeView}
        onChangeView={setActiveView}
        googleProfile={googleProfile}
        onOpenGoogleProfile={() => setIsGoogleProfileOpen(true)}
        alertsCount={activeAlertsCount}
      />

      <div className="flex-1 flex overflow-hidden">
        {activeView === 'dashboard' && (
          <DashboardView
            topics={topics}
            studiesMap={studiesMap}
            profile={googleProfile}
            reminders={reminders}
            onOpenStudy={handleOpenStudyById}
            onEnterPulpit={handleEnterPulpitById}
            onCreateStudy={() => {
              setCreateStudyDefaultDate(undefined);
              setIsCreateStudyModalOpen(true);
            }}
            onGoToCalendar={() => setActiveView('calendar')}
            onGoToAI={() => setActiveView('ai')}
            onOpenProfile={() => setIsGoogleProfileOpen(true)}
            onOpenPrint={currentStudy ? () => setIsPrintPreviewOpen(true) : undefined}
            onLoadSample={handleLoadSampleStudy}
          />
        )}

        {activeView === 'calendar' && (
          <CalendarView
            topics={topics}
            studiesMap={studiesMap}
            reminders={reminders}
            onAddReminder={(rem) => setReminders(prev => [rem, ...prev])}
            onDeleteReminder={(id) => setReminders(prev => prev.filter(r => r.id !== id))}
            onToggleDismissReminder={(id) =>
              setReminders(prev => prev.map(r => (r.id === id ? { ...r, dismissed: !r.dismissed } : r)))
            }
            onOpenStudy={handleOpenStudyById}
            onEnterPulpit={handleEnterPulpitById}
            onCreateStudyForDate={(iso) => {
              setCreateStudyDefaultDate(iso);
              setIsCreateStudyModalOpen(true);
            }}
            onAssignStudyDate={handleAssignStudyDate}
          />
        )}

        {activeView === 'ai' && (
          <AIAssistantView
            activeStudy={currentStudy}
            onAppendNotes={
              currentStudy
                ? (md) => {
                    const sep = currentStudy.detailedNotes?.trim() ? '\n\n---\n\n' : '';
                    handleUpdateStudy({
                      ...currentStudy,
                      detailedNotes: `${currentStudy.detailedNotes || ''}${sep}${md}`,
                    });
                  }
                : undefined
            }
            onApplyOutline={
              currentStudy
                ? (points) => {
                    handleUpdateStudy({
                      ...currentStudy,
                      outlinePoints: points,
                    });
                  }
                : undefined
            }
          />
        )}

        {activeView === 'studio' && (
          <>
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
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[var(--sn-bg)]">
                <div className="max-w-lg w-full p-9 rounded-3xl sn-card space-y-5 animate-scaleIn">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-[#a5ec6d]/20 text-[#163a1c] dark:text-[#a5ec6d] flex items-center justify-center font-bold">
                    <BookOpen size={26} />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-xl font-black text-[var(--sn-text-strong)] tracking-tight">
                      Estudio y Púlpito Bíblico
                    </h3>
                    <p className="text-xs sm:text-sm text-[var(--sn-muted)] leading-relaxed">
                      Crea una nueva prédica con el explorador completo de los 66 libros de la Biblia, diccionario Strong Griego/Hebreo, bosquejo interactivo y modo Púlpito.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      onClick={() => setIsCreateStudyModalOpen(true)}
                      className="sn-btn-primary flex items-center gap-2 px-5 py-3 text-xs sm:text-sm whitespace-nowrap"
                    >
                      <Plus size={15} />
                      <span>Nueva Prédica</span>
                    </button>
                    <button
                      onClick={handleLoadSampleStudy}
                      className="sn-btn-sec flex items-center gap-2 px-4 py-3 text-xs sm:text-sm whitespace-nowrap"
                    >
                      <Sparkles size={15} />
                      <span>Cargar Prédica de Ejemplo</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {currentStudy && isOutlineOpen && (
              <>
                <div
                  className="lg:hidden fixed inset-0 z-30 bg-black/40 backdrop-blur-xs animate-fadeIn"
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
          </>
        )}
      </div>

      {/* Dock móvil estilo iPhone para navegar entre vistas principales */}
      {!isPulpitMode && activeView !== 'studio' && (
        <nav className="md:hidden no-print fixed z-[66] left-1/2 -translate-x-1/2 bottom-[max(0.75rem,env(safe-area-inset-bottom))] w-[calc(100%-1.5rem)] max-w-[380px] grid grid-cols-4 gap-1 p-1.5 rounded-[28px] ios-dock font-sans">
          {([
            { id: 'dashboard', label: 'Panel', icon: LayoutDashboard },
            { id: 'studio', label: 'Estudio', icon: BookOpen },
            { id: 'calendar', label: 'Agenda', icon: Calendar },
            { id: 'ai', label: 'IA', icon: Sparkles },
          ] as const).map(item => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 rounded-[20px] text-[10px] font-bold transition-all active:scale-95 min-h-[48px] ${
                  active
                    ? 'bg-[#a5ec6d] text-[#0d2210] shadow-[0_4px_14px_rgba(165,236,109,0.38)]'
                    : 'text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]'
                }`}
              >
                <item.icon size={17} />
                <span className="leading-tight">{item.label}</span>
                {item.id === 'calendar' && activeAlertsCount > 0 && !active && (
                  <span className="absolute top-1.5 right-3 w-2 h-2 rounded-full bg-[#1ea952] dark:bg-[#a5ec6d]" />
                )}
              </button>
            );
          })}
        </nav>
      )}

      {isPulpitMode && currentStudy && (
        <PulpitMode
          study={currentStudy}
          initialTheme={theme}
          onThemeChange={setTheme}
          onExit={() => setIsPulpitMode(false)}
          onAddVerse={handleAddVerseToCurrentStudy}
        />
      )}

      {!isPulpitMode && activeView === 'studio' && currentStudy && (
        <QuickAccess
          study={currentStudy}
          onAddVerse={handleAddVerseToCurrentStudy}
          variant="normal"
          onOpenNotesPanel={() => setIsOutlineOpen(true)}
        />
      )}

      <GoogleProfileModal
        isOpen={isGoogleProfileOpen}
        onClose={() => setIsGoogleProfileOpen(false)}
        profile={googleProfile}
        onSaveProfile={(p) => {
          setGoogleProfile(p);
          localStorage.setItem('predicas_google_profile', JSON.stringify(p));
        }}
        onDisconnect={() => {
          setGoogleProfile(null);
          localStorage.removeItem('predicas_google_profile');
        }}
      />

      <VerseModal
        isOpen={verseModalOpen}
        onClose={() => setVerseModalOpen(false)}
        onAddVerse={handleAddVerseToCurrentStudy}
        onAddMultipleVerses={handleAddMultipleVersesToCurrentStudy}
        isMainVerse={isVerseModalForMain}
      />

      <CreateStudyModal
        isOpen={isCreateStudyModalOpen}
        onClose={() => {
          setIsCreateStudyModalOpen(false);
          setCreateStudyDefaultDate(undefined);
        }}
        topics={topics}
        activeTopicId={activeTopicId}
        onCreateStudy={handleConfirmCreateStudy}
        onCreateTopicOnly={handleCreateTopicOnly}
        theme={theme}
        defaultDate={createStudyDefaultDate}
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

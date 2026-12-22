import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Send,
  BookOpen,
  ListOrdered,
  StickyNote,
  Settings2,
  Check,
  X,
  Trash2,
  Loader2,
  Lightbulb,
  Languages,
  HeartHandshake,
  Search,
  KeyRound,
} from 'lucide-react';
import { Study, OutlinePoint } from '../types';
import { searchBible } from '../services/bibleService';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  suggestedPoints?: OutlinePoint[];
  insertableNotes?: string;
}

interface AIAssistantViewProps {
  activeStudy: Study | null;
  onAppendNotes?: (markdown: string) => void;
  onApplyOutline?: (points: OutlinePoint[]) => void;
}

const GEMINI_KEY_STORAGE = 'predicas_gemini_api_key';

const QUICK_PROMPTS = [
  {
    id: 'bosquejo',
    label: 'Generar bosquejo (4 pts)',
    icon: ListOrdered,
    prompt: 'Genera un bosquejo homilético de 4 puntos claro y aplicable para esta prédica.',
  },
  {
    id: 'versiculos',
    label: 'Buscar citas en RVR1960',
    icon: Search,
    prompt: 'Busca versículos complementarios en la Biblia RVR1960 relacionados con el tema de esta prédica.',
  },
  {
    id: 'ilustracion',
    label: 'Ilustración práctica',
    icon: Lightbulb,
    prompt: 'Dame una ilustración práctica y memorable para conectar este pasaje con la vida diaria.',
  },
  {
    id: 'lexico',
    label: 'Análisis léxico / contexto',
    icon: Languages,
    prompt: 'Dame un análisis de contexto histórico y términos clave para profundizar en este estudio.',
  },
  {
    id: 'conclusion',
    label: 'Conclusión y llamado',
    icon: HeartHandshake,
    prompt: 'Redacta una conclusión poderosa y un llamado pastoral para el cierre del mensaje.',
  },
];

const extractKeywords = (study: Study | null, userText: string): string[] => {
  const stop = new Set([
    'para', 'como', 'esta', 'este', 'sobre', 'porque', 'pero', 'cuando', 'donde',
    'quien', 'todos', 'todas', 'tener', 'hacer', 'buscar', 'busca', 'dame', 'genera',
    'bosquejo', 'predica', 'prédica', 'mensaje', 'versiculo', 'versículos', 'citas',
    'biblia', 'rvr1960', 'complementarios', 'relacionados', 'tema', 'pasaje', 'puntos',
    'claro', 'aplicable', 'ilustracion', 'ilustración', 'contexto', 'conclusion', 'conclusión',
    'llamado', 'estudio', 'nota', 'notas', 'ayuda', 'quiero', 'puedes', 'del', 'las', 'los', 'una', 'unos',
  ]);
  const raw = `${userText} ${study?.title || ''} ${study?.subtitle || ''}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 4 && !stop.has(w));
  return Array.from(new Set(raw)).slice(0, 3);
};

export const AIAssistantView: React.FC<AIAssistantViewProps> = ({
  activeStudy,
  onAppendNotes,
  onApplyOutline,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('predicas_ai_chat');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [
      {
        id: 'welcome',
        role: 'assistant',
        content:
          '¡Hola! Soy tu Asistente de Estudio Bíblico. Puedo ayudarte a buscar versículos en la **Biblia RVR1960**, estructurar **bosquejos de 4 puntos**, proponer **ilustraciones** y preparar tu **conclusión pastoral**.\n\nUsa los botones rápidos o escríbeme tu consulta.',
        createdAt: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      },
    ];
  });

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(GEMINI_KEY_STORAGE) || '');
  const [keyDraft, setKeyDraft] = useState(apiKey);
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem('predicas_ai_chat', JSON.stringify(messages.slice(-30)));
    } catch {
      // ignore
    }
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const callGemini = async (prompt: string, key: string): Promise<string | null> => {
    const context = activeStudy
      ? `Contexto de la prédica actual:\n- Título: ${activeStudy.title}\n- Subtítulo: ${activeStudy.subtitle}\n- Pasaje principal: ${activeStudy.mainVerse?.reference || 'N/A'} — "${activeStudy.mainVerse?.text || ''}"\n- Citas de apoyo: ${activeStudy.relatedVerses.map(v => v.reference).join(', ') || 'Ninguna'}\n- Puntos actuales del bosquejo: ${activeStudy.outlinePoints.map(p => `${p.number}. ${p.title}`).join('; ') || 'Ninguno'}\n\n`
      : '';
    const systemPrompt =
      'Eres un asistente bíblico y homilético experto que responde siempre en español claro, pastoral y respetuoso. Usa referencias bíblicas Reina Valera 1960 y estructura tus respuestas con claridad.';

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemPrompt}\n\n${context}Solicitud del usuario: ${prompt}` }],
            },
          ],
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
  };

  const runLocalAssistant = async (prompt: string): Promise<Omit<ChatMessage, 'id' | 'role' | 'createdAt'>> => {
    const lower = prompt.toLowerCase();
    const title = activeStudy?.title || 'tu mensaje';
    const ref = activeStudy?.mainVerse?.reference || 'el pasaje central';
    const keywords = extractKeywords(activeStudy, prompt);

    // 1. Bosquejo
    if (lower.includes('bosquejo') || lower.includes('puntos') || lower.includes('estructura')) {
      const baseRef = activeStudy?.mainVerse?.reference || '';
      const pts: OutlinePoint[] = [
        {
          id: `ai-pt-${Date.now()}-1`,
          number: 1,
          title: `Contexto y fundamento de ${title}`,
          scriptureRef: baseRef,
          content: `Presenta el trasfondo histórico del pasaje (${ref}), qué necesitaba escuchar la audiencia original y la idea central que conecta hoy.`,
        },
        {
          id: `ai-pt-${Date.now()}-2`,
          number: 2,
          title: 'La verdad bíblica central',
          scriptureRef: activeStudy?.relatedVerses[0]?.reference || baseRef,
          content: 'Explica el principio doctrinal clave que revela el carácter de Dios y su propósito para el creyente.',
        },
        {
          id: `ai-pt-${Date.now()}-3`,
          number: 3,
          title: 'Aplicación práctica a la vida diaria',
          scriptureRef: activeStudy?.relatedVerses[1]?.reference || '',
          content: 'Responde: ¿qué cambia en nuestra familia, decisiones, carácter o servicio al creer y obedecer esta verdad?',
        },
        {
          id: `ai-pt-${Date.now()}-4`,
          number: 4,
          title: 'Desafío final y llamado a la fe',
          scriptureRef: baseRef,
          content: 'Cierra con una invitación concreta, una oración breve y una frase memorable que la congregación pueda recordar toda la semana.',
        },
      ];
      return {
        content:
          `Aquí tienes una propuesta de bosquejo de 4 puntos para **${title}** (${ref}):\n\n` +
          pts.map(p => `${p.number}. **${p.title}**\n   ${p.content}`).join('\n\n') +
          '\n\nPuedes aplicarlo directamente al bosquejo de tu estudio con el botón de abajo.',
        suggestedPoints: pts,
        insertableNotes: pts.map(p => `### ${p.number}. ${p.title}\n${p.content}`).join('\n\n'),
      };
    }

    // 2. Búsqueda bíblica real en RVR1960
    if (lower.includes('versic') || lower.includes('cita') || lower.includes('buscar') || lower.includes('rvr')) {
      const searchTerm = keywords[0] || 'gracia';
      const found = await searchBible(searchTerm, 5);
      if (found.length > 0) {
        const list = found.map(r => `• **${r.reference}** — “${r.text}”`).join('\n\n');
        return {
          content: `Encontré estos pasajes en la **Biblia RVR1960** relacionados con **“${searchTerm}”**:\n\n${list}`,
          insertableNotes: `### Citas sugeridas (${searchTerm})\n` + found.map(r => `- **${r.reference}:** ${r.text}`).join('\n'),
        };
      }
    }

    // 3. Ilustración
    if (lower.includes('ilustra') || lower.includes('ejemplo') || lower.includes('historia')) {
      const text =
        `### Ilustración para **${title}**\n\n` +
        `Imagina a un músico que tiene el mejor instrumento, pero nunca se detiene a afinarlo antes de salir al escenario. Aunque conoce las notas, el sonido pierde armonía.\n\n` +
        `Así ocurre en nuestra vida espiritual cuando nos enfocamos solo en el esfuerzo externo y descuidamos nuestro encuentro diario con Dios en **${ref}**. Afinar el corazón nos devuelve la paz y el propósito.\n\n` +
        `**Pregunta para la congregación:** *¿Qué área de tu vida necesita volver a afinarse con la Palabra de Dios esta semana?*`;
      return { content: text, insertableNotes: text };
    }

    // 4. Análisis léxico / contexto
    if (lower.includes('lexico') || lower.includes('léxico') || lower.includes('griego') || lower.includes('hebreo') || lower.includes('contexto')) {
      const text =
        `### Guía de estudio contextual para **${ref}**\n\n` +
        `1. **Autor y audiencia:** Identifica quién escribe, a qué comunidad se dirige y qué necesidad urgente estaba respondiendo.\n` +
        `2. **Palabras repetidas:** Subraya los verbos y conceptos que se repiten en el párrafo; allí suele estar el énfasis teológico.\n` +
        `3. **Conexión con Cristo:** Pregunta cómo este pasaje apunta al evangelio, a la gracia o a la obra redentora.\n\n` +
        `💡 *Tip:* En el editor de Notas puedes usar los comandos \`/griego\` y \`/hebreo\` para insertar bloques de análisis léxico.`;
      return { content: text, insertableNotes: text };
    }

    // 5. Conclusión y llamado
    if (lower.includes('conclus') || lower.includes('llamado') || lower.includes('cierre') || lower.includes('oracion')) {
      const text =
        `### Conclusión y llamado pastoral para **${title}**\n\n` +
        `Hoy no salimos de aquí solo con una idea nueva, sino con una invitación viva de parte de Dios basada en **${ref}**. No importa en qué etapa te encuentres: su Palabra nos recuerda que su gracia sigue obrando.\n\n` +
        `**Oración sugerida:** *"Señor, afirma esta verdad en nuestro corazón. Ayúdanos a caminar esta semana en fe, obediencia y gratitud, confiando en tu dirección. Amén."*`;
      return { content: text, insertableNotes: text };
    }

    // Respuesta general + búsqueda bíblica si hay palabra clave
    const kw = keywords[0];
    if (kw) {
      const found = await searchBible(kw, 3);
      if (found.length > 0) {
        const list = found.map(r => `• **${r.reference}** — “${r.text}”`).join('\n\n');
        return {
          content: `Sobre **“${kw}”** en el contexto de **${title}**, encontré estos versículos clave en RVR1960:\n\n${list}\n\nSi quieres respuestas más amplias y conversacionales, puedes conectar tu clave de **Gemini API** en el botón de ajustes (⚙️) arriba a la derecha.`,
          insertableNotes: found.map(r => `- **${r.reference}:** ${r.text}`).join('\n'),
        };
      }
    }

    return {
      content:
        `Estoy listo para ayudarte con **${title}**. Prueba pedirme:\n\n` +
        `• *"Genera un bosquejo de 4 puntos"*\n` +
        `• *"Busca citas sobre fe / gracia / esperanza"*\n` +
        `• *"Dame una ilustración práctica"*\n` +
        `• *"Redacta una conclusión y llamado"*`,
    };
  };

  const handleSend = async (textToSend?: string) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || loading) return;

    const nowTime = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: clean,
      createdAt: nowTime,
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      let reply: Omit<ChatMessage, 'id' | 'role' | 'createdAt'> | null = null;
      if (apiKey.trim()) {
        const aiText = await callGemini(clean, apiKey.trim());
        if (aiText) {
          reply = { content: aiText, insertableNotes: aiText };
        }
      }
      if (!reply) {
        reply = await runLocalAssistant(clean);
      }
      setMessages(prev => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          createdAt: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
          ...reply!,
        },
      ]);
    } catch {
      const fallback = await runLocalAssistant(clean);
      setMessages(prev => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          createdAt: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
          ...fallback,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = keyDraft.trim();
    setApiKey(cleaned);
    if (cleaned) localStorage.setItem(GEMINI_KEY_STORAGE, cleaned);
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
    setShowSettings(false);
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        content: 'Conversación reiniciada. ¿En qué te ayudo para tu próxima prédica?',
        createdAt: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--sn-bg)] pb-28 md:pb-8">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 sm:py-7 flex flex-col gap-5 min-h-full animate-fadeIn">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#a5ec6d] text-[#123117] flex items-center justify-center shadow-sm flex-shrink-0">
              <Sparkles size={20} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--sn-text-strong)]">
                Asistente IA de Prédicas
              </h1>
              <p className="text-xs text-[var(--sn-muted)]">
                {activeStudy
                  ? `Contexto activo: ${activeStudy.title} (${activeStudy.mainVerse?.reference || 'sin pasaje'})`
                  : 'Búsqueda bíblica RVR1960, bosquejos e ilustraciones'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="sn-live-chip px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider">
              {apiKey ? 'Gemini conectado' : 'Modo local RVR1960'}
            </span>
            <button
              type="button"
              onClick={() => {
                setKeyDraft(apiKey);
                setShowSettings(true);
              }}
              className="sn-circle-btn w-9 h-9"
              title="Configurar clave de Gemini API"
            >
              <Settings2 size={15} />
            </button>
            <button
              type="button"
              onClick={handleClearChat}
              className="sn-circle-btn w-9 h-9"
              title="Limpiar conversación"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {/* Chips rápidos */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
          {QUICK_PROMPTS.map(qp => (
            <button
              key={qp.id}
              type="button"
              onClick={() => handleSend(qp.prompt)}
              className="sn-btn-soft rounded-full px-3.5 py-2 text-xs inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0"
            >
              <qp.icon size={13} className="text-[#1ea952] dark:text-[#a5ec6d]" />
              <span>{qp.label}</span>
            </button>
          ))}
        </div>

        {/* Chat Card */}
        <div className="sn-card flex-1 flex flex-col overflow-hidden min-h-[420px]">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2.5 ${
                    msg.role === 'user'
                      ? 'bg-[#163a1c] text-white dark:bg-[#a5ec6d] dark:text-[#0d2210] rounded-br-md font-medium'
                      : 'sn-tile text-[var(--sn-text)] rounded-bl-md'
                  }`}
                >
                  <div className="whitespace-pre-line">{msg.content.replace(/\*\*/g, '')}</div>

                  {msg.role === 'assistant' && activeStudy && (msg.insertableNotes || msg.suggestedPoints) && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--sn-border)]">
                      {msg.suggestedPoints && onApplyOutline && (
                        <button
                          type="button"
                          onClick={() => {
                            onApplyOutline(msg.suggestedPoints!);
                            setAppliedId(`o-${msg.id}`);
                            setTimeout(() => setAppliedId(null), 2000);
                          }}
                          className="sn-btn-primary px-3 py-1.5 text-[11px] inline-flex items-center gap-1"
                        >
                          {appliedId === `o-${msg.id}` ? <Check size={12} /> : <ListOrdered size={12} />}
                          <span>{appliedId === `o-${msg.id}` ? 'Aplicado' : 'Aplicar al bosquejo'}</span>
                        </button>
                      )}
                      {msg.insertableNotes && onAppendNotes && (
                        <button
                          type="button"
                          onClick={() => {
                            onAppendNotes(msg.insertableNotes!);
                            setAppliedId(`n-${msg.id}`);
                            setTimeout(() => setAppliedId(null), 2000);
                          }}
                          className="sn-btn-sec px-3 py-1.5 text-[11px] inline-flex items-center gap-1"
                        >
                          {appliedId === `n-${msg.id}` ? <Check size={12} /> : <StickyNote size={12} />}
                          <span>{appliedId === `n-${msg.id}` ? 'Añadido' : 'Añadir a notas'}</span>
                        </button>
                      )}
                    </div>
                  )}

                  <div
                    className={`text-[10px] ${
                      msg.role === 'user' ? 'opacity-70 text-right' : 'text-[var(--sn-dim)]'
                    }`}
                  >
                    {msg.createdAt}
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="sn-tile px-4 py-3 text-xs text-[var(--sn-muted)] inline-flex items-center gap-2">
                  <Loader2 size={14} className="animate-spin text-[#1ea952]" />
                  <span>Preparando respuesta…</span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input bar */}
          <form
            onSubmit={e => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 sm:p-4 border-t border-[var(--sn-border)] bg-[var(--sn-surface)] flex items-center gap-2"
          >
            <BookOpen size={16} className="text-[var(--sn-dim)] hidden sm:block ml-2 flex-shrink-0" />
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Pregunta sobre un pasaje, pide un bosquejo o busca citas (ej. esperanza)…"
              className="sn-input flex-1 px-4 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="sn-btn-primary w-10 h-10 flex items-center justify-center disabled:opacity-40 flex-shrink-0"
              aria-label="Enviar"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      </div>

      {/* Modal de configuración de Gemini API */}
      {showSettings && (
        <div
          className="fixed inset-0 z-[85] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="sn-dialog w-full max-w-md p-6 space-y-4 animate-scaleIn"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="sn-icon-tile w-9 h-9">
                  <KeyRound size={16} />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[var(--sn-text-strong)]">
                    Motor de IA (Opcional)
                  </h3>
                  <p className="text-[11px] text-[var(--sn-muted)]">
                    Conecta tu clave de Google Gemini API
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="sn-circle-btn w-8 h-8"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveApiKey} className="space-y-3">
              <div className="space-y-1">
                <label className="sn-eyebrow block">Gemini API Key</label>
                <input
                  type="password"
                  value={keyDraft}
                  onChange={e => setKeyDraft(e.target.value)}
                  placeholder="AIza..."
                  className="sn-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <p className="text-[11px] text-[var(--sn-muted)] leading-relaxed">
                Tu clave se guarda únicamente en este navegador. Si la dejas vacía, el asistente funcionará en modo local con el buscador integrado de la Biblia RVR1960 y plantillas homiléticas.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="sn-btn-sec px-4 py-2 text-xs"
                >
                  Cancelar
                </button>
                <button type="submit" className="sn-btn-primary px-4 py-2 text-xs">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIAssistantView;

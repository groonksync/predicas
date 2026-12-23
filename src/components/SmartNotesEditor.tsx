import React, { useMemo, useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Highlighter,
  Heading,
  List,
  ListOrdered,
  CheckSquare,
  Table2,
  BookOpen,
  Bookmark,
  Layers,
  Lightbulb,
  Target,
  Quote,
  BookA,
  ChevronDown,
  Slash,
  Undo2,
  Redo2,
  LucideIcon,
} from 'lucide-react';
import { Study } from '../types';

interface SlashCommand {
  id: string;
  trigger: string;
  label: string;
  description: string;
  category: 'versiculos' | 'estructura' | 'homiletica';
  icon: LucideIcon;
  snippet: string;
}

interface SmartNotesEditorProps {
  study: Study;
  value: string;
  onChange: (next: string) => void;
  rows?: number;
  autoFocus?: boolean;
  placeholder?: string;
}

export const SmartNotesEditor: React.FC<SmartNotesEditorProps> = ({
  study,
  value,
  onChange,
  rows = 9,
  autoFocus = false,
  placeholder = 'Escribe tus notas o teclea / para insertar versículos, tablas o listas...',
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [slashState, setSlashState] = useState<{ start: number; query: string } | null>(null);
  const [activeCmdIdx, setActiveCmdIdx] = useState(0);
  const [showVersePicker, setShowVersePicker] = useState(false);

  // Historial real de Deshacer (Ctrl+Z) y Rehacer (Ctrl+Shift+Z / Ctrl+Y)
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const lastSavedRef = useRef<string>(value);
  const typingTimerRef = useRef<number | null>(null);

  const pushUndoSnapshot = (snapshot: string) => {
    setUndoStack(prev => {
      if (prev[prev.length - 1] === snapshot) return prev;
      return [...prev.slice(-49), snapshot];
    });
    setRedoStack([]);
  };

  const handleUndo = () => {
    setUndoStack(prev => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setRedoStack(r => [...r.slice(-49), value]);
      lastSavedRef.current = previous;
      onChange(previous);
      return prev.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setRedoStack(prev => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setUndoStack(u => [...u.slice(-49), value]);
      lastSavedRef.current = next;
      onChange(next);
      return prev.slice(0, -1);
    });
  };

  // Construir catálogo dinámico de comandos `/` con enlaces estilizados a versículos
  const commands = useMemo<SlashCommand[]>(() => {
    const list: SlashCommand[] = [];

    if (study.mainVerse?.reference) {
      list.push({
        id: 'principal',
        trigger: '/principal',
        label: `Texto Principal · ${study.mainVerse.reference}`,
        description: 'Inserta enlace interactivo al pasaje principal',
        category: 'versiculos',
        icon: BookOpen,
        snippet: `[[principal|Pasaje Principal · ${study.mainVerse.reference}]] `,
      });
    }

    study.relatedVerses.forEach((v, idx) => {
      list.push({
        id: `cita-${idx + 1}`,
        trigger: `/cita${idx + 1}`,
        label: `Complementario #${idx + 1} · ${v.reference}`,
        description: 'Inserta enlace estilizado a este versículo complementario',
        category: 'versiculos',
        icon: Bookmark,
        snippet: `[[cita:${idx + 1}|Versículo Complementario · ${v.reference}]] `,
      });
    });

    if (study.relatedVerses.length > 0) {
      const allSnippet =
        study.relatedVerses
          .map((v, i) => `[[cita:${i + 1}|Versículo Complementario · ${v.reference}]]`)
          .join(' ') + ' ';

      list.push({
        id: 'todas',
        trigger: '/todas',
        label: `Todos los complementarios (${study.relatedVerses.length})`,
        description: 'Inserta enlaces a todos los versículos complementarios juntos',
        category: 'versiculos',
        icon: Layers,
        snippet: allSnippet,
      });
    }

    // Estructura: Tablas y Listas
    list.push(
      {
        id: 'tabla',
        trigger: '/tabla',
        label: 'Tabla comparativa',
        description: 'Inserta una tabla de 3 columnas editable',
        category: 'estructura',
        icon: Table2,
        snippet:
          '\n| Concepto | Referencia | Aplicación |\n| --- | --- | --- |\n| Punto clave 1 | | |\n| Punto clave 2 | | |\n',
      },
      {
        id: 'lista',
        trigger: '/lista',
        label: 'Lista con viñetas',
        description: 'Agrega elementos con viñetas',
        category: 'estructura',
        icon: List,
        snippet: '\n- Elemento 1\n- Elemento 2\n- Elemento 3\n',
      },
      {
        id: 'numerada',
        trigger: '/numerada',
        label: 'Lista numerada',
        description: 'Agrega pasos o puntos ordenados (1, 2, 3)',
        category: 'estructura',
        icon: ListOrdered,
        snippet: '\n1. Primer punto\n2. Segundo punto\n3. Tercer punto\n',
      },
      {
        id: 'checklist',
        trigger: '/checklist',
        label: 'Lista de verificación',
        description: 'Casillas pendientes / completadas',
        category: 'estructura',
        icon: CheckSquare,
        snippet: '\n- [ ] Punto por revisar\n- [ ] Llamado final\n',
      },
      {
        id: 'remarcar',
        trigger: '/remarcar',
        label: 'Texto Remarcado',
        description: 'Resalta una frase clave en tono oro remarcador',
        category: 'estructura',
        icon: Highlighter,
        snippet: '==texto clave remarcado==',
      }
    );

    // Homilética y Léxico
    list.push(
      {
        id: 'ilustracion',
        trigger: '/ilustracion',
        label: 'Bloque de Ilustración',
        description: 'Anécdota o ejemplo práctico para la congregación',
        category: 'homiletica',
        icon: Lightbulb,
        snippet: '\n### Ilustración\n> Historia o ejemplo breve que aclara la verdad bíblica...\n',
      },
      {
        id: 'aplicacion',
        trigger: '/aplicacion',
        label: 'Aplicación Práctica',
        description: 'Pasos concretos para la semana',
        category: 'homiletica',
        icon: Target,
        snippet: '\n### Aplicación Práctica\n- **Paso 1:** ...\n- **Paso 2:** ...\n',
      },
      {
        id: 'frase',
        trigger: '/frase',
        label: 'Frase de Púlpito',
        description: 'Cita o declaración memorable',
        category: 'homiletica',
        icon: Quote,
        snippet: '\n> “Frase clave que resuma el corazón del mensaje.”\n',
      },
      {
        id: 'griego',
        trigger: '/griego',
        label: 'Estudio en Griego',
        description: 'Plantilla de léxico original NT',
        category: 'homiletica',
        icon: BookA,
        snippet: '\n### Griego — *Palabra* (`Strong G0000`)\n- **Significado:** ...\n- **Aplicación:** ...\n',
      },
      {
        id: 'hebreo',
        trigger: '/hebreo',
        label: 'Estudio en Hebreo',
        description: 'Plantilla de léxico original AT',
        category: 'homiletica',
        icon: BookA,
        snippet: '\n### Hebreo — *Palabra* (`Strong H0000`)\n- **Significado:** ...\n- **Aplicación:** ...\n',
      }
    );

    return list;
  }, [study.mainVerse, study.relatedVerses]);

  const filteredCommands = useMemo(() => {
    if (!slashState) return [];
    const q = slashState.query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(c =>
      c.trigger.toLowerCase().includes(q) ||
      c.label.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q)
    );
  }, [commands, slashState]);

  const insertAtCursor = (snippet: string, replaceStart?: number) => {
    pushUndoSnapshot(value);
    const el = textareaRef.current;
    if (!el) {
      const next = value + snippet;
      lastSavedRef.current = next;
      onChange(next);
      return;
    }
    const selStart = replaceStart !== undefined ? replaceStart : el.selectionStart;
    const selEnd = el.selectionEnd;
    const nextVal = value.slice(0, selStart) + snippet + value.slice(selEnd);
    lastSavedRef.current = nextVal;
    onChange(nextVal);
    setSlashState(null);
    setShowVersePicker(false);

    requestAnimationFrame(() => {
      el.focus();
      const pos = selStart + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const wrapSelection = (prefix: string, suffix: string, fallback: string) => {
    pushUndoSnapshot(value);
    const el = textareaRef.current;
    if (!el) {
      const next = `${value}${prefix}${fallback}${suffix}`;
      lastSavedRef.current = next;
      onChange(next);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || fallback;
    const nextVal = value.slice(0, start) + prefix + selected + suffix + value.slice(end);
    lastSavedRef.current = nextVal;
    onChange(nextVal);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextVal = e.target.value;
    const cursor = e.target.selectionStart;

    // Guardar instantánea de deshacer al pausar brevemente la escritura
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    const prevSnapshot = lastSavedRef.current;
    typingTimerRef.current = window.setTimeout(() => {
      if (prevSnapshot !== nextVal) {
        pushUndoSnapshot(prevSnapshot);
        lastSavedRef.current = nextVal;
      }
    }, 550);

    onChange(nextVal);

    // Detectar patrón de comando `/` antes del cursor
    const textBefore = nextVal.slice(0, cursor);
    const match = textBefore.match(/(?:^|\s)(\/[^\s/]*)$/);
    if (match) {
      const token = match[1];
      const start = cursor - token.length;
      setSlashState({ start, query: token.slice(1) });
      setActiveCmdIdx(0);
    } else {
      setSlashState(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Atajos globales de Deshacer (Ctrl+Z / Cmd+Z) y Rehacer (Ctrl+Shift+Z / Ctrl+Y)
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      if (e.shiftKey) {
        if (redoStack.length > 0) {
          e.preventDefault();
          handleRedo();
        }
      } else if (undoStack.length > 0) {
        e.preventDefault();
        handleUndo();
      }
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y' && redoStack.length > 0) {
      e.preventDefault();
      handleRedo();
      return;
    }

    if (!slashState || filteredCommands.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveCmdIdx(i => (i + 1) % filteredCommands.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveCmdIdx(i => (i - 1 + filteredCommands.length) % filteredCommands.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      const chosen = filteredCommands[activeCmdIdx] || filteredCommands[0];
      if (chosen) insertAtCursor(chosen.snippet, slashState.start);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setSlashState(null);
    }
  };

  const verseCommands = commands.filter(c => c.category === 'versiculos');

  return (
    <div className="space-y-2.5 animate-fadeIn relative">
      {/* Barra de formato + Listas + Tabla + Insertar Citas */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-0.5 p-1 bg-[var(--sn-surface-2)] rounded-full border border-[var(--sn-border)]">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="p-1.5 rounded-full hover:bg-[var(--sn-surface)] text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] disabled:opacity-30 transition-colors"
            title="Deshacer (Ctrl+Z)"
          >
            <Undo2 size={13} />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="p-1.5 rounded-full hover:bg-[var(--sn-surface)] text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] disabled:opacity-30 transition-colors"
            title="Rehacer (Ctrl+Shift+Z)"
          >
            <Redo2 size={13} />
          </button>

          <span className="w-px h-4 bg-[var(--sn-border-strong)] mx-0.5" />

          <button
            type="button"
            onClick={() => wrapSelection('**', '**', 'negrita')}
            className="p-1.5 rounded-full hover:bg-[var(--sn-surface)] text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] transition-colors"
            title="Negrita"
          >
            <Bold size={13} />
          </button>
          <button
            type="button"
            onClick={() => wrapSelection('*', '*', 'cursiva')}
            className="p-1.5 rounded-full hover:bg-[var(--sn-surface)] text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] transition-colors"
            title="Cursiva"
          >
            <Italic size={13} />
          </button>
          <button
            type="button"
            onClick={() => wrapSelection('==', '==', 'texto remarcado')}
            className="px-2 py-1 rounded-full bg-[#bae6fd]/45 hover:bg-[#bae6fd]/75 text-[#082f49] dark:bg-[#bae6fd]/20 dark:hover:bg-[#bae6fd]/32 dark:text-[#bae6fd] flex items-center gap-1 text-[11px] font-bold transition-colors"
            title="Remarcar texto (==texto==)"
          >
            <Highlighter size={12} />
            <span className="hidden sm:inline">Remarcar</span>
          </button>
          <button
            type="button"
            onClick={() => wrapSelection('\n### ', '\n', 'Subtítulo')}
            className="p-1.5 rounded-full hover:bg-[var(--sn-surface)] text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] transition-colors"
            title="Subtítulo"
          >
            <Heading size={13} />
          </button>

          <span className="w-px h-4 bg-[var(--sn-border-strong)] mx-0.5" />

          <button
            type="button"
            onClick={() => insertAtCursor('\n- Elemento 1\n- Elemento 2\n')}
            className="p-1.5 rounded-full hover:bg-[var(--sn-surface)] text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] transition-colors"
            title="Lista con viñetas (/lista)"
          >
            <List size={13} />
          </button>
          <button
            type="button"
            onClick={() => insertAtCursor('\n1. Primer punto\n2. Segundo punto\n')}
            className="p-1.5 rounded-full hover:bg-[var(--sn-surface)] text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] transition-colors"
            title="Lista numerada (/numerada)"
          >
            <ListOrdered size={13} />
          </button>
          <button
            type="button"
            onClick={() => insertAtCursor('\n- [ ] Tarea pendiente\n- [ ] Siguiente paso\n')}
            className="p-1.5 rounded-full hover:bg-[var(--sn-surface)] text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] transition-colors"
            title="Checklist (/checklist)"
          >
            <CheckSquare size={13} />
          </button>
          <button
            type="button"
            onClick={() =>
              insertAtCursor('\n| Concepto | Referencia | Aplicación |\n| --- | --- | --- |\n| | | |\n')
            }
            className="px-2.5 py-1 rounded-full hover:bg-[var(--sn-surface)] text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] flex items-center gap-1 text-[11px] font-semibold transition-colors"
            title="Insertar tabla (/tabla)"
          >
            <Table2 size={13} />
            <span>Tabla</span>
          </button>
        </div>

        {/* Selector directo de versículos de la prédica */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowVersePicker(prev => !prev)}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-[#F2F3F5] hover:bg-[#E6E8EC] dark:bg-[#191919] dark:hover:bg-[#242424] text-[#1C1C1E] dark:text-[#bae6fd] border border-black/[0.05] dark:border-[#bae6fd]/25 flex items-center gap-1 transition-all"
            title="Insertar pasaje principal o versículos complementarios"
          >
            <BookOpen size={12} />
            <span>Insertar cita</span>
            <ChevronDown size={12} />
          </button>

          {showVersePicker && (
            <div className="absolute right-0 mt-1.5 w-72 max-h-64 overflow-y-auto rounded-[20px] bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] shadow-sn-popover p-1.5 z-30 animate-scaleIn">
              <div className="px-2.5 py-1 sn-eyebrow">
                Versículos de esta prédica
              </div>
              {verseCommands.map(cmd => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => insertAtCursor(cmd.snippet)}
                  className="w-full flex items-start gap-2.5 px-2.5 py-2 rounded-[12px] hover:bg-[var(--sn-surface-2)] text-left transition-colors"
                >
                  <cmd.icon size={14} className="mt-0.5 text-[#bae6fd] flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--sn-text-strong)] truncate">
                        {cmd.label}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--sn-muted)] flex-shrink-0">
                        {cmd.trigger}
                      </span>
                    </div>
                    <p className="text-[10px] text-[var(--sn-muted)] truncate">{cmd.description}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Área de escritura con detección de barra slash `/` */}
      <div className="relative">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          rows={rows}
          className="w-full text-xs sm:text-sm font-sans leading-relaxed text-[#1C1C1E] dark:text-neutral-100 bg-[#F6F7F9] dark:bg-[#161616] border border-black/[0.04] dark:border-white/[0.06] p-4 rounded-2xl outline-none focus:border-black/20 dark:focus:border-[#bae6fd]/40 resize-y transition-colors"
          placeholder={placeholder}
          autoFocus={autoFocus}
        />

        {/* Menú flotante de Comandos Slash `/` */}
        {slashState && filteredCommands.length > 0 && (
          <div className="absolute left-2 right-2 sm:right-auto sm:w-80 bottom-full mb-2 max-h-64 overflow-y-auto rounded-[20px] bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] shadow-sn-popover p-1.5 z-40 animate-scaleIn">
            <div className="px-2.5 py-1 flex items-center justify-between sn-eyebrow">
              <span className="flex items-center gap-1">
                <Slash size={10} /> Comandos rápidos
              </span>
              <span>↑↓ Enter</span>
            </div>
            {filteredCommands.map((cmd, idx) => {
              const active = idx === activeCmdIdx;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    insertAtCursor(cmd.snippet, slashState.start);
                  }}
                  onMouseEnter={() => setActiveCmdIdx(idx)}
                  className={`w-full flex items-start gap-2.5 px-2.5 py-2 rounded-[12px] text-left transition-colors ${
                    active
                      ? 'sn-pill-active'
                      : 'text-[var(--sn-text)] hover:bg-[var(--sn-surface-2)]'
                  }`}
                >
                  <cmd.icon
                    size={14}
                    className={`mt-0.5 flex-shrink-0 ${
                      cmd.category === 'versiculos' ? 'text-[#bae6fd]' : 'opacity-70'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">{cmd.label}</span>
                      <span className={`text-[10px] font-mono flex-shrink-0 ${active ? 'text-[#bae6fd]' : 'text-[#8E8E93]'}`}>
                        {cmd.trigger}
                      </span>
                    </div>
                    <p className={`text-[10px] truncate ${active ? 'opacity-75' : 'text-[var(--sn-muted)]'}`}>
                      {cmd.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <p className="text-[10px] text-[#8E8E93] flex items-center gap-1.5 px-1">
        <span className="px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] font-mono font-bold text-[#1C1C1E] dark:text-[#bae6fd]">
          /
        </span>
        <span>
          Escribe <code className="font-mono">/principal</code>, <code className="font-mono">/cita1</code>, <code className="font-mono">/todas</code>, <code className="font-mono">/tabla</code> o <code className="font-mono">/lista</code>
        </span>
      </p>
    </div>
  );
};

export default SmartNotesEditor;

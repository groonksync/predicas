import React, { useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Bold,
  Italic,
  List,
  ListOrdered,
  CheckSquare,
  Square,
  StickyNote,
  Edit3,
  Check,
  Type,
} from 'lucide-react';
import { NoteItem } from '../types';

interface MultiNotesCardProps {
  notes: NoteItem[];
  onChangeNotes: (notes: NoteItem[]) => void;
  fontScale?: number;
}

export const MultiNotesCard: React.FC<MultiNotesCardProps> = ({
  notes,
  onChangeNotes,
  fontScale = 100,
}) => {
  const [activeId, setActiveId] = useState<string>(() => notes[0]?.id || '');
  const [isEditing, setIsEditing] = useState<boolean>(notes.length > 0 && !notes[0]?.content);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeNote = notes.find(n => n.id === activeId) || notes[0] || null;

  const handleCreateNote = () => {
    const idx = notes.length + 1;
    const item: NoteItem = {
      id: `note-m-${Date.now()}`,
      title: `Nota ${idx}`,
      content: '',
      updatedAt: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
    };
    onChangeNotes([...notes, item]);
    setActiveId(item.id);
    setIsEditing(true);
    setTimeout(() => textareaRef.current?.focus(), 40);
  };

  const handleDeleteNote = (id: string) => {
    const filtered = notes.filter(n => n.id !== id);
    onChangeNotes(filtered);
    if (activeId === id) {
      setActiveId(filtered[0]?.id || '');
    }
  };

  const handleUpdateContent = (content: string) => {
    if (!activeNote) return;
    onChangeNotes(
      notes.map(n =>
        n.id === activeNote.id
          ? {
              ...n,
              content,
              updatedAt: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
            }
          : n
      )
    );
  };

  const handleConfirmRename = () => {
    if (!renamingId) return;
    const clean = renameDraft.trim();
    if (clean) {
      onChangeNotes(notes.map(n => (n.id === renamingId ? { ...n, title: clean } : n)));
    }
    setRenamingId(null);
  };

  // Insertar formato en la posición del cursor
  const applyFormat = (kind: 'bold' | 'italic' | 'bullet' | 'number' | 'alpha' | 'check' | 'heading') => {
    if (!activeNote) return;
    const ta = textareaRef.current;
    const val = activeNote.content;
    if (!ta) {
      return;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = val.slice(start, end);

    let insert = '';
    if (kind === 'bold') insert = `**${selected || 'texto en negrita'}**`;
    else if (kind === 'italic') insert = `*${selected || 'texto en cursiva'}*`;
    else if (kind === 'heading') insert = `\n## ${selected || 'Subtítulo'}\n`;
    else if (kind === 'bullet') {
      const lines = (selected || 'Punto').split('\n');
      insert = lines.map(l => `• ${l.replace(/^[•\-*]\s*/, '')}`).join('\n');
    } else if (kind === 'number') {
      const lines = (selected || 'Primer punto\nSegundo punto').split('\n');
      insert = lines.map((l, i) => `${i + 1}. ${l.replace(/^\d+\.\s*/, '')}`).join('\n');
    } else if (kind === 'alpha') {
      const lines = (selected || 'Inciso A\nInciso B').split('\n');
      insert = lines
        .map((l, i) => `${String.fromCharCode(97 + (i % 26))}) ${l.replace(/^[a-z]\)\s*/, '')}`)
        .join('\n');
    } else if (kind === 'check') {
      const lines = (selected || 'Apunte para tachar').split('\n');
      insert = lines.map(l => `- [ ] ${l.replace(/^-\s*\[[ xX]\]\s*/, '')}`).join('\n');
    }

    const prefix =
      (kind === 'bullet' || kind === 'number' || kind === 'alpha' || kind === 'check') &&
      start > 0 &&
      val[start - 1] !== '\n'
        ? '\n'
        : '';

    const nextVal = val.slice(0, start) + prefix + insert + val.slice(end);
    handleUpdateContent(nextVal);
    setTimeout(() => {
      ta.focus();
      const pos = start + prefix.length + insert.length;
      ta.setSelectionRange(pos, pos);
    }, 10);
  };

  // Alternar tachado interactivo en una línea "- [ ]" <-> "- [x]"
  const toggleChecklistLine = (lineIndex: number) => {
    if (!activeNote) return;
    const lines = activeNote.content.split('\n');
    const line = lines[lineIndex];
    if (/^-\s*\[ \]/.test(line)) {
      lines[lineIndex] = line.replace(/^-\s*\[ \]/, '- [x]');
    } else if (/^-\s*\[[xX]\]/.test(line)) {
      lines[lineIndex] = line.replace(/^-\s*\[[xX]\]/, '- [ ]');
    } else if (line.trim()) {
      lines[lineIndex] = line.startsWith('~~') && line.endsWith('~~')
        ? line.slice(2, -2)
        : `~~${line}~~`;
    }
    handleUpdateContent(lines.join('\n'));
  };

  const renderInline = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~)/g);
    return parts.map((p, idx) => {
      if (p.startsWith('**') && p.endsWith('**')) {
        return <strong key={idx} className="font-extrabold text-[var(--sn-text-strong)]">{p.slice(2, -2)}</strong>;
      }
      if (p.startsWith('*') && p.endsWith('*')) {
        return <em key={idx} className="italic">{p.slice(1, -1)}</em>;
      }
      if (p.startsWith('~~') && p.endsWith('~~')) {
        return <span key={idx} className="line-through opacity-55">{p.slice(2, -2)}</span>;
      }
      return <React.Fragment key={idx}>{p}</React.Fragment>;
    });
  };

  const renderNoteView = (content: string) => {
    const lines = content.split('\n');
    if (!content.trim()) {
      return (
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="w-full py-6 text-center text-xs text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)] transition-colors"
        >
          Toca aquí o pulsa «Editar» para escribir tus apuntes con formato y tachados.
        </button>
      );
    }

    return (
      <div
        className="space-y-1.5 text-[var(--sn-text)] leading-relaxed"
        style={{ fontSize: `calc(0.875rem * ${fontScale / 100})` }}
      >
        {lines.map((line, i) => {
          const isUnchecked = /^-\s*\[ \]\s*/.test(line);
          const isChecked = /^-\s*\[[xX]\]\s*/.test(line);
          const isHeading = /^##\s+/.test(line);
          const isStrike = /^~~.*~~$/.test(line.trim());

          if (!line.trim()) return <div key={i} className="h-2" />;

          if (isHeading) {
            return (
              <h5 key={i} className="text-[1.02em] font-extrabold text-[var(--sn-text-strong)] pt-1.5">
                {line.replace(/^##\s+/, '')}
              </h5>
            );
          }

          if (isUnchecked || isChecked) {
            const label = line.replace(/^-\s*\[[ xX]\]\s*/, '');
            return (
              <button
                key={i}
                type="button"
                onClick={() => toggleChecklistLine(i)}
                className={`w-full text-left flex items-start gap-2 px-2.5 py-1.5 rounded-xl transition-all duration-300 ${
                  isChecked
                    ? 'bg-black/[0.03] dark:bg-white/[0.03] opacity-55'
                    : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                }`}
              >
                {isChecked ? (
                  <CheckSquare size={15} className="text-[#0d9488] dark:text-[#99f6e4] flex-shrink-0 mt-0.5" />
                ) : (
                  <Square size={15} className="text-[var(--sn-muted)] flex-shrink-0 mt-0.5" />
                )}
                <span className={`transition-all duration-300 ${isChecked ? 'line-through' : ''}`}>
                  {renderInline(label)}
                </span>
              </button>
            );
          }

          return (
            <div
              key={i}
              onDoubleClick={() => toggleChecklistLine(i)}
              title="Doble clic para tachar / destachar"
              className={`px-1 cursor-pointer transition-all duration-200 ${isStrike ? 'line-through opacity-50' : ''}`}
            >
              {renderInline(isStrike ? line.trim().slice(2, -2) : line)}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <section className="sn-card-lg p-5 sm:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="sn-icon-tile w-9 h-9">
            <StickyNote size={16} />
          </div>
          <div className="min-w-0">
            <p className="sn-eyebrow">Apuntes libres</p>
            <h3 className="text-[15.5px] font-bold tracking-[-0.02em] text-[var(--sn-text-strong)] flex items-center gap-2">
              <span className="truncate">Notas</span>
              <span className="sn-live-chip text-[11px] font-bold px-2 py-0.5 tabular-nums">
                {notes.length}
              </span>
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCreateNote}
          className="sn-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 flex-shrink-0"
          title="Crear nueva nota"
        >
          <Plus size={13} />
          <span>Nueva</span>
        </button>
      </div>

      {/* Pestañas de notas múltiples */}
      {notes.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
          {notes.map(n => {
            const isActive = activeNote?.id === n.id;
            if (renamingId === n.id) {
              return (
                <form
                  key={n.id}
                  onSubmit={e => {
                    e.preventDefault();
                    handleConfirmRename();
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-full bg-[var(--sn-surface-2)] border border-[#0d9488] flex-shrink-0"
                >
                  <input
                    autoFocus
                    value={renameDraft}
                    onChange={e => setRenameDraft(e.target.value)}
                    onBlur={handleConfirmRename}
                    className="bg-transparent text-xs font-bold outline-none w-24 text-[var(--sn-text-strong)]"
                  />
                  <button type="submit" className="text-[#0d9488]">
                    <Check size={12} />
                  </button>
                </form>
              );
            }

            return (
              <div
                key={n.id}
                onClick={() => setActiveId(n.id)}
                className={`group flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all flex-shrink-0 border ${
                  isActive
                    ? 'bg-[#115e59] text-white border-[#115e59] dark:bg-[#99f6e4] dark:text-[#042f2e] dark:border-[#99f6e4]'
                    : 'bg-[var(--sn-surface-2)] text-[var(--sn-muted)] border-[var(--sn-border)] hover:text-[var(--sn-text-strong)]'
                }`}
              >
                <span className="truncate max-w-[120px]">{n.title}</span>
                {isActive && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      setRenamingId(n.id);
                      setRenameDraft(n.title);
                    }}
                    className="opacity-75 hover:opacity-100 p-0.5"
                    title="Renombrar nota"
                  >
                    <Edit3 size={10} />
                  </button>
                )}
                {notes.length > 1 && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      handleDeleteNote(n.id);
                    }}
                    className="opacity-60 hover:opacity-100 p-0.5"
                    title="Eliminar nota"
                  >
                    <Trash2 size={10} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Cuerpo de la nota activa */}
      {!activeNote ? (
        <div className="sn-tile p-6 text-center space-y-3">
          <p className="text-xs text-[var(--sn-muted)]">
            Crea notas separadas con títulos propios, viñetas, numeración, negritas y tachado.
          </p>
          <button
            type="button"
            onClick={handleCreateNote}
            className="sn-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Plus size={13} />
            <span>Crear primera nota</span>
          </button>
        </div>
      ) : (
        <div className="sn-tile p-3.5 sm:p-4 space-y-3">
          {/* Título + alternar Editar / Vista */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--sn-border)]">
            <input
              type="text"
              value={activeNote.title}
              onChange={e =>
                onChangeNotes(
                  notes.map(n => (n.id === activeNote.id ? { ...n, title: e.target.value } : n))
                )
              }
              placeholder="Título de la nota..."
              className="flex-1 bg-transparent text-sm font-extrabold text-[var(--sn-text-strong)] outline-none min-w-0"
            />
            <button
              type="button"
              onClick={() => setIsEditing(v => !v)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all whitespace-nowrap flex-shrink-0 ${
                isEditing
                  ? 'bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e]'
                  : 'bg-[var(--sn-surface)] border border-[var(--sn-border)] text-[var(--sn-text-strong)]'
              }`}
            >
              {isEditing ? 'Listo' : 'Editar'}
            </button>
          </div>

          {/* Barra de herramientas de formato */}
          {isEditing && (
            <div className="flex items-center flex-wrap gap-1 p-1 rounded-xl bg-[var(--sn-surface)] border border-[var(--sn-border)]">
              {([
                { kind: 'heading', icon: Type, title: 'Subtítulo' },
                { kind: 'bold', icon: Bold, title: 'Negrita' },
                { kind: 'italic', icon: Italic, title: 'Cursiva' },
                { kind: 'bullet', icon: List, title: 'Viñetas' },
                { kind: 'number', icon: ListOrdered, title: 'Numeración (1. 2. 3.)' },
                { kind: 'check', icon: CheckSquare, title: 'Checklist / Tachado' },
              ] as const).map(btn => (
                <button
                  key={btn.kind}
                  type="button"
                  onClick={() => applyFormat(btn.kind)}
                  className="p-1.5 rounded-lg text-[var(--sn-text)] hover:bg-[#99f6e4]/35 hover:text-[#042f2e] dark:hover:text-[#99f6e4] transition-colors"
                  title={btn.title}
                >
                  <btn.icon size={14} />
                </button>
              ))}
              <button
                type="button"
                onClick={() => applyFormat('alpha')}
                className="px-2 py-1 rounded-lg text-[11px] font-bold text-[var(--sn-text)] hover:bg-[#99f6e4]/35 hover:text-[#042f2e] dark:hover:text-[#99f6e4] transition-colors"
                title="Incisos (a) b) c))"
              >
                a)
              </button>
            </div>
          )}

          {isEditing ? (
            <textarea
              ref={textareaRef}
              value={activeNote.content}
              onChange={e => handleUpdateContent(e.target.value)}
              rows={6}
              placeholder="Escribe aquí tus apuntes… Usa los botones superiores para negritas, cursivas, listas o checks para tachar."
              className="w-full bg-transparent text-sm text-[var(--sn-text)] placeholder:text-[var(--sn-dim)] outline-none resize-y leading-relaxed"
            />
          ) : (
            renderNoteView(activeNote.content)
          )}
        </div>
      )}
    </section>
  );
};

export default MultiNotesCard;

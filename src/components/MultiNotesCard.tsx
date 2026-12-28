import React, { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  CheckSquare,
  StickyNote,
  Edit3,
  Check,
  Heading2,
} from 'lucide-react';
import { NoteItem } from '../types';

interface MultiNotesCardProps {
  notes: NoteItem[];
  onChangeNotes: (notes: NoteItem[]) => void;
  fontScale?: number;
}

const isHtmlContent = (s: string) => /<\/?[a-z][\s\S]*>/i.test(s || '');

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

// Convierte contenido antiguo Markdown/texto plano a HTML visual real
const toVisualHtml = (raw: string): string => {
  if (!raw) return '';
  if (isHtmlContent(raw)) return raw;
  return raw
    .split('\n')
    .map(line => {
      let l = escapeHtml(line);
      if (/^##\s+/.test(l)) {
        return `<h3 style="font-size:1.12em;font-weight:800;margin:0.45em 0 0.2em;">${l.replace(/^##\s+/, '')}</h3>`;
      }
      if (/^-\s*\[[xX]\]\s*/.test(l)) {
        const text = l.replace(/^-\s*\[[xX]\]\s*/, '');
        return `<div data-check="true" style="text-decoration:line-through;opacity:0.55;cursor:pointer;">☑ ${text}</div>`;
      }
      if (/^-\s*\[ \]\s*/.test(l)) {
        const text = l.replace(/^-\s*\[ \]\s*/, '');
        return `<div data-check="false" style="cursor:pointer;">☐ ${text}</div>`;
      }
      l = l.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      l = l.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      l = l.replace(/~~([^~]+)~~/g, '<s>$1</s>');
      return l || '<br>';
    })
    .join('<br>')
    .replace(/<\/h3><br>/g, '</h3>')
    .replace(/<\/div><br>/g, '</div>');
};

export const MultiNotesCard: React.FC<MultiNotesCardProps> = ({
  notes,
  onChangeNotes,
  fontScale = 100,
}) => {
  const [activeId, setActiveId] = useState<string>(() => notes[0]?.id || '');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strike: false,
  });
  const editorRef = useRef<HTMLDivElement>(null);
  const lastLoadedIdRef = useRef<string>('');

  const syncFormats = () => {
    try {
      setActiveFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strike: document.queryCommandState('strikeThrough'),
      });
    } catch {
      // ignore if unsupported
    }
  };

  const activeNote = notes.find(n => n.id === activeId) || notes[0] || null;

  // Sincroniza el HTML solo cuando cambia la nota seleccionada (evita saltos del cursor)
  useEffect(() => {
    const el = editorRef.current;
    if (!el || !activeNote) return;
    if (lastLoadedIdRef.current !== activeNote.id) {
      el.innerHTML = toVisualHtml(activeNote.content);
      lastLoadedIdRef.current = activeNote.id;
    }
  }, [activeNote]);

  const commitEditorHtml = () => {
    if (!activeNote || !editorRef.current) return;
    const html = editorRef.current.innerHTML;
    onChangeNotes(
      notes.map(n =>
        n.id === activeNote.id
          ? {
              ...n,
              content: html,
              updatedAt: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
            }
          : n
      )
    );
  };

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
    lastLoadedIdRef.current = '';
    setTimeout(() => editorRef.current?.focus(), 40);
  };

  const handleDeleteNote = (id: string) => {
    const filtered = notes.filter(n => n.id !== id);
    onChangeNotes(filtered);
    if (activeId === id) {
      setActiveId(filtered[0]?.id || '');
      lastLoadedIdRef.current = '';
    }
  };

  const handleConfirmRename = () => {
    if (!renamingId) return;
    const clean = renameDraft.trim();
    if (clean) {
      onChangeNotes(notes.map(n => (n.id === renamingId ? { ...n, title: clean } : n)));
    }
    setRenamingId(null);
  };

  // Aplica formato real (WYSIWYG) en la selección o cursor
  const runCmd = (command: string, value?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const ok = document.execCommand(command, false, value);
    // Fallback explícito para cursiva cuando el navegador no aplica styleWithCSS
    if (command === 'italic' && !ok) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        const em = document.createElement('em');
        em.style.fontStyle = 'italic';
        if (range.collapsed) {
          em.textContent = 'texto';
          range.insertNode(em);
        } else {
          em.appendChild(range.extractContents());
          range.insertNode(em);
        }
      }
    }
    syncFormats();
    commitEditorHtml();
  };

  const insertHeading = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    const text = sel && sel.toString().trim() ? sel.toString() : 'Subtítulo';
    document.execCommand(
      'insertHTML',
      false,
      `<h3 style="font-size:1.15em;font-weight:800;margin:0.4em 0 0.2em;line-height:1.3;">${escapeHtml(text)}</h3><div><br></div>`
    );
    commitEditorHtml();
  };

  const insertAlphaList = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    const lines = sel && sel.toString().trim()
      ? sel.toString().split('\n')
      : ['Inciso A', 'Inciso B'];
    const html =
      `<ol type="a" style="list-style-type:lower-alpha;padding-left:1.5em;margin:0.3em 0;">` +
      lines.map(l => `<li>${escapeHtml(l)}</li>`).join('') +
      `</ol><div><br></div>`;
    document.execCommand('insertHTML', false, html);
    commitEditorHtml();
  };

  const insertChecklistItem = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    const text = sel && sel.toString().trim() ? sel.toString() : 'Apunte para tachar';
    document.execCommand(
      'insertHTML',
      false,
      `<div data-check="false" style="cursor:pointer;padding:2px 0;">☐ ${escapeHtml(text)}</div>`
    );
    commitEditorHtml();
  };

  // Permite hacer clic en un item ☐ / ☑ dentro del editor para tacharlo al instante
  const handleEditorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const checkEl = target.closest('[data-check]') as HTMLElement | null;
    if (!checkEl) return;
    const isChecked = checkEl.getAttribute('data-check') === 'true';
    const rawText = (checkEl.textContent || '').replace(/^[☐☑]\s*/, '');
    if (isChecked) {
      checkEl.setAttribute('data-check', 'false');
      checkEl.style.textDecoration = 'none';
      checkEl.style.opacity = '1';
      checkEl.textContent = `☐ ${rawText}`;
    } else {
      checkEl.setAttribute('data-check', 'true');
      checkEl.style.textDecoration = 'line-through';
      checkEl.style.opacity = '0.5';
      checkEl.textContent = `☑ ${rawText}`;
    }
    commitEditorHtml();
  };

  return (
    <section className="sn-card-lg p-3.5 sm:p-5 space-y-3">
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

      {/* Cuerpo de la nota activa (Editor WYSIWYG real) */}
      {!activeNote ? (
        <div className="sn-tile p-6 text-center space-y-3">
          <p className="text-xs text-[var(--sn-muted)]">
            Crea notas separadas con títulos propios, subtítulos, negritas, cursivas, listas y tachado.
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
          {/* Título editable */}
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
            {activeNote.updatedAt && (
              <span className="text-[10px] text-[var(--sn-dim)] font-mono flex-shrink-0">
                {activeNote.updatedAt}
              </span>
            )}
          </div>

          {/* Barra de herramientas WYSIWYG real (radios concéntricos h-7) */}
          <div className="flex items-center flex-wrap gap-1 p-1 rounded-xl bg-[var(--sn-surface)] border border-[var(--sn-border)]">
            <button
              type="button"
              onMouseDown={e => { e.preventDefault(); insertHeading(); }}
              className="size-7 inline-flex items-center justify-center rounded-lg text-[var(--sn-text)] hover:bg-[#99f6e4]/35 hover:text-[#042f2e] dark:hover:text-[#99f6e4] transition-colors active:translate-y-px"
              title="Subtítulo"
            >
              <Heading2 size={14} />
            </button>
            <button
              type="button"
              data-pressed={activeFormats.bold ? '' : undefined}
              onMouseDown={e => { e.preventDefault(); runCmd('bold'); }}
              className={`size-7 inline-flex items-center justify-center rounded-lg transition-colors active:translate-y-px ${
                activeFormats.bold
                  ? 'bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e]'
                  : 'text-[var(--sn-text)] hover:bg-[#99f6e4]/35 hover:text-[#042f2e] dark:hover:text-[#99f6e4]'
              }`}
              title="Negrita"
            >
              <Bold size={14} />
            </button>
            <button
              type="button"
              data-pressed={activeFormats.italic ? '' : undefined}
              onMouseDown={e => { e.preventDefault(); runCmd('italic'); }}
              className={`size-7 inline-flex items-center justify-center rounded-lg transition-colors active:translate-y-px ${
                activeFormats.italic
                  ? 'bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e]'
                  : 'text-[var(--sn-text)] hover:bg-[#99f6e4]/35 hover:text-[#042f2e] dark:hover:text-[#99f6e4]'
              }`}
              title="Cursiva"
            >
              <Italic size={14} />
            </button>
            <button
              type="button"
              data-pressed={activeFormats.underline ? '' : undefined}
              onMouseDown={e => { e.preventDefault(); runCmd('underline'); }}
              className={`size-7 inline-flex items-center justify-center rounded-lg transition-colors active:translate-y-px ${
                activeFormats.underline
                  ? 'bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e]'
                  : 'text-[var(--sn-text)] hover:bg-[#99f6e4]/35 hover:text-[#042f2e] dark:hover:text-[#99f6e4]'
              }`}
              title="Subrayado"
            >
              <Underline size={14} />
            </button>
            <button
              type="button"
              data-pressed={activeFormats.strike ? '' : undefined}
              onMouseDown={e => { e.preventDefault(); runCmd('strikeThrough'); }}
              className={`size-7 inline-flex items-center justify-center rounded-lg transition-colors active:translate-y-px ${
                activeFormats.strike
                  ? 'bg-[#115e59] text-white dark:bg-[#99f6e4] dark:text-[#042f2e]'
                  : 'text-[var(--sn-text)] hover:bg-[#99f6e4]/35 hover:text-[#042f2e] dark:hover:text-[#99f6e4]'
              }`}
              title="Tachar texto seleccionado"
            >
              <Strikethrough size={14} />
            </button>
            <span className="w-px h-4 bg-[var(--sn-border)] mx-0.5" />
            <button
              type="button"
              onMouseDown={e => { e.preventDefault(); runCmd('insertUnorderedList'); }}
              className="size-7 inline-flex items-center justify-center rounded-lg text-[var(--sn-text)] hover:bg-[#99f6e4]/35 hover:text-[#042f2e] dark:hover:text-[#99f6e4] transition-colors active:translate-y-px"
              title="Lista con viñetas"
            >
              <List size={14} />
            </button>
            <button
              type="button"
              onMouseDown={e => { e.preventDefault(); runCmd('insertOrderedList'); }}
              className="size-7 inline-flex items-center justify-center rounded-lg text-[var(--sn-text)] hover:bg-[#99f6e4]/35 hover:text-[#042f2e] dark:hover:text-[#99f6e4] transition-colors active:translate-y-px"
              title="Lista numerada (1. 2. 3.)"
            >
              <ListOrdered size={14} />
            </button>
            <button
              type="button"
              onMouseDown={e => { e.preventDefault(); insertAlphaList(); }}
              className="h-7 px-2 inline-flex items-center justify-center rounded-lg text-[11px] font-bold text-[var(--sn-text)] hover:bg-[#99f6e4]/35 hover:text-[#042f2e] dark:hover:text-[#99f6e4] transition-colors active:translate-y-px"
              title="Incisos (a. b. c.)"
            >
              a)
            </button>
            <button
              type="button"
              onMouseDown={e => { e.preventDefault(); insertChecklistItem(); }}
              className="size-7 inline-flex items-center justify-center rounded-lg text-[var(--sn-text)] hover:bg-[#99f6e4]/35 hover:text-[#042f2e] dark:hover:text-[#99f6e4] transition-colors active:translate-y-px"
              title="Insertar apunte tachable (☐)"
            >
              <CheckSquare size={14} />
            </button>
          </div>

          {/* Área de escritura visual directa (soporta <i>/<em>, <b>/<strong>, <u>, <s>/<strike>) */}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={() => {
              syncFormats();
              commitEditorHtml();
            }}
            onKeyUp={syncFormats}
            onMouseUp={syncFormats}
            onClick={e => {
              handleEditorClick(e);
              syncFormats();
            }}
            data-placeholder="Escribe aquí tus apuntes… selecciona texto y usa la barra para negritas, cursivas, subtítulos, listas o tachado."
            className="min-h-[140px] max-h-[420px] overflow-y-auto outline-none leading-relaxed text-[var(--sn-text)] select-text [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol[type=a]]:list-[lower-alpha] [&_h3]:text-[var(--sn-text-strong)] [&_strong]:font-extrabold [&_strong]:text-[var(--sn-text-strong)] [&_b]:font-extrabold [&_b]:text-[var(--sn-text-strong)] [&_em]:italic [&_i]:italic [&_u]:underline [&_s]:line-through [&_s]:opacity-60 [&_strike]:line-through [&_strike]:opacity-60 empty:before:content-[attr(data-placeholder)] empty:before:text-[var(--sn-dim)] empty:before:pointer-events-none"
            style={{ fontSize: `calc(0.9rem * ${fontScale / 100})` }}
          />
        </div>
      )}
    </section>
  );
};

export default MultiNotesCard;

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Printer,
  X,
  ZoomIn,
  ZoomOut,
  Sparkles,
  BookOpen,
  Bookmark,
  ListOrdered,
  FileText,
  StickyNote,
  Minus,
  Plus,
  Minimize2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Study } from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';
import { getDateInfo } from '../utils/dateInfo';

interface PrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  study: Study | null;
  topicName?: string;
}

type PaperSize = 'letter' | 'a4' | 'oficio' | 'legal' | 'a5';
type MarginMode = 'estrecho' | 'normal' | 'amplio';
type PrintPreset = 'completo' | 'pulpito' | 'bosquejo-citas';

const PAPER: Record<PaperSize, { w: number; h: number; label: string; cssSize: string }> = {
  letter: { w: 216, h: 279, label: 'Carta', cssSize: 'letter' },
  a4: { w: 210, h: 297, label: 'A4', cssSize: 'A4' },
  oficio: { w: 216, h: 330, label: 'Oficio', cssSize: '216mm 330mm' },
  legal: { w: 216, h: 356, label: 'Legal', cssSize: 'legal' },
  a5: { w: 148, h: 210, label: 'A5', cssSize: 'A5' },
};

const MARGINS: Record<MarginMode, { mm: number; label: string }> = {
  estrecho: { mm: 10, label: 'Estrecho' },
  normal: { mm: 16, label: 'Normal' },
  amplio: { mm: 22, label: 'Amplio' },
};

// Conversión aproximada de mm a px a 96dpi
const MM_TO_PX = 96 / 25.4;

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  isOpen,
  onClose,
  study,
  topicName,
}) => {
  const [paper, setPaper] = useState<PaperSize>('letter');
  const [marginMode, setMarginMode] = useState<MarginMode>('normal');
  const [fontSizePt, setFontSizePt] = useState<number>(11);
  const [zoom, setZoom] = useState(80);
  const [preset, setPreset] = useState<PrintPreset>('completo');
  const [forceOnePage, setForceOnePage] = useState(false);

  const [sections, setSections] = useState({
    mainVerse: true,
    outline: true,
    relatedVerses: true,
    notes: true,
    quickNotes: true,
  });

  const sheetRef = useRef<HTMLElement>(null);
  const [estimatedPages, setEstimatedPages] = useState(1);

  const applyPreset = (p: PrintPreset) => {
    setPreset(p);
    if (p === 'pulpito') {
      setSections({
        mainVerse: true,
        outline: true,
        relatedVerses: false,
        notes: false,
        quickNotes: false,
      });
      setFontSizePt(13);
    } else if (p === 'bosquejo-citas') {
      setSections({
        mainVerse: true,
        outline: true,
        relatedVerses: true,
        notes: false,
        quickNotes: false,
      });
      setFontSizePt(11);
    } else {
      setSections({
        mainVerse: true,
        outline: true,
        relatedVerses: true,
        notes: true,
        quickNotes: true,
      });
      setFontSizePt(11);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add('print-preview-active');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        window.print();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('print-preview-active');
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  // Regla dinámica de @page con el tamaño y margen exactos
  useEffect(() => {
    if (!isOpen) return;
    const style = document.createElement('style');
    style.id = 'print-page-size';
    const marginMm = MARGINS[marginMode].mm;
    style.innerHTML = `
      @page { size: ${PAPER[paper].cssSize}; margin: ${marginMm}mm; }
      @media print {
        ${forceOnePage ? `
          body.print-preview-active .print-sheet {
            max-height: ${PAPER[paper].h - marginMm * 2 - 2}mm !important;
            overflow: hidden !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
        ` : ''}
      }
    `;
    document.head.appendChild(style);
    return () => style.remove();
  }, [isOpen, paper, marginMode, forceOnePage]);

  // Calcular cuántas páginas reales ocupa el contenido en la hoja seleccionada
  useEffect(() => {
    if (!isOpen || !sheetRef.current) return;
    const raf = requestAnimationFrame(() => {
      const el = sheetRef.current;
      if (!el) return;
      const pageHeightPx = PAPER[paper].h * MM_TO_PX;
      const contentHeight = el.scrollHeight;
      // Tolerancia de 12px para evitar falsos saltos de página por redondeo
      const pages = Math.max(1, Math.ceil((contentHeight - 12) / pageHeightPx));
      setEstimatedPages(forceOnePage ? 1 : pages);
    });
    return () => cancelAnimationFrame(raf);
  }, [isOpen, paper, marginMode, fontSizePt, sections, study, forceOnePage]);

  if (!isOpen || !study) return null;

  const toggleSection = (key: keyof typeof sections) => {
    setSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Ajuste automático inteligente para que todo quepa exactamente en 1 página
  const handleFitOnePage = () => {
    setMarginMode('estrecho');
    setForceOnePage(true);
    if (estimatedPages > 1) {
      setFontSizePt(prev => Math.max(8, prev - (estimatedPages >= 3 ? 3 : 2)));
    }
  };

  const activeQuickNotes = study.quickNotes.filter(n => !n.isArchived);
  const dateInfo = getDateInfo(study.date);
  const marginMm = MARGINS[marginMode].mm;
  const pageHeightMm = PAPER[paper].h;

  const sectionItems = [
    { key: 'mainVerse' as const, label: 'Pasaje Central', icon: BookOpen },
    { key: 'outline' as const, label: `Bosquejo (${study.outlinePoints.length})`, icon: ListOrdered },
    { key: 'relatedVerses' as const, label: `Versículos complementarios (${study.relatedVerses.length})`, icon: Bookmark },
    { key: 'notes' as const, label: 'Notas Exegéticas y Tablas', icon: FileText },
    { key: 'quickNotes' as const, label: `Avisos de Púlpito (${activeQuickNotes.length})`, icon: StickyNote },
  ];

  return createPortal(
    <div className="print-preview-root fixed inset-0 z-[90] bg-[#080809] flex flex-col font-sans select-none animate-fadeIn">
      {/* CABECERA ESTILO FINANZAS DARK */}
      <header className="min-h-[4rem] pt-[max(0.5rem,env(safe-area-inset-top,0px))] pb-2 sm:py-0 px-4 sm:px-7 bg-[#111113] border-b border-[#202023] flex items-center justify-between gap-3 z-20 flex-shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#181818] border border-white/[0.08] text-[#99f6e4] flex items-center justify-center flex-shrink-0">
              <Printer size={17} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-[#f4f4f5] leading-tight truncate">
                  Impresión de Prédica
                </h2>
                {/* Indicador en vivo de páginas */}
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold flex-shrink-0 ${
                    estimatedPages === 1
                      ? 'bg-[#99f6e4]/15 text-[#99f6e4] border border-[#99f6e4]/25'
                      : 'bg-[#5eead4]/15 text-[#5eead4] border border-[#5eead4]/30'
                  }`}
                >
                  {estimatedPages === 1 ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
                  <span>{estimatedPages === 1 ? '1 página' : `${estimatedPages} páginas`}</span>
                </span>
              </div>
              <p className="text-[11px] text-[#8c8c94] truncate tabular-nums">
                {PAPER[paper].label} ({PAPER[paper].w}×{PAPER[paper].h} mm) · {fontSizePt} pt
              </p>
            </div>
          </div>

          <div className="h-6 w-px bg-[#202023] hidden xl:block" />

          {/* Plantillas rápidas */}
          <div className="hidden xl:flex items-center bg-[#171719] p-1 rounded-full border border-[#202023] text-xs">
            <button
              onClick={() => applyPreset('completo')}
              className={`px-3.5 py-1.5 rounded-full font-semibold transition-all ${
                preset === 'completo'
                  ? 'bg-[#99f6e4] text-[#042f2e] font-bold'
                  : 'text-[#8c8c94] hover:text-[#f4f4f5]'
              }`}
            >
              Completo
            </button>
            <button
              onClick={() => applyPreset('pulpito')}
              className={`px-3.5 py-1.5 rounded-full font-semibold transition-all flex items-center gap-1.5 ${
                preset === 'pulpito'
                  ? 'bg-[#99f6e4] text-[#042f2e] font-bold'
                  : 'text-[#8c8c94] hover:text-[#f4f4f5]'
              }`}
            >
              <Sparkles size={12} className={preset === 'pulpito' ? 'text-black' : 'text-[#99f6e4]'} />
              <span>Atril · 1 Pág.</span>
            </button>
            <button
              onClick={() => applyPreset('bosquejo-citas')}
              className={`px-3.5 py-1.5 rounded-full font-semibold transition-all ${
                preset === 'bosquejo-citas'
                  ? 'bg-[#99f6e4] text-[#042f2e] font-bold'
                  : 'text-[#8c8c94] hover:text-[#f4f4f5]'
              }`}
            >
              Bosquejo y Citas
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {estimatedPages > 1 && (
            <button
              type="button"
              onClick={handleFitOnePage}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#181818] hover:bg-[#222222] text-[#99f6e4] border border-[#99f6e4]/30 font-bold text-xs transition-all active:scale-95 whitespace-nowrap"
              title="Compacta márgenes y texto para que salga en 1 sola página"
            >
              <Minimize2 size={13} />
              <span>Ajustar a 1 página</span>
            </button>
          )}

          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 sm:px-5 py-2 rounded-xl bg-[#99f6e4] hover:bg-[#5eead4] text-[#042f2e] font-bold text-xs sm:text-sm shadow-md transition-all active:scale-95 whitespace-nowrap"
            title="Imprimir ahora (⌘P)"
          >
            <Printer size={15} />
            <span>Imprimir Ahora</span>
          </button>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#171719] border border-[#2c2c31] text-[#8c8c94] hover:text-[#f4f4f5] hover:border-[#99f6e4] flex items-center justify-center transition-colors"
            title="Cerrar vista previa (ESC)"
          >
            <X size={16} />
          </button>
        </div>
      </header>

      {/* CUERPO: HOJA EN VIVO + PANEL DE PERSONALIZACIÓN */}
      <div className="flex-1 flex overflow-hidden">
        {/* ESCENARIO DE HOJA SOBRE NEGRO PURO */}
        <div className="print-preview-stage flex-1 overflow-y-auto overflow-x-auto flex justify-center py-8 px-4 sm:px-8 bg-[#050505]">
          <div
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'top center',
              transition: 'transform 0.15s ease-out',
            }}
            className="print-preview-scaler my-auto relative"
          >
            <article
              ref={sheetRef}
              id="print-sheet"
              className={`print-sheet relative bg-white text-[#141414] shadow-[0_30px_70px_-15px_rgba(0,0,0,0.85)] rounded-sm font-serif select-text ${
                forceOnePage ? 'overflow-hidden' : ''
              }`}
              style={{
                width: `${PAPER[paper].w}mm`,
                minHeight: `${pageHeightMm}mm`,
                maxHeight: forceOnePage ? `${pageHeightMm}mm` : undefined,
                padding: `${marginMm}mm`,
                fontSize: `${fontSizePt}pt`,
                lineHeight: forceOnePage ? 1.38 : 1.48,
              }}
            >
              {/* Guía visual de salto de página (no se imprime) */}
              {!forceOnePage && estimatedPages > 1 && (
                <div
                  className="no-print pointer-events-none absolute left-0 right-0 border-t-2 border-dashed border-[#99f6e4]/70 flex justify-end pr-3"
                  style={{ top: `${pageHeightMm}mm` }}
                >
                  <span className="-mt-3 px-2 py-0.5 rounded bg-[#99f6e4] text-[#042f2e] text-[9px] font-sans font-black uppercase tracking-wider shadow">
                    Fin Página 1 · Inicio Página 2
                  </span>
                </div>
              )}

              {/* Encabezado Editorial Impreso */}
              <div className="pb-4 mb-6 font-sans border-b border-neutral-200 relative">
                <div className="flex items-center justify-between gap-4 mb-2.5">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-neutral-100 border border-neutral-200 text-[0.68em] uppercase tracking-[0.14em] text-neutral-700 font-bold">
                    {topicName || 'Estudio Bíblico'}
                  </span>
                  <span className="text-[0.72em] text-neutral-500 font-semibold">
                    {dateInfo.weekday ? `${dateInfo.weekday}, ${dateInfo.long}` : study.date}
                  </span>
                </div>
                <h1 className="text-[1.95em] font-black text-neutral-950 leading-[1.12] tracking-[-0.02em]">
                  {study.title}
                </h1>
                {study.subtitle && (
                  <p className="text-[0.94em] text-neutral-600 font-normal leading-snug mt-1.5 max-w-[92%]">
                    {study.subtitle}
                  </p>
                )}
                <div className="absolute left-0 -bottom-[1px] w-24 h-[2.5px] bg-[#ea580c]" />
              </div>

              {/* 1. Pasaje Central */}
              {sections.mainVerse && study.mainVerse?.reference && (
                <section className="mb-6 px-5 py-4 bg-orange-50/45 border border-neutral-200 border-l-[3.5px] border-l-[#ea580c] rounded-r-xl break-inside-avoid font-sans">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[0.68em] uppercase tracking-[0.14em] font-extrabold text-[#c2410c]">
                      Pasaje Principal
                    </span>
                    <span className="text-[0.76em] font-bold text-neutral-700">
                      {study.mainVerse.reference} · {study.mainVerse.version}
                    </span>
                  </div>
                  <p className="text-[1.1em] font-serif italic text-neutral-900 leading-[1.5]">
                    “{study.mainVerse.text}”
                  </p>
                </section>
              )}

              {/* 2. Puntos del Bosquejo */}
              {sections.outline && study.outlinePoints.length > 0 && (
                <section className="mb-6 font-sans">
                  <div className="flex items-center justify-between border-b border-neutral-200 pb-1.5 mb-3.5">
                    <h2 className="text-[0.72em] uppercase tracking-[0.14em] font-extrabold text-neutral-800">
                      Bosquejo de la Prédica
                    </h2>
                    <span className="text-[0.68em] font-bold text-neutral-500">
                      {study.outlinePoints.length} {study.outlinePoints.length === 1 ? 'punto' : 'puntos'}
                    </span>
                  </div>
                  <div className="space-y-3.5">
                    {study.outlinePoints.map((point, idx) => (
                      <div
                        key={point.id}
                        className="break-inside-avoid flex items-start gap-3 pb-3 border-b border-neutral-100 last:border-b-0"
                      >
                        <span className="w-6 h-6 rounded-md bg-neutral-900 text-white text-[0.72em] font-extrabold flex items-center justify-center flex-shrink-0 mt-0.5 tabular-nums">
                          {String(point.number || idx + 1).padStart(2, '0')}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="font-bold text-[1.02em] text-neutral-950 leading-snug">
                              {point.title.replace(/^\d+\.\s*/, '')}
                            </h3>
                            {point.scriptureRef && (
                              <span className="text-[0.72em] font-semibold text-[#0d9488] bg-neutral-50 border border-neutral-200 px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0">
                                {point.scriptureRef}
                              </span>
                            )}
                          </div>
                          {point.content && (
                            <p className="text-[0.9em] text-neutral-700 leading-[1.55] font-serif mt-1 whitespace-pre-line">
                              {point.content}
                            </p>
                          )}
                          {(point.verses || []).length > 0 && (
                            <div className="mt-2 pl-3 border-l-2 border-neutral-200 space-y-1">
                              {(point.verses || []).map(pv => (
                                <div key={pv.id} className="text-[0.83em] leading-snug">
                                  <span className="font-bold text-neutral-900">{pv.reference}:</span>{' '}
                                  <span className="font-serif italic text-neutral-700">{pv.text ? `“${pv.text}”` : ''}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Notas Múltiples personalizadas */}
              {sections.notes && (study.customNotes || []).some(n => n.content?.trim()) && (
                <section className="mb-6 print-notes font-sans">
                  <div className="border-b border-neutral-200 pb-1.5 mb-3">
                    <h2 className="text-[0.72em] uppercase tracking-[0.14em] font-extrabold text-neutral-800">
                      Notas del Estudio
                    </h2>
                  </div>
                  <div className="space-y-3">
                    {(study.customNotes || [])
                      .filter(n => n.content?.trim())
                      .map(n => (
                        <div key={n.id} className="break-inside-avoid p-3.5 rounded-lg border border-neutral-200 bg-neutral-50/50">
                          <h3 className="text-[0.88em] font-extrabold text-neutral-950 mb-1.5">
                            {n.title}
                          </h3>
                          <div
                            className="text-[0.86em] text-neutral-800 leading-[1.55] [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_em]:italic [&_i]:italic [&_strong]:font-extrabold [&_b]:font-extrabold [&_u]:underline [&_s]:line-through [&_strike]:line-through"
                            dangerouslySetInnerHTML={{
                              __html: /<\/?[a-z][\s\S]*>/i.test(n.content)
                                ? n.content
                                : n.content.replace(/\n/g, '<br/>'),
                            }}
                          />
                        </div>
                      ))}
                  </div>
                </section>
              )}

              {/* 3. Versículos Complementarios */}
              {sections.relatedVerses && study.relatedVerses.length > 0 && (
                <section className="mb-6 font-sans">
                  <div className="flex items-center justify-between border-b border-neutral-200 pb-1.5 mb-3">
                    <h2 className="text-[0.72em] uppercase tracking-[0.14em] font-extrabold text-neutral-800">
                      Versículos Complementarios
                    </h2>
                    <span className="text-[0.68em] font-bold text-neutral-500">
                      {study.relatedVerses.length}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {study.relatedVerses.map((verse, idx) => (
                      <div
                        key={verse.id}
                        className="break-inside-avoid pl-3.5 py-1 border-l-2 border-neutral-300"
                      >
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-[0.72em] font-extrabold text-[#c2410c] tabular-nums">
                            {idx + 1}.
                          </span>
                          <span className="font-bold text-[0.9em] text-neutral-950">
                            {verse.reference}
                          </span>
                          <span className="text-[0.72em] text-neutral-500">
                            ({verse.version})
                          </span>
                        </div>
                        <p className="text-[0.87em] font-serif italic text-neutral-700 leading-[1.48] mt-0.5">
                          “{verse.text}”
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 4. Notas Exegéticas, Listas y Tablas */}
              {sections.notes && study.detailedNotes?.trim() && (
                <section className="mb-6 print-notes font-sans">
                  <div className="border-b border-neutral-200 pb-1.5 mb-3">
                    <h2 className="text-[0.72em] uppercase tracking-[0.14em] font-extrabold text-neutral-800">
                      Notas Exegéticas y Apuntes
                    </h2>
                  </div>
                  <div className="text-[0.89em] text-neutral-800 leading-[1.55] font-serif p-4 rounded-xl bg-neutral-50/70 border border-neutral-200/80">
                    <MarkdownRenderer content={study.detailedNotes} />
                  </div>
                </section>
              )}

              {/* 5. Avisos de Púlpito */}
              {sections.quickNotes && activeQuickNotes.length > 0 && (
                <section className="mb-5 font-sans">
                  <div className="border-b border-neutral-200 pb-1.5 mb-2.5">
                    <h2 className="text-[0.72em] uppercase tracking-[0.14em] font-extrabold text-neutral-800">
                      Avisos de Púlpito
                    </h2>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-[0.83em]">
                    {activeQuickNotes.map(n => (
                      <div
                        key={n.id}
                        className="p-2.5 bg-neutral-50 border border-neutral-200 rounded-lg break-inside-avoid"
                      >
                        {n.tag && (
                          <span className="inline-block font-extrabold text-[0.68em] uppercase tracking-wider px-1.5 py-0.5 bg-neutral-900 text-white rounded mr-1.5">
                            {n.tag}
                          </span>
                        )}
                        <span className="text-neutral-800 font-medium">{n.text}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <footer className="mt-8 pt-2.5 border-t border-neutral-200 text-[0.66em] text-neutral-500 flex items-center justify-between font-sans tracking-wide">
                <span className="font-semibold uppercase">Prédicas · Hoja de Estudio y Púlpito</span>
                <span>{PAPER[paper].label} · {estimatedPages === 1 ? '1 página' : `${estimatedPages} páginas`}</span>
              </footer>
            </article>
          </div>
        </div>

        {/* PANEL DERECHO DE PERSONALIZACIÓN ESTILO FINANZAS DARK */}
        <aside className="print-preview-panel w-72 sm:w-80 bg-[#111113] border-l border-[#202023] flex flex-col text-[#f4f4f5] flex-shrink-0 select-none">
          <div className="px-5 py-4 border-b border-[#202023]">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8c8c94]">
              Ajustes Profesionales
            </p>
            <h3 className="font-bold text-sm text-[#f4f4f5] mt-0.5">
              Personalizar Impresión
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5 scrollbar-none">
            {/* Control de Páginas: 1 página vs Automático */}
            <div className="p-3.5 rounded-[16px] bg-[#171719] border border-[#202023] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#f4f4f5] flex items-center gap-1.5">
                  {estimatedPages === 1 ? (
                    <CheckCircle2 size={14} className="text-[#99f6e4]" />
                  ) : (
                    <AlertTriangle size={14} className="text-[#f0a442]" />
                  )}
                  <span>{estimatedPages === 1 ? 'Cabe en 1 página' : `Ocupa ${estimatedPages} páginas`}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (forceOnePage) {
                      setForceOnePage(false);
                    } else {
                      handleFitOnePage();
                    }
                  }}
                  className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all ${
                    forceOnePage
                      ? 'bg-[#99f6e4] text-black'
                      : 'bg-[#222222] text-white hover:bg-[#2E2E2E]'
                  }`}
                >
                  {forceOnePage ? '1 Pág. Activo' : 'Forzar 1 Pág.'}
                </button>
              </div>
              {estimatedPages > 1 && !forceOnePage && (
                <p className="text-[10px] text-[#8c8c94] leading-relaxed">
                  Reduce la fuente punto por punto o pulsa <strong className="text-white">Forzar 1 Pág.</strong> para imprimir todo en una sola hoja.
                </p>
              )}
            </div>

            {/* 1. Formato de Papel */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-[#8c8c94] uppercase tracking-wider">
                Formato de Papel
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['letter', 'a4', 'oficio', 'legal', 'a5'] as PaperSize[]).map(key => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPaper(key)}
                    className={`py-2 px-2 rounded-full text-xs font-semibold transition-all border ${
                      paper === key
                        ? 'bg-[#99f6e4] text-[#042f2e] border-transparent font-bold'
                        : 'bg-[#171719] text-[#8c8c94] border-[#202023] hover:text-[#f4f4f5] hover:border-[#2c2c31]'
                    }`}
                  >
                    {PAPER[key].label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Tamaño de Fuente */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#8c8c94] uppercase tracking-wider">
                  Tamaño de Fuente
                </span>
                <span className="text-[10px] font-mono text-[#99f6e4] font-bold">
                  {fontSizePt} pt
                </span>
              </div>

              <div className="flex items-center bg-[#171719] rounded-full p-1 border border-[#202023]">
                <button
                  type="button"
                  onClick={() => setFontSizePt(pt => Math.max(7, pt - 1))}
                  className="w-9 h-8 rounded-full flex items-center justify-center text-white bg-[#202023] hover:bg-[#2c2c31] active:scale-95 transition-all"
                  title="Reducir 1 punto"
                >
                  <Minus size={14} />
                </button>
                <span className="flex-1 text-center font-mono text-sm font-bold text-white tabular-nums">
                  {fontSizePt} <span className="text-[10px] font-semibold text-[#8c8c94]">pt</span>
                </span>
                <button
                  type="button"
                  onClick={() => setFontSizePt(pt => Math.min(20, pt + 1))}
                  className="w-9 h-8 rounded-full flex items-center justify-center text-white bg-[#202023] hover:bg-[#2c2c31] active:scale-95 transition-all"
                  title="Aumentar 1 punto"
                >
                  <Plus size={14} />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1 bg-[#171719] p-1 rounded-full border border-[#202023]">
                {([
                  { label: 'Pequeño', pt: 9 },
                  { label: 'Normal', pt: 11 },
                  { label: 'Grande', pt: 13 },
                ] as const).map(opt => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setFontSizePt(opt.pt)}
                    className={`py-1.5 rounded-full text-[11px] font-semibold transition-all ${
                      fontSizePt === opt.pt
                        ? 'bg-[#99f6e4] text-[#042f2e] font-bold'
                        : 'text-[#8c8c94] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Márgenes de Hoja */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-[#8c8c94] uppercase tracking-wider">
                Márgenes ({marginMm} mm)
              </span>
              <div className="flex bg-[#171719] p-1 rounded-full border border-[#202023]">
                {(['estrecho', 'normal', 'amplio'] as MarginMode[]).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMarginMode(m)}
                    className={`flex-1 py-1.5 rounded-full text-[11px] font-semibold transition-all ${
                      marginMode === m
                        ? 'bg-[#99f6e4] text-[#042f2e] font-bold'
                        : 'text-[#8c8c94] hover:text-white'
                    }`}
                  >
                    {MARGINS[m].label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Secciones en el Papel */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-[#8c8c94] uppercase tracking-wider">
                Secciones a Incluir
              </span>
              <div className="bg-[#171719] rounded-[16px] border border-[#202023] divide-y divide-[#202023] overflow-hidden">
                {sectionItems.map(item => {
                  const active = sections[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleSection(item.key)}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-white/[0.03] transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <item.icon
                          size={14}
                          className={active ? 'text-[#99f6e4] flex-shrink-0' : 'text-[#666666] flex-shrink-0'}
                        />
                        <span className={`text-xs font-semibold truncate ${active ? 'text-[#f4f4f5]' : 'text-[#8c8c94]'}`}>
                          {item.label}
                        </span>
                      </div>
                      <span
                        className={`w-9 h-5 rounded-full p-0.5 transition-colors flex-shrink-0 ${
                          active ? 'bg-[#99f6e4]' : 'bg-[#2A2A2A]'
                        }`}
                      >
                        <span
                          className={`block w-4 h-4 rounded-full transition-transform ${
                            active ? 'translate-x-4 bg-[#042f2e]' : 'bg-[#8c8c94]'
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Zoom en Pantalla */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-[#8c8c94] uppercase tracking-wider">
                Zoom en Pantalla
              </span>
              <div className="flex items-center bg-[#171719] rounded-full p-1 border border-[#202023]">
                <button
                  type="button"
                  onClick={() => setZoom(z => Math.max(50, z - 10))}
                  className="p-2 rounded-full text-[#8c8c94] hover:text-white hover:bg-white/[0.08] transition-colors"
                  title="Alejar"
                >
                  <ZoomOut size={14} />
                </button>
                <span className="flex-1 text-center font-mono text-xs font-bold text-white tabular-nums">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom(z => Math.min(140, z + 10))}
                  className="p-2 rounded-full text-[#8c8c94] hover:text-white hover:bg-white/[0.08] transition-colors"
                  title="Acercar"
                >
                  <ZoomIn size={14} />
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-[#202023] bg-[#111113]">
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-3 rounded-xl bg-[#99f6e4] hover:bg-[#5eead4] text-[#042f2e] font-bold text-xs sm:text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <Printer size={15} />
              <span>Imprimir ({estimatedPages === 1 ? '1 página' : `${estimatedPages} págs.`})</span>
            </button>
          </div>
        </aside>
      </div>
    </div>,
    document.body
  );
};

export default PrintPreviewModal;

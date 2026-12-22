import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Download, ZoomIn, ZoomOut } from 'lucide-react';

interface ImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  title: string;
}

export const ImageModal: React.FC<ImageModalProps> = ({
  isOpen,
  onClose,
  imageUrl,
  title,
}) => {
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    if (!isOpen) {
      setZoom(100);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') setZoom(z => Math.min(250, z + 25));
      if (e.key === '-') setZoom(z => Math.max(50, z - 25));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] w-screen h-screen bg-[#080809] flex flex-col font-sans select-none animate-fadeIn"
      onClick={onClose}
    >
      {/* Cabecera */}
      <div
        className="flex items-center justify-between gap-3 px-4 sm:px-8 pt-[max(0.875rem,env(safe-area-inset-top,0px))] pb-3.5 bg-[#111113] border-b border-[#202023] text-[#f4f4f5] flex-shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-xs sm:text-sm font-bold truncate">{title}</h3>
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[#171719] border border-[#202023] rounded-full p-1 gap-1">
            <button
              type="button"
              onClick={() => setZoom(z => Math.max(50, z - 25))}
              className="p-1.5 rounded-full text-white/75 hover:text-white transition-colors"
              title="Alejar"
            >
              <ZoomOut size={15} />
            </button>
            <span className="px-2 text-xs font-mono font-bold min-w-[44px] text-center tabular-nums">{zoom}%</span>
            <button
              type="button"
              onClick={() => setZoom(z => Math.min(250, z + 25))}
              className="p-1.5 rounded-full text-white/75 hover:text-white transition-colors"
              title="Acercar"
            >
              <ZoomIn size={15} />
            </button>
          </div>

          <a
            href={imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            download={title || 'imagen'}
            className="w-9 h-9 text-white/75 hover:text-white rounded-full bg-[#171719] border border-[#2c2c31] hover:border-[#FBBF24] flex items-center justify-center transition-colors"
            title="Descargar imagen"
          >
            <Download size={15} />
          </a>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#FBBF24] text-[#451A03] hover:bg-[#FDE68A] active:scale-95 transition-all"
            title="Cerrar visor"
          >
            <X size={14} />
            <span>Cerrar</span>
          </button>
        </div>
      </div>

      {/* Lienzo de imagen centrada */}
      <div className="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8">
        <img
          src={imageUrl}
          alt={title}
          onClick={(e) => e.stopPropagation()}
          style={{ transform: `scale(${zoom / 100})` }}
          className="max-h-[85vh] max-w-full object-contain rounded-xl transition-transform duration-200 shadow-2xl"
        />
      </div>
    </div>,
    document.body
  );
};

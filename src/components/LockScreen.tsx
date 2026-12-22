import React, { useEffect, useState } from 'react';
import { ShieldCheck, Sun, Moon, Delete, Lock, Sparkles, BookOpen, Clock, X } from 'lucide-react';
import { BibleBrandIcon } from './BibleBrandIcon';

interface LockScreenProps {
  mode: 'unlock' | 'setup';
  savedPin: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onUnlock: () => void;
  onSavePin: (pin: string) => void;
  onCancelSetup?: () => void;
  onRemovePin?: () => void;
}

export const LockScreen: React.FC<LockScreenProps> = ({
  mode,
  savedPin,
  theme,
  onToggleTheme,
  onUnlock,
  onSavePin,
  onCancelSetup,
  onRemovePin,
}) => {
  const [pin, setPin] = useState('');
  const [confirmStep, setConfirmStep] = useState(false);
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState('');

  const isLight = theme === 'light';

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    setError('');
    const next = pin + digit;
    setPin(next);

    if (next.length === 4) {
      setTimeout(() => {
        if (mode === 'unlock') {
          if (next === savedPin) {
            setPin('');
            onUnlock();
          } else {
            setError('PIN incorrecto. Intenta de nuevo.');
            setPin('');
          }
        } else {
          if (!confirmStep) {
            setFirstPin(next);
            setConfirmStep(true);
            setPin('');
          } else if (next === firstPin) {
            onSavePin(next);
            setPin('');
            setConfirmStep(false);
            setFirstPin('');
          } else {
            setError('Los códigos no coinciden. Vuelve a ingresarlo.');
            setConfirmStep(false);
            setFirstPin('');
            setPin('');
          }
        }
      }, 120);
    }
  };

  const handleBackspace = () => {
    setError('');
    setPin(prev => prev.slice(0, -1));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape' && mode === 'setup' && onCancelSetup) {
        onCancelSetup();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

  return (
    <div
      className={`fixed inset-0 z-[120] min-h-[100dvh] w-full overflow-y-auto flex flex-col items-center justify-center px-4 pt-[max(1.25rem,calc(env(safe-area-inset-top,0px)+0.75rem))] pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] sm:py-8 font-sans select-none transition-colors duration-200 ${
        isLight ? 'bg-[#F3F5F8] text-[#09090B]' : 'bg-[#080809] text-[#F4F4F5]'
      }`}
    >
      {/* Barra superior estilo Finanzas /acceso */}
      <div className="w-full max-w-[920px] flex items-center justify-between mb-4 sm:mb-5">
        <div
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
            isLight
              ? 'bg-white border-[#E5E9F0] text-[#0F172A]'
              : 'bg-[#111113] border-[#202023] text-[#E4E4E7]'
          }`}
        >
          <ShieldCheck size={14} className="text-[#D97706] dark:text-[#FBBF24]" />
          <span>Acceso privado · Prédicas</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors ${
              isLight
                ? 'bg-white border-[#E5E9F0] text-[#0F172A] hover:bg-amber-50'
                : 'bg-[#111113] border-[#202023] text-[#F4F4F5] hover:bg-[#1B1B1F]'
            }`}
            title={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
          >
            {isLight ? <Moon size={15} /> : <Sun size={15} />}
          </button>

          {mode === 'setup' && onCancelSetup && (
            <button
              type="button"
              onClick={onCancelSetup}
              className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors ${
                isLight
                  ? 'bg-white border-[#E5E9F0] text-[#64748B] hover:text-black'
                  : 'bg-[#111113] border-[#202023] text-[#8C8C94] hover:text-white'
              }`}
              title="Cancelar"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Grid Bento de 2 columnas (en móvil el teclado PIN va primero arriba del pliegue) */}
      <div className="w-full max-w-[920px] grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Tarjeta de Acceso / PIN (primera en móvil, derecha en escritorio) */}
        <section
          className={`order-1 lg:order-2 lg:col-span-6 rounded-[24px] border p-6 sm:p-7 flex flex-col justify-between gap-5 ${
            isLight
              ? 'bg-white border-[#E5E9F0] shadow-sm'
              : 'bg-[#111113] border-[#202023]'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div
                className={`w-12 h-12 rounded-[14px] flex items-center justify-center border ${
                  isLight
                    ? 'bg-amber-50 border-amber-200 text-[#D97706]'
                    : 'bg-[#121922] border-[#FBBF24]/30 text-[#F8FAFC]'
                }`}
              >
                <BibleBrandIcon size={24} />
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase ${
                  isLight
                    ? 'bg-amber-50 text-[#D97706] border border-amber-200'
                    : 'bg-[#FBBF24]/12 text-[#FBBF24] border border-[#FBBF24]/25'
                }`}
              >
                <Lock size={11} />
                <span>{mode === 'setup' ? 'Configurar PIN' : 'Bloqueado'}</span>
              </span>
            </div>

            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">
                {mode === 'unlock'
                  ? 'Ingresa tu PIN de acceso'
                  : confirmStep
                    ? 'Confirma tu nuevo PIN'
                    : 'Protege tus prédicas con PIN'}
              </h1>
              <p className={`text-xs sm:text-sm mt-1 leading-relaxed ${isLight ? 'text-[#64748B]' : 'text-[#8C8C94]'}`}>
                {mode === 'unlock'
                  ? 'Tu biblioteca de estudios y bosquejos está protegida localmente.'
                  : confirmStep
                    ? 'Vuelve a ingresar los 4 dígitos para confirmar.'
                    : 'Elige un código de 4 dígitos para bloquear y desbloquear tu estudio.'}
              </p>
            </div>
          </div>

          {/* 4 puntos indicadores */}
          <div className="flex flex-col items-center gap-2 py-1">
            <div className="flex items-center gap-3.5">
              {[0, 1, 2, 3].map(i => {
                const filled = i < pin.length;
                return (
                  <span
                    key={i}
                    className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                      filled
                        ? 'bg-[#D97706] dark:bg-[#FBBF24] scale-110 shadow-[0_0_12px_rgba(251,191,36,0.5)]'
                        : isLight
                          ? 'bg-[#E2E8F0]'
                          : 'bg-[#242429]'
                    }`}
                  />
                );
              })}
            </div>
            {error ? (
              <span className="text-xs font-semibold text-rose-500">{error}</span>
            ) : (
              <span className="text-[11px] text-transparent select-none">.</span>
            )}
          </div>

          {/* Teclado numérico táctil optimizado para móvil */}
          <div className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto w-full">
            {keys.map((k, idx) => {
              if (k === '') return <div key={idx} />;
              if (k === 'del') {
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={handleBackspace}
                    className={`h-13 rounded-2xl flex items-center justify-center transition-all active:scale-95 ${
                      isLight
                        ? 'bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155]'
                        : 'bg-[#17171B] hover:bg-[#222228] text-[#A1A1AA]'
                    }`}
                    title="Borrar"
                  >
                    <Delete size={18} />
                  </button>
                );
              }
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleDigit(k)}
                  className={`h-13 rounded-2xl text-lg font-bold border transition-all active:scale-95 ${
                    isLight
                      ? 'bg-[#F8FAFC] hover:bg-amber-50 border-[#E2E8F0] hover:border-amber-300 text-[#0F172A]'
                      : 'bg-[#17171B] hover:bg-[#1E2530] border-[#232329] hover:border-[#FBBF24]/40 text-white'
                  }`}
                >
                  {k}
                </button>
              );
            })}
          </div>

          {mode === 'setup' && savedPin && onRemovePin && (
            <button
              type="button"
              onClick={onRemovePin}
              className="w-full py-2.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 transition-colors"
            >
              Quitar bloqueo con PIN
            </button>
          )}
        </section>

        {/* Tarjeta Showcase Celestial (segunda en móvil, izquierda en escritorio) */}
        <section
          className={`order-2 lg:order-1 lg:col-span-6 rounded-[24px] border p-6 sm:p-7 flex flex-col justify-between gap-5 ${
            isLight
              ? 'bg-white border-[#E5E9F0] shadow-sm'
              : 'bg-[#101318] border-[#1F242E]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                isLight
                  ? 'bg-amber-50 text-[#D97706] border border-amber-200'
                  : 'bg-[#FBBF24]/12 text-[#FBBF24] border border-[#FBBF24]/25'
              }`}
            >
              <Sparkles size={11} />
              <span>Estudio Privado</span>
            </span>
            <span className={`text-[11px] font-mono ${isLight ? 'text-[#64748B]' : 'text-[#8C8C94]'}`}>
              RVR1960 · Local
            </span>
          </div>

          {/* Emblema celestial */}
          <div
            className={`relative rounded-[18px] border p-7 flex flex-col items-center justify-center text-center overflow-hidden ${
              isLight
                ? 'bg-gradient-to-br from-amber-50 via-white to-amber-100/70 border-amber-100'
                : 'bg-gradient-to-br from-[#111923] via-[#111317] to-[#121922] border-[#1E293B]'
            }`}
          >
            <div className="w-16 h-16 rounded-2xl bg-[#D97706]/12 dark:bg-[#FBBF24]/15 border border-[#D97706]/25 dark:border-[#FBBF24]/30 flex items-center justify-center text-[#D97706] dark:text-[#F8FAFC] mb-3 shadow-lg">
              <BibleBrandIcon size={34} />
            </div>
            <h2 className="text-lg font-extrabold tracking-tight">
              Prédicas y Modo Púlpito
            </h2>
            <p className={`text-xs mt-1 max-w-xs leading-relaxed ${isLight ? 'text-[#64748B]' : 'text-[#8C8C94]'}`}>
              Tus bosquejos, versículos complementarios, notas exegéticas y proyección listos en cualquier dispositivo.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              className={`p-3.5 rounded-[14px] border flex items-start gap-2.5 ${
                isLight ? 'bg-[#F8FAFC] border-[#E5E9F0]' : 'bg-[#151820] border-[#222733]'
              }`}
            >
              <div className="w-8 h-8 rounded-[10px] bg-[#D97706]/12 dark:bg-[#FBBF24]/15 text-[#D97706] dark:text-[#FBBF24] flex items-center justify-center flex-shrink-0">
                <BookOpen size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold leading-tight">Biblia y Bosquejos</p>
                <p className={`text-[11px] mt-0.5 ${isLight ? 'text-[#64748B]' : 'text-[#8C8C94]'}`}>
                  66 libros RVR1960 y citas enlazadas
                </p>
              </div>
            </div>

            <div
              className={`p-3.5 rounded-[14px] border flex items-start gap-2.5 ${
                isLight ? 'bg-[#F8FAFC] border-[#E5E9F0]' : 'bg-[#151820] border-[#222733]'
              }`}
            >
              <div className="w-8 h-8 rounded-[10px] bg-[#D97706]/12 dark:bg-[#FBBF24]/15 text-[#D97706] dark:text-[#FBBF24] flex items-center justify-center flex-shrink-0">
                <Clock size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold leading-tight">Listo para el Púlpito</p>
                <p className={`text-[11px] mt-0.5 ${isLight ? 'text-[#64748B]' : 'text-[#8C8C94]'}`}>
                  Proyección oscura e impresión 1 pág.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default LockScreen;

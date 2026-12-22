import React, { useState, useEffect } from 'react';
import { X, Mail, CheckCircle2, LogOut, Shield, User } from 'lucide-react';

export interface GoogleUserProfile {
  name: string;
  email: string;
  picture?: string;
  connectedAt: string;
  provider: 'google-oauth' | 'gmail-local';
}

export const GoogleGLogo: React.FC<{ size?: number; className?: string }> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export const GoogleAvatarBadge: React.FC<{
  profile: GoogleUserProfile | null;
  size?: 'sm' | 'md' | 'lg';
}> = ({ profile, size = 'md' }) => {
  const dims =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-14 h-14' : 'w-9 h-9';
  const badgeDims =
    size === 'sm' ? 'w-3.5 h-3.5 -bottom-0.5 -right-0.5' : size === 'lg' ? 'w-5 h-5 bottom-0 right-0' : 'w-4 h-4 -bottom-0.5 -right-0.5';
  const gSize = size === 'sm' ? 9 : size === 'lg' ? 12 : 10;

  const initials = profile?.name
    ? profile.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map(w => w[0].toUpperCase())
        .join('')
    : '';

  return (
    <div className={`relative ${dims} flex-shrink-0`}>
      {/* Trazo / anillo circular de colores de Google */}
      <div
        className="w-full h-full rounded-full p-[2px]"
        style={{
          background: 'conic-gradient(from -45deg, #4285F4 0deg 90deg, #34A853 90deg 180deg, #FBBC05 180deg 270deg, #EA4335 270deg 360deg)',
        }}
      >
        <div className="w-full h-full rounded-full bg-[var(--sn-surface)] flex items-center justify-center overflow-hidden">
          {profile?.picture ? (
            <img
              src={profile.picture}
              alt={profile.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : profile ? (
            <span className="text-[11px] font-black text-[var(--sn-forest)] dark:text-[#a5ec6d]">
              {initials || <User size={14} />}
            </span>
          ) : (
            <GoogleGLogo size={size === 'lg' ? 24 : 15} />
          )}
        </div>
      </div>

      {/* Distintivo de Google en la esquina inferior derecha */}
      <span
        className={`absolute ${badgeDims} rounded-full bg-white dark:bg-[#111113] border border-black/10 dark:border-white/15 flex items-center justify-center shadow-xs`}
      >
        <GoogleGLogo size={gSize} />
      </span>
    </div>
  );
};

interface GoogleProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: GoogleUserProfile | null;
  onSaveProfile: (profile: GoogleUserProfile) => void;
  onDisconnect: () => void;
}

export const GoogleProfileModal: React.FC<GoogleProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  onSaveProfile,
  onDisconnect,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [picture, setPicture] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(profile?.name || '');
      setEmail(profile?.email || '');
      setPicture(profile?.picture || '');
      setError('');
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const googleClientId = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_GOOGLE_CLIENT_ID;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const cleanName = name.trim() || cleanEmail.split('@')[0] || 'Usuario';
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Ingresa un correo electrónico de Gmail válido.');
      return;
    }
    onSaveProfile({
      name: cleanName,
      email: cleanEmail,
      picture: picture.trim() || undefined,
      connectedAt: new Date().toISOString(),
      provider: 'gmail-local',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 font-sans animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="sn-dialog w-full max-w-md overflow-hidden animate-scaleIn"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--sn-border)]">
          <div className="flex items-center gap-3">
            <GoogleAvatarBadge profile={profile} size="sm" />
            <div>
              <h3 className="text-sm font-bold text-[var(--sn-text-strong)]">
                Cuenta Google / Gmail
              </h3>
              <p className="text-[11px] text-[var(--sn-muted)]">
                {profile ? 'Perfil conectado en este dispositivo' : 'Vincula tu perfil para personalizar el panel'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="sn-circle-btn w-8 h-8"
            aria-label="Cerrar"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {profile && (
            <div className="sn-tile p-4 flex items-center gap-3.5">
              <GoogleAvatarBadge profile={profile} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-[var(--sn-text-strong)] truncate">
                    {profile.name}
                  </span>
                  <CheckCircle2 size={14} className="text-[#1ea952] flex-shrink-0" />
                </div>
                <p className="text-xs text-[var(--sn-muted)] truncate">{profile.email}</p>
                <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#a5ec6d]/25 text-[#163a1c] dark:text-[#a5ec6d]">
                  <GoogleGLogo size={10} />
                  {profile.provider === 'google-oauth' ? 'Google OAuth activo' : 'Gmail vinculado'}
                </span>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label className="sn-eyebrow block">Nombre para mostrar</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Ej. Pastor David Morales"
                className="sn-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="sn-eyebrow block">Correo Gmail</label>
              <div className="relative">
                <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sn-dim)]" />
                <input
                  type="email"
                  value={email}
                  onChange={e => {
                    setEmail(e.target.value);
                    setError('');
                  }}
                  placeholder="tucorreo@gmail.com"
                  className="sn-input w-full pl-9 pr-3.5 py-2.5 text-sm"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="sn-eyebrow block">URL de foto de perfil (opcional)</label>
              <input
                type="url"
                value={picture}
                onChange={e => setPicture(e.target.value)}
                placeholder="https://..."
                className="sn-input w-full px-3.5 py-2.5 text-xs"
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-red-500">{error}</p>
            )}

            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#a5ec6d]/12 border border-[#a5ec6d]/30 text-[11px] text-[var(--sn-text)] leading-relaxed">
              <Shield size={14} className="text-[#1ea952] flex-shrink-0 mt-0.5" />
              <span>
                {googleClientId
                  ? 'Google OAuth está disponible mediante VITE_GOOGLE_CLIENT_ID. Tu perfil también se guarda de forma local y privada.'
                  : 'Tu cuenta se vincula localmente en este navegador (sin enviar tu contraseña ni datos a terceros). Si luego configuras VITE_GOOGLE_CLIENT_ID en Vercel podrás usar inicio de sesión OAuth oficial.'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              {profile ? (
                <button
                  type="button"
                  onClick={() => {
                    onDisconnect();
                    onClose();
                  }}
                  className="sn-btn-sec px-3.5 py-2 text-xs inline-flex items-center gap-1.5 text-red-500 hover:border-red-500/40"
                >
                  <LogOut size={13} />
                  <span>Desconectar</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="sn-btn-sec px-4 py-2 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="sn-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
                >
                  <GoogleGLogo size={12} />
                  <span>{profile ? 'Actualizar perfil' : 'Conectar Gmail'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default GoogleProfileModal;

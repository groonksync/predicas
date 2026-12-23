import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Image as ImageIcon,
  Film,
  Plus,
  Trash2,
  Maximize2,
  Play,
  Upload,
  Link as LinkIcon,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  HardDrive,
  Loader2,
  ZoomIn,
  ZoomOut,
  Download,
  ExternalLink,
} from 'lucide-react';
import { ResourceImage, ResourceVideo } from '../types';
import {
  saveLocalMedia,
  getLocalMediaBlob,
  deleteLocalMedia,
  captureVideoThumbnail,
  getYouTubeThumbnail,
  getVideoEmbedInfo,
  detectVideoPlatform,
  VideoPlatform,
} from '../utils/localMediaStore';

const PLATFORM_META: Record<VideoPlatform, { label: string; bg: string; badge: string }> = {
  youtube: {
    label: 'YouTube',
    bg: 'from-[#1f0a0a] via-[#121214] to-[#080809]',
    badge: 'bg-red-600/85 text-white',
  },
  tiktok: {
    label: 'TikTok',
    bg: 'from-[#0b1f22] via-[#111114] to-[#230b14]',
    badge: 'bg-black/80 text-[#5eead4] border border-[#5eead4]/30',
  },
  instagram: {
    label: 'Instagram',
    bg: 'from-[#281124] via-[#1b1121] to-[#2c1a0e]',
    badge: 'bg-gradient-to-r from-[#d946ef]/85 to-[#f97316]/85 text-white',
  },
  facebook: {
    label: 'Facebook',
    bg: 'from-[#0c1d3d] via-[#101622] to-[#090c12]',
    badge: 'bg-blue-600/85 text-white',
  },
  local: {
    label: 'Local · Equipo',
    bg: 'from-[#0e2d2b] via-[#131d21] to-[#09090b]',
    badge: 'bg-black/75 text-[#99f6e4]',
  },
  web: {
    label: 'Video web',
    bg: 'from-[#171719] to-[#080809]',
    badge: 'bg-black/75 text-white/90',
  },
};

interface MediaGalleryProps {
  images: ResourceImage[];
  videos: ResourceVideo[];
  onChangeImages: (images: ResourceImage[]) => void;
  onChangeVideos: (videos: ResourceVideo[]) => void;
}

export const MediaGallery: React.FC<MediaGalleryProps> = ({
  images,
  videos,
  onChangeImages,
  onChangeVideos,
}) => {
  const totalCount = images.length + videos.length;
  const [isOpen, setIsOpen] = useState(totalCount > 0);
  const [addMode, setAddMode] = useState<'none' | 'image' | 'video'>('none');
  const [imageSource, setImageSource] = useState<'file' | 'url'>('file');
  const [videoSource, setVideoSource] = useState<'file' | 'url'>('file');

  const [newImgTitle, setNewImgTitle] = useState('');
  const [newImgUrl, setNewImgUrl] = useState('');
  const [newVidTitle, setNewVidTitle] = useState('');
  const [newVidUrl, setNewVidUrl] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // URLs temporales (ObjectURL) para recursos locales cargados desde IndexedDB
  const [localUrls, setLocalUrls] = useState<Record<string, string>>({});
  const createdUrlsRef = useRef<string[]>([]);

  // Visor en pantalla completa (imagen o video)
  const [lightboxImageIndex, setLightboxImageIndex] = useState<number | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState(100);
  const [activeVideo, setActiveVideo] = useState<{
    video: ResourceVideo;
    playUrl: string;
    platform: VideoPlatform;
    vertical: boolean;
    isEmbed: boolean;
  } | null>(null);

  const imageFileInputRef = useRef<HTMLInputElement>(null);
  const videoFileInputRef = useRef<HTMLInputElement>(null);

  // Cargar ObjectURLs de imágenes locales guardadas en IndexedDB
  useEffect(() => {
    let active = true;
    const localImages = images.filter(img => img.isLocal && img.localKey && !localUrls[img.localKey]);
    if (localImages.length === 0) return;

    (async () => {
      const updates: Record<string, string> = {};
      for (const img of localImages) {
        if (!img.localKey) continue;
        const blob = await getLocalMediaBlob(img.localKey);
        if (blob && active) {
          const url = URL.createObjectURL(blob);
          createdUrlsRef.current.push(url);
          updates[img.localKey] = url;
        }
      }
      if (active && Object.keys(updates).length > 0) {
        setLocalUrls(prev => ({ ...prev, ...updates }));
      }
    })();

    return () => { active = false; };
  }, [images, localUrls]);

  // Limpiar ObjectURLs al desmontar
  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach(u => URL.revokeObjectURL(u));
    };
  }, []);

  // Atajos de teclado en el visor de imágenes/videos
  useEffect(() => {
    if (lightboxImageIndex === null && !activeVideo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxImageIndex(null);
        setActiveVideo(null);
      }
      if (lightboxImageIndex !== null) {
        if (e.key === 'ArrowRight' && lightboxImageIndex < images.length - 1) {
          setLightboxImageIndex(lightboxImageIndex + 1);
          setLightboxZoom(100);
        }
        if (e.key === 'ArrowLeft' && lightboxImageIndex > 0) {
          setLightboxImageIndex(lightboxImageIndex - 1);
          setLightboxZoom(100);
        }
        if (e.key === '+' || e.key === '=') setLightboxZoom(z => Math.min(250, z + 25));
        if (e.key === '-') setLightboxZoom(z => Math.max(50, z - 25));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImageIndex, activeVideo, images.length]);

  const resolveImageSrc = (img: ResourceImage) => {
    if (img.isLocal && img.localKey) {
      return localUrls[img.localKey] || img.url;
    }
    return img.url;
  };

  // Subir 1 o varias imágenes locales (guardadas en IndexedDB sin subir a la nube)
  const handleSelectImageFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsProcessing(true);
    try {
      const added: ResourceImage[] = [];
      const urlUpdates: Record<string, string> = {};

      for (const file of files) {
        const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const localKey = `local-${id}`;
        await saveLocalMedia(localKey, file);
        const objUrl = URL.createObjectURL(file);
        createdUrlsRef.current.push(objUrl);
        urlUpdates[localKey] = objUrl;

        added.push({
          id,
          title: newImgTitle.trim() || file.name.replace(/\.[^/.]+$/, ''),
          url: '',
          isLocal: true,
          localKey,
        });
      }

      setLocalUrls(prev => ({ ...prev, ...urlUpdates }));
      onChangeImages([...images, ...added]);
      setNewImgTitle('');
      setAddMode('none');
      setIsOpen(true);
    } finally {
      setIsProcessing(false);
      if (imageFileInputRef.current) imageFileInputRef.current.value = '';
    }
  };

  // Añadir imagen por URL
  const handleAddImageUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newImgUrl.trim()) return;
    const newImage: ResourceImage = {
      id: `img-${Date.now()}`,
      title: newImgTitle.trim() || 'Imagen de estudio',
      url: newImgUrl.trim(),
    };
    onChangeImages([...images, newImage]);
    setNewImgTitle('');
    setNewImgUrl('');
    setAddMode('none');
    setIsOpen(true);
  };

  // Seleccionar video local desde la computadora/dispositivo (reproducción directa + carátula automática)
  const handleSelectVideoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsProcessing(true);
    try {
      const added: ResourceVideo[] = [];
      const urlUpdates: Record<string, string> = {};

      for (const file of files) {
        const id = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const localKey = `local-${id}`;
        await saveLocalMedia(localKey, file);
        const thumbnail = await captureVideoThumbnail(file);
        const objUrl = URL.createObjectURL(file);
        createdUrlsRef.current.push(objUrl);
        urlUpdates[localKey] = objUrl;

        added.push({
          id,
          title: newVidTitle.trim() || file.name.replace(/\.[^/.]+$/, ''),
          url: '',
          isLocal: true,
          localKey,
          thumbnail: thumbnail || undefined,
          fileName: file.name,
        });
      }

      setLocalUrls(prev => ({ ...prev, ...urlUpdates }));
      onChangeVideos([...videos, ...added]);
      setNewVidTitle('');
      setAddMode('none');
      setIsOpen(true);
    } finally {
      setIsProcessing(false);
      if (videoFileInputRef.current) videoFileInputRef.current.value = '';
    }
  };

  // Añadir video por enlace (YouTube o MP4)
  const handleAddVideoUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVidUrl.trim()) return;
    const url = newVidUrl.trim();
    const ytThumb = getYouTubeThumbnail(url);
    const newVideo: ResourceVideo = {
      id: `vid-${Date.now()}`,
      title: newVidTitle.trim() || 'Video de apoyo',
      url,
      thumbnail: ytThumb || undefined,
    };
    onChangeVideos([...videos, newVideo]);
    setNewVidTitle('');
    setNewVidUrl('');
    setAddMode('none');
    setIsOpen(true);
  };

  const handleDeleteImage = async (img: ResourceImage) => {
    if (img.isLocal && img.localKey) {
      await deleteLocalMedia(img.localKey);
    }
    onChangeImages(images.filter(i => i.id !== img.id));
  };

  const handleDeleteVideo = async (vid: ResourceVideo) => {
    if (vid.isLocal && vid.localKey) {
      await deleteLocalMedia(vid.localKey);
    }
    onChangeVideos(videos.filter(v => v.id !== vid.id));
  };

  const handleOpenVideo = async (vid: ResourceVideo) => {
    if (vid.isLocal && vid.localKey) {
      let url = localUrls[vid.localKey];
      if (!url) {
        const blob = await getLocalMediaBlob(vid.localKey);
        if (!blob) {
          alert('Este video local no se encuentra en este dispositivo. Vuelve a seleccionarlo desde tu computadora.');
          return;
        }
        url = URL.createObjectURL(blob);
        createdUrlsRef.current.push(url);
        setLocalUrls(prev => ({ ...prev, [vid.localKey!]: url }));
      }
      setActiveVideo({ video: vid, playUrl: url, platform: 'local', vertical: false, isEmbed: false });
      return;
    }

    const info = getVideoEmbedInfo(vid.url);
    setActiveVideo({
      video: vid,
      playUrl: info.embedUrl || vid.url,
      platform: info.platform,
      vertical: info.vertical,
      isEmbed: Boolean(info.embedUrl),
    });
  };

  const activeLightboxImg = lightboxImageIndex !== null ? images[lightboxImageIndex] : null;
  const activeLightboxSrc = activeLightboxImg ? resolveImageSrc(activeLightboxImg) : '';

  return (
    <section className="sn-card-lg overflow-hidden transition-all duration-200">
      {/* Cabecera interactiva con acciones directas */}
      <div className="px-5 sm:px-7 py-4 sm:py-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-3 text-left group min-w-0"
        >
          <div className="sn-icon-tile w-9 h-9">
            <ImageIcon size={16} />
          </div>
          <div className="min-w-0">
            <p className="sn-eyebrow">
              Galería de apoyo
            </p>
            <h3 className="text-[15.5px] font-bold tracking-[-0.02em] text-[var(--sn-text-strong)] flex items-center gap-2">
              <span className="truncate">Imágenes y Videos</span>
              <span className="sn-live-chip text-[11px] font-bold px-2.5 py-0.5 tabular-nums">
                {totalCount}
              </span>
            </h3>
          </div>
        </button>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setIsOpen(true);
              setAddMode(addMode === 'image' ? 'none' : 'image');
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 border ${
              addMode === 'image'
                ? 'sn-pill-active border-transparent'
                : 'bg-[var(--sn-surface-2)] border-[var(--sn-border)] hover:border-[var(--sn-border-strong)] text-[var(--sn-text-strong)]'
            }`}
          >
            <Plus size={13} />
            <span>Imagen</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsOpen(true);
              setAddMode(addMode === 'video' ? 'none' : 'video');
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 border ${
              addMode === 'video'
                ? 'sn-pill-active border-transparent'
                : 'bg-[var(--sn-surface-2)] border-[var(--sn-border)] hover:border-[var(--sn-border-strong)] text-[var(--sn-text-strong)]'
            }`}
          >
            <Film size={13} />
            <span>Video</span>
          </button>

          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="sn-circle-btn w-8 h-8"
            title={isOpen ? 'Contraer galería' : 'Expandir galería'}
          >
            {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="px-5 sm:px-6 pb-6 pt-1 space-y-5 animate-fadeIn">
          {/* FORMULARIO: AÑADIR IMAGEN */}
          {addMode === 'image' && (
            <div className="sn-tile p-4 space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex bg-[var(--sn-surface)] border border-[var(--sn-border)] p-1 rounded-full text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setImageSource('file')}
                    className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-all ${
                      imageSource === 'file'
                        ? 'sn-pill-active'
                        : 'text-[var(--sn-muted)]'
                    }`}
                  >
                    <Upload size={12} />
                    <span>Desde mi dispositivo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageSource('url')}
                    className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-all ${
                      imageSource === 'url'
                        ? 'sn-pill-active'
                        : 'text-[var(--sn-muted)]'
                    }`}
                  >
                    <LinkIcon size={12} />
                    <span>Desde URL</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setAddMode('none')}
                  className="p-1 text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]"
                >
                  <X size={14} />
                </button>
              </div>

              {imageSource === 'file' ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    placeholder="Título opcional (si se deja vacío usa el nombre del archivo)..."
                    value={newImgTitle}
                    onChange={(e) => setNewImgTitle(e.target.value)}
                    className="w-full text-xs p-3 rounded-[12px] bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] text-[var(--sn-text-strong)] outline-none transition-colors"
                  />
                  <input
                    ref={imageFileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleSelectImageFiles}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => imageFileInputRef.current?.click()}
                    className="w-full py-6 rounded-[16px] border border-dashed border-[var(--sn-border-strong)] hover:border-[var(--sn-emerald)] bg-[var(--sn-surface)] transition-colors flex flex-col items-center justify-center gap-1.5 text-xs font-bold text-[var(--sn-text-strong)]"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 size={18} className="animate-spin text-[#99f6e4]" />
                        <span>Guardando imagen en este dispositivo...</span>
                      </>
                    ) : (
                      <>
                        <Upload size={18} className="text-[#99f6e4]" />
                        <span>Seleccionar imágenes desde tu computadora o celular</span>
                        <span className="text-[11px] font-normal text-[var(--sn-muted)]">
                          Se guardan localmente sin subir a la nube
                        </span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleAddImageUrl} className="space-y-2.5">
                  <input
                    type="url"
                    required
                    placeholder="URL de la imagen (https://...)"
                    value={newImgUrl}
                    onChange={(e) => setNewImgUrl(e.target.value)}
                    className="w-full text-xs p-3 rounded-[12px] bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] text-[var(--sn-text-strong)] outline-none transition-colors"
                  />
                  <input
                    type="text"
                    placeholder="Título o referencia visual..."
                    value={newImgTitle}
                    onChange={(e) => setNewImgTitle(e.target.value)}
                    className="w-full text-xs p-3 rounded-[12px] bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] text-[var(--sn-text-strong)] outline-none transition-colors"
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setAddMode('none')} className="sn-btn-sec text-xs px-3.5 py-1.5">
                      Cancelar
                    </button>
                    <button type="submit" className="sn-btn-primary text-xs px-4 py-1.5">
                      Guardar Imagen
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* FORMULARIO: AÑADIR VIDEO */}
          {addMode === 'video' && (
            <div className="sn-tile p-4 space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex bg-[var(--sn-surface)] border border-[var(--sn-border)] p-1 rounded-full text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setVideoSource('file')}
                    className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-all ${
                      videoSource === 'file'
                        ? 'sn-pill-active'
                        : 'text-[var(--sn-muted)]'
                    }`}
                  >
                    <HardDrive size={12} />
                    <span>Video de mi computadora</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVideoSource('url')}
                    className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-all ${
                      videoSource === 'url'
                        ? 'sn-pill-active'
                        : 'text-[var(--sn-muted)]'
                    }`}
                  >
                    <LinkIcon size={12} />
                    <span>YouTube / Enlace</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setAddMode('none')}
                  className="p-1 text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]"
                >
                  <X size={14} />
                </button>
              </div>

              {videoSource === 'file' ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    placeholder="Título del video (opcional, usa el nombre del archivo)..."
                    value={newVidTitle}
                    onChange={(e) => setNewVidTitle(e.target.value)}
                    className="w-full text-xs p-3 rounded-[12px] bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] text-[var(--sn-text-strong)] outline-none transition-colors"
                  />
                  <input
                    ref={videoFileInputRef}
                    type="file"
                    accept="video/*"
                    onChange={handleSelectVideoFiles}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => videoFileInputRef.current?.click()}
                    className="w-full py-6 rounded-[16px] border border-dashed border-[var(--sn-border-strong)] hover:border-[var(--sn-emerald)] bg-[var(--sn-surface)] transition-colors flex flex-col items-center justify-center gap-1.5 text-xs font-bold text-[var(--sn-text-strong)]"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 size={18} className="animate-spin text-[#99f6e4]" />
                        <span>Generando carátula y vinculando video local...</span>
                      </>
                    ) : (
                      <>
                        <Film size={18} className="text-[#99f6e4]" />
                        <span>Elegir video desde tu computadora o dispositivo (MP4, MOV, WebM)</span>
                        <span className="text-[11px] font-normal text-[var(--sn-muted)]">
                          Reproducción directa y local sin subir a la nube · Carátula automática
                        </span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleAddVideoUrl} className="space-y-2.5">
                  <input
                    type="url"
                    required
                    placeholder="URL de YouTube (https://youtu.be/...) o enlace directo MP4"
                    value={newVidUrl}
                    onChange={(e) => setNewVidUrl(e.target.value)}
                    className="w-full text-xs p-3 rounded-[12px] bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] text-[var(--sn-text-strong)] outline-none transition-colors"
                  />
                  <input
                    type="text"
                    placeholder="Título del video o ilustración..."
                    value={newVidTitle}
                    onChange={(e) => setNewVidTitle(e.target.value)}
                    className="w-full text-xs p-3 rounded-[12px] bg-[var(--sn-surface)] border border-[var(--sn-border-strong)] focus:border-[var(--sn-emerald)] text-[var(--sn-text-strong)] outline-none transition-colors"
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setAddMode('none')} className="sn-btn-sec text-xs px-3.5 py-1.5">
                      Cancelar
                    </button>
                    <button type="submit" className="sn-btn-primary text-xs px-4 py-1.5">
                      Guardar Video
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ESTADO VACÍO */}
          {totalCount === 0 && addMode === 'none' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAddMode('image')}
                className="py-6 px-4 rounded-[16px] bg-[var(--sn-surface-2)] border border-dashed border-[var(--sn-border-strong)] hover:border-[var(--sn-emerald)] transition-colors flex flex-col items-center gap-1.5 text-xs text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]"
              >
                <div className="sn-icon-tile w-9 h-9 mb-0.5">
                  <ImageIcon size={17} />
                </div>
                <span className="font-bold text-[var(--sn-text-strong)]">Añadir imágenes para proyectar</span>
                <span className="text-[11px] opacity-80">Desde tu equipo o por enlace</span>
              </button>
              <button
                type="button"
                onClick={() => setAddMode('video')}
                className="py-6 px-4 rounded-[16px] bg-[var(--sn-surface-2)] border border-dashed border-[var(--sn-border-strong)] hover:border-[var(--sn-emerald)] transition-colors flex flex-col items-center gap-1.5 text-xs text-[var(--sn-muted)] hover:text-[var(--sn-text-strong)]"
              >
                <div className="sn-icon-tile w-9 h-9 mb-0.5">
                  <Film size={17} />
                </div>
                <span className="font-bold text-[var(--sn-text-strong)]">Añadir videos (solo carátula)</span>
                <span className="text-[11px] opacity-80">Directo desde tu computadora o YouTube</span>
              </button>
            </div>
          )}

          {/* GRILLA DE IMÁGENES */}
          {images.length > 0 && (
            <div className="space-y-2.5">
              <p className="sn-eyebrow">
                Imágenes ({images.length}) · Toca para abrir en grande
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {images.map((img, idx) => {
                  const src = resolveImageSrc(img);
                  return (
                    <div
                      key={img.id}
                      onClick={() => {
                        setLightboxImageIndex(idx);
                        setLightboxZoom(100);
                      }}
                      className="group relative rounded-[16px] overflow-hidden aspect-video bg-[#111113] border border-[var(--sn-border)] hover:border-[var(--sn-border-strong)] cursor-pointer transition-all"
                    >
                      {src ? (
                        <img
                          src={src}
                          alt={img.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/30">
                          <ImageIcon size={22} />
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-90 group-hover:opacity-100 transition-opacity" />

                      <div className="absolute top-2 left-2">
                        {img.isLocal && (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-black/70 text-[#99f6e4] backdrop-blur-sm">
                            Local
                          </span>
                        )}
                      </div>

                      <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="p-1.5 rounded-full bg-black/70 text-white" title="Ver en grande">
                          <Maximize2 size={12} />
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteImage(img);
                          }}
                          className="p-1.5 rounded-full bg-black/70 text-white hover:bg-[#dc4c54] transition-colors"
                          title="Eliminar imagen"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>

                      <div className="absolute bottom-2 left-2.5 right-2.5">
                        <p className="text-[11px] font-bold text-white truncate">{img.title}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* GRILLA DE VIDEOS (SOLO CARÁTULAS LIMPIAS) */}
          {videos.length > 0 && (
            <div className="space-y-2.5">
              <p className="sn-eyebrow">
                Videos ({videos.length}) · Toca la carátula para reproducir en grande
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                {videos.map((vid) => {
                  const platform = detectVideoPlatform(vid.url, vid.isLocal);
                  const meta = PLATFORM_META[platform];
                  const cover = vid.thumbnail || (platform === 'youtube' ? getYouTubeThumbnail(vid.url) : null);
                  return (
                    <div
                      key={vid.id}
                      onClick={() => handleOpenVideo(vid)}
                      className="group relative rounded-[18px] overflow-hidden bg-[var(--sn-surface)] border border-[var(--sn-border)] hover:border-[var(--sn-border-strong)] cursor-pointer transition-all hover:-translate-y-[1px] flex flex-col"
                    >
                      <div className={`relative aspect-video bg-gradient-to-br ${meta.bg} overflow-hidden flex-shrink-0`}>
                        {cover ? (
                          <img
                            src={cover}
                            alt={vid.title}
                            onError={(e) => {
                              // Fallback from maxresdefault to hqdefault for older YouTube videos
                              const img = e.currentTarget;
                              if (img.src.includes('maxresdefault.jpg')) {
                                img.src = img.src.replace('maxresdefault.jpg', 'hqdefault.jpg');
                              }
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/75 p-4 text-center">
                            <Film size={26} className="opacity-70" />
                            <span className="text-[11px] font-bold tracking-wider uppercase opacity-90">{meta.label}</span>
                            <span className="text-[11px] font-medium text-white/55 line-clamp-1 max-w-[85%]">{vid.title}</span>
                          </div>
                        )}

                        <div className="absolute inset-0 bg-black/25 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-[#99f6e4] text-[#042f2e] flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                            <Play size={18} className="ml-0.5 fill-[#042f2e]" />
                          </div>
                        </div>

                        <div className="absolute top-2.5 left-2.5">
                          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full backdrop-blur-md ${meta.badge}`}>
                            {meta.label}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteVideo(vid);
                          }}
                          className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/75 text-white opacity-0 group-hover:opacity-100 hover:bg-[#dc4c54] transition-all"
                          title="Eliminar video"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>

                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-[var(--sn-surface)] mt-auto">
                        <span className="text-xs font-bold text-[var(--sn-text-strong)] truncate">
                          {vid.title}
                        </span>
                        <Maximize2 size={12} className="text-[var(--sn-muted)] flex-shrink-0" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* VISOR DE IMAGEN EN PANTALLA COMPLETA */}
      {activeLightboxImg && createPortal(
        <div
          className="fixed inset-0 z-[100] w-screen h-screen bg-[#080809] flex flex-col font-sans select-none animate-fadeIn"
          onClick={() => setLightboxImageIndex(null)}
        >
          <div
            className="flex items-center justify-between gap-3 px-4 sm:px-8 pt-[max(0.875rem,env(safe-area-inset-top,0px))] pb-3.5 bg-[#111113] border-b border-[#202023] text-[#f4f4f5] flex-shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xs sm:text-sm font-bold truncate">{activeLightboxImg.title}</span>
              {images.length > 1 && (
                <span className="text-[11px] font-mono text-[#8c8c94] flex-shrink-0 tabular-nums">
                  {(lightboxImageIndex ?? 0) + 1} / {images.length}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center bg-[#171719] border border-[#202023] rounded-full p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setLightboxZoom(z => Math.max(50, z - 25))}
                  className="p-1.5 rounded-full text-white/75 hover:text-white"
                  title="Alejar"
                >
                  <ZoomOut size={15} />
                </button>
                <span className="px-2 text-xs font-mono font-bold min-w-[44px] text-center tabular-nums">{lightboxZoom}%</span>
                <button
                  type="button"
                  onClick={() => setLightboxZoom(z => Math.min(250, z + 25))}
                  className="p-1.5 rounded-full text-white/75 hover:text-white"
                  title="Acercar"
                >
                  <ZoomIn size={15} />
                </button>
              </div>

              {activeLightboxSrc && (
                <a
                  href={activeLightboxSrc}
                  download={activeLightboxImg.title || 'imagen'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-[#171719] border border-[#2c2c31] hover:border-[#99f6e4] text-white/80 hover:text-white flex items-center justify-center transition-colors"
                  title="Descargar imagen"
                >
                  <Download size={15} />
                </a>
              )}

              <button
                type="button"
                onClick={() => setLightboxImageIndex(null)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#99f6e4] text-[#042f2e] hover:bg-[#5eead4] active:scale-95 transition-all"
              >
                <X size={14} />
                <span>Cerrar</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8 relative">
            {activeLightboxSrc && (
              <img
                src={activeLightboxSrc}
                alt={activeLightboxImg.title}
                onClick={(e) => e.stopPropagation()}
                style={{ transform: `scale(${lightboxZoom / 100})` }}
                className="max-h-[82vh] max-w-full object-contain rounded-xl transition-transform duration-200 shadow-2xl"
              />
            )}
          </div>

          {images.length > 1 && (
            <div
              className="flex items-center justify-center gap-3 pb-5 flex-shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                disabled={lightboxImageIndex === 0}
                onClick={() => {
                  setLightboxImageIndex(i => (i !== null ? Math.max(0, i - 1) : 0));
                  setLightboxZoom(100);
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#111113] border border-[#2c2c31] text-white hover:border-[#99f6e4] disabled:opacity-30 transition-colors"
              >
                <ChevronLeft size={15} /> Anterior
              </button>
              <button
                type="button"
                disabled={lightboxImageIndex === images.length - 1}
                onClick={() => {
                  setLightboxImageIndex(i => (i !== null ? Math.min(images.length - 1, i + 1) : 0));
                  setLightboxZoom(100);
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#111113] border border-[#2c2c31] text-white hover:border-[#99f6e4] disabled:opacity-30 transition-colors"
              >
                Siguiente <ChevronRight size={15} />
              </button>
            </div>
          )}
        </div>,
        document.body
      )}

      {/* REPRODUCTOR DE VIDEO EN PANTALLA COMPLETA (LOCAL O YOUTUBE) */}
      {activeVideo && createPortal(
        <div
          className="fixed inset-0 z-[100] w-screen h-screen bg-[#080809] flex flex-col font-sans select-none animate-fadeIn"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="flex items-center justify-between gap-3 px-4 sm:px-8 pt-[max(0.875rem,env(safe-area-inset-top,0px))] pb-3.5 bg-[#111113] border-b border-[#202023] text-[#f4f4f5] flex-shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Film size={15} className="text-[#99f6e4] flex-shrink-0" />
              <span className="text-xs sm:text-sm font-bold truncate">{activeVideo.video.title}</span>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full flex-shrink-0 ${PLATFORM_META[activeVideo.platform].badge}`}>
                {PLATFORM_META[activeVideo.platform].label}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {!activeVideo.video.isLocal && activeVideo.video.url && (
                <a
                  href={activeVideo.video.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold bg-[#171719] border border-[#2c2c31] hover:border-[#99f6e4] text-white/85 hover:text-white transition-colors"
                  title="Abrir enlace original"
                >
                  <ExternalLink size={13} />
                  <span>Abrir original</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#99f6e4] text-[#042f2e] hover:bg-[#5eead4] active:scale-95 transition-all"
              >
                <X size={14} />
                <span>Cerrar</span>
              </button>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center p-4 sm:p-8 overflow-auto">
            <div
              className={`w-full rounded-[22px] overflow-hidden bg-[#111113] shadow-2xl border border-[#26262b] ${
                activeVideo.vertical
                  ? 'max-w-[400px] h-[78vh]'
                  : 'max-w-6xl aspect-video'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {activeVideo.video.isLocal || !activeVideo.isEmbed ? (
                <video
                  src={activeVideo.playUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full bg-black object-contain"
                />
              ) : (
                <iframe
                  src={activeVideo.playUrl}
                  title={activeVideo.video.title}
                  className="w-full h-full bg-black"
                  allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                  allowFullScreen
                />
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
};

export default MediaGallery;

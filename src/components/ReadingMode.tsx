import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  List,
  Lock,
  Music,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ScrapbookBook, ScrapbookElement } from '../types/scrapbook';
import { ScrapbookElementView } from './ScrapbookElementView';
import { SecretLayerModal } from './SecretLayerModal';
import { PocketModal } from './PocketModal';
import { PhotoStoryModal } from './PhotoStoryModal';
import { getVisiblePagesForAudience, PrivacyIndicator } from './PrivacyBadge';
import { ScrapbookPageSurface } from './ScrapbookPageSurface';
import { isColorDark } from '../data/scrapbookPalettes';

interface ReadingModeProps {
  book: ScrapbookBook;
  initialPageIndex?: number;
  onClose: () => void;
}

export const ReadingMode: React.FC<ReadingModeProps> = ({ book, initialPageIndex, onClose }) => {
  // slide -1 = Cover, 0 = Table of Contents, 1..N = Pages
  const [slideIndex, setSlideIndex] = useState<number>(initialPageIndex !== undefined ? initialPageIndex + 1 : -1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [zoom, setZoom] = useState(0.76);
  const [audience, setAudience] = useState<'owner' | 'shared-or-public'>('owner');
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [revealedElement, setRevealedElement] = useState<ScrapbookElement | null>(null);
  const [openPocketElement, setOpenPocketElement] = useState<ScrapbookElement | null>(null);
  const [openPhotoStoryElement, setOpenPhotoStoryElement] = useState<ScrapbookElement | null>(null);
  const [surpriseOpen, setSurpriseOpen] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscNodesRef = useRef<OscillatorNode[]>([]);
  const gainRef = useRef<GainNode | null>(null);

  const visiblePages = useMemo(() => getVisiblePagesForAudience(book, audience), [book, audience]);
  const maxSlide = visiblePages.length; // -1 cover, 0 toc, 1..visiblePages.length pages

  useEffect(() => {
    const updateZoom = () => {
      if (window.innerWidth < 640) setZoom(0.42);
      else if (window.innerWidth < 1024) setZoom(0.6);
      else setZoom(0.76);
    };
    updateZoom();
  }, []);

  // Stop ambient audio cleanly on unmount
  useEffect(() => {
    return () => {
      oscNodesRef.current.forEach((o) => {
        try {
          o.stop();
        } catch {
          // ignore
        }
      });
      audioCtxRef.current?.close().catch(() => undefined);
    };
  }, []);

  const toggleAmbientMusic = () => {
    if (musicPlaying) {
      if (gainRef.current && audioCtxRef.current) {
        gainRef.current.gain.exponentialRampToValueAtTime(0.0001, audioCtxRef.current.currentTime + 0.5);
      }
      setTimeout(() => {
        oscNodesRef.current.forEach((o) => {
          try {
            o.stop();
          } catch {
            // ignore
          }
        });
        oscNodesRef.current = [];
        setMusicPlaying(false);
      }, 520);
      return;
    }

    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current ?? new AudioContextClass();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') ctx.resume();

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 1.2);
      masterGain.connect(ctx.destination);
      gainRef.current = masterGain;

      // Warm Fmaj7 ambient chord pad (F3, A3, C4, E4)
      const freqs = [174.61, 220.0, 261.63, 329.63];
      const nodes = freqs.map((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        osc.connect(masterGain);
        osc.start();
        return osc;
      });
      oscNodesRef.current = nodes;
      setMusicPlaying(true);
    } catch {
      setMusicPlaying(false);
    }
  };

  const goToSlide = (next: number) => {
    const clamped = Math.max(-1, Math.min(maxSlide, next));
    setDirection(clamped >= slideIndex ? 1 : -1);
    setSlideIndex(clamped);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goToSlide(slideIndex + 1);
      else if (e.key === 'ArrowLeft') goToSlide(slideIndex - 1);
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const currentPage = slideIndex >= 1 ? visiblePages[slideIndex - 1] : null;
  const isDarkCover = isColorDark(book.coverColor);

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-br from-[#2B081B] via-[#220C14] to-[#170908] text-[#FBF4EC] flex flex-col overflow-hidden">
      {/* Minimal Distraction-Free Top Bar */}
      <header className="h-14 px-4 sm:px-6 flex items-center justify-between border-b border-[#EDA062]/20 bg-[#230916]/92 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-[#FBF4EC] cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4 text-[#EDA062]" />
            <span>Close</span>
          </button>
          <span className="font-serif-display text-lg truncate text-[#FBF4EC]">{book.title}</span>
        </div>

        {/* Audience Preview Switch (Proves private pages stay hidden) */}
        <div className="hidden md:flex items-center gap-1 bg-black/25 border border-[#EDA062]/20 p-1 rounded-lg text-xs">
          <button
            onClick={() => {
              setAudience('owner');
              setSlideIndex(-1);
            }}
            className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap ${
              audience === 'owner' ? 'bg-[#FBF4EC] text-[#5B0435] font-semibold' : 'text-[#E0AE7F] hover:text-white'
            }`}
          >
            Personal View
          </button>
          <button
            onClick={() => {
              setAudience('shared-or-public');
              setSlideIndex(-1);
            }}
            className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap ${
              audience === 'shared-or-public'
                ? 'bg-[#FBF4EC] text-[#5B0435] font-semibold'
                : 'text-[#E0AE7F] hover:text-white'
            }`}
          >
            Guest / Public Preview
          </button>
        </div>

        {/* Zoom & Optional Audio */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleAmbientMusic}
            title={musicPlaying ? 'Mute soft background chord' : 'Play gentle ambient chord'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer whitespace-nowrap ${
              musicPlaying
                ? 'bg-[#EDA062] text-[#5B0435] font-semibold'
                : 'bg-white/10 hover:bg-white/20 text-[#FBF4EC]'
            }`}
          >
            {musicPlaying ? <Music className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{musicPlaying ? 'Ambient On' : 'Music'}</span>
          </button>

          <button
            onClick={() => setZoom((z) => Math.max(0.35, Math.round((z - 0.1) * 100) / 100))}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs tabular-nums w-10 text-center hidden sm:inline text-[#E0AE7F]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(1.2, Math.round((z + 0.1) * 100) / 100))}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Book Stage */}
      <div className="flex-1 overflow-auto flex items-center justify-center p-8 sm:p-12 relative" style={{ perspective: '1800px' }}>
        {audience === 'shared-or-public' && book.privacy === 'private' ? (
          <div className="max-w-md stationery-card text-[#633F34] rounded-2xl p-8 text-center shadow-2xl border border-[#633F34]/25">
            <Lock className="w-10 h-10 text-[#A4524C] mx-auto mb-3" />
            <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">This Book Is Private</h2>
            <p className="text-sm text-[#633F34] mt-2 leading-relaxed">
              Because “{book.title}” is set to Private, none of its pages are visible in Guest or Public Preview mode.
            </p>
            <button
              onClick={() => setAudience('owner')}
              className="mt-5 px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
            >
              Return to Personal View
            </button>
          </div>
        ) : (
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={`${audience}-${slideIndex}`}
              custom={direction}
              initial={{ opacity: 0, rotateY: direction > 0 ? 16 : -16, scale: 0.985 }}
              animate={{ opacity: 1, rotateY: 0, scale: 1 }}
              exit={{ opacity: 0, rotateY: direction > 0 ? -16 : 16, scale: 0.985 }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              style={{
                width: (slideIndex >= 0 ? 780 + 132 : 780) * zoom,
                height: 980 * zoom,
                transformStyle: 'preserve-3d',
              }}
              className="shrink-0 relative"
            >
              {/* Surrounding Open Hardcover Board, Left Facing Page & Bookmark when viewing interior spreads */}
              {slideIndex >= 0 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none origin-top-left absolute top-0 left-0"
                  style={{
                    width: 780 + 132,
                    height: 980,
                    transform: `scale(${zoom})`,
                  }}
                >
                  <div
                    className="absolute -top-4 -bottom-4 -left-4 -right-4 rounded-[12px] open-book-board book-cover-bevel border border-[#2C140F]/55"
                    style={{ backgroundColor: book.coverColor || '#5B0435' }}
                  >
                    <div className="absolute inset-2 rounded-[8px] border border-[#EDA062]/28" />
                    <span className="absolute top-0 right-0 w-7 h-7 border-t-[3.5px] border-r-[3.5px] border-[#EDA062]/85 rounded-tr-[11px]" />
                    <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3.5px] border-r-[3.5px] border-[#EDA062]/85 rounded-br-[11px]" />
                    <span className="absolute top-0 left-0 w-7 h-7 border-t-[3.5px] border-l-[3.5px] border-[#EDA062]/85 rounded-tl-[11px]" />
                    <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3.5px] border-l-[3.5px] border-[#EDA062]/85 rounded-bl-[11px]" />
                  </div>

                  {/* Left-Hand Facing Sheet */}
                  <div className="absolute top-0 bottom-0 left-0 w-[132px] open-book-left-stub rounded-l-[4px] border-y border-l border-[#633F34]/22 overflow-hidden flex flex-col justify-between p-5 pr-7 text-[#633F34]/45">
                    <div className="text-[10px] font-typewriter tracking-widest uppercase truncate border-b border-[#633F34]/12 pb-2">
                      {book.title}
                    </div>
                    <div className="text-[10px] font-handwritten text-base text-right opacity-65">
                      {slideIndex > 1 ? `← p. ${slideIndex - 1}` : 'contents'}
                    </div>
                  </div>

                  {/* Central Sewn Binding Valley */}
                  <div
                    className="absolute inset-y-0 left-[122px] w-[20px] z-30"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(44,21,16,0.06) 0%, rgba(28,12,8,0.36) 46%, rgba(255,250,242,0.22) 54%, rgba(28,12,8,0.32) 64%, transparent 100%)',
                    }}
                  />
                  <div
                    className="absolute inset-y-8 left-[131px] w-[2px] z-30 opacity-40"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(180deg, #FBF4EC 0px, #FBF4EC 8px, transparent 8px, transparent 22px)',
                    }}
                  />

                  <div
                    className="absolute -top-[6px] left-[118px] w-7 h-[6px] rounded-t-xs z-20"
                    style={{
                      background:
                        'repeating-linear-gradient(90deg, #5B0435 0px, #5B0435 3px, #EDA062 3px, #EDA062 6px)',
                    }}
                  />
                  <div
                    className="absolute -bottom-[6px] left-[118px] w-7 h-[6px] rounded-b-xs z-20"
                    style={{
                      background:
                        'repeating-linear-gradient(90deg, #5B0435 0px, #5B0435 3px, #EDA062 3px, #EDA062 6px)',
                    }}
                  />
                  <div
                    className="absolute -bottom-12 left-[146px] w-6 h-13 shadow-[0_7px_12px_rgba(18,8,6,0.5)] z-20"
                    style={{
                      background: 'linear-gradient(90deg, #470329 0%, #5B0435 45%, #49032B 100%)',
                      clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)',
                      borderLeft: '1px solid rgba(237, 160, 98, 0.45)',
                    }}
                  />
                </div>
              )}

              <div
                className={`origin-top-left absolute top-0 ${
                  slideIndex === -1
                    ? 'book-cover-shadow rounded-r-[12px] rounded-l-[4px] overflow-hidden'
                    : 'open-book-page-stack rounded-r-[3px] overflow-hidden border-y border-r border-[#633F34]/22'
                }`}
                style={{
                  left: (slideIndex >= 0 ? 132 : 0) * zoom,
                  width: 780,
                  height: 980,
                  transform: `scale(${zoom})`,
                }}
              >
                {/* Slide -1: Realistic Hardcover Book Cover */}
                {slideIndex === -1 && (
                  <div
                    className="w-full h-full p-14 pl-16 flex flex-col justify-between relative paper-fiber-overlay book-cover-bevel"
                    style={{ backgroundColor: book.coverColor }}
                  >
                    {/* Spine Hinge Groove & Raised Leather Spine Cords */}
                    <div
                      className="absolute inset-y-0 left-0 w-10 pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(90deg, rgba(18,8,6,0.45) 0%, rgba(255,244,230,0.16) 44%, rgba(18,8,6,0.34) 76%, transparent 100%)',
                      }}
                    />
                    <div className="absolute inset-y-0 left-[30px] w-px bg-[#FFF4E2]/25 pointer-events-none" />
                    {[150, 325, 500, 675, 840].map((topPx) => (
                      <div
                        key={topPx}
                        aria-hidden="true"
                        className="absolute left-0 w-9 h-[7px] pointer-events-none"
                        style={{
                          top: topPx,
                          background:
                            'linear-gradient(180deg, rgba(255,242,222,0.22) 0%, rgba(24,10,8,0.4) 100%)',
                          borderTop: '1px solid rgba(237,160,98,0.35)',
                          borderBottom: '1px solid rgba(24,10,8,0.4)',
                        }}
                      />
                    ))}

                    {/* Inlaid Gilt Cover Border & Brass Corner Protectors */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-5 left-11 right-5 border border-[#EDA062]/35 rounded-r-[6px] pointer-events-none"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute top-0 right-0 w-8 h-8 border-t-[4px] border-r-[4px] border-[#EDA062]/85 rounded-tr-[12px] pointer-events-none"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 right-0 w-8 h-8 border-b-[4px] border-r-[4px] border-[#EDA062]/85 rounded-br-[12px] pointer-events-none"
                    />

                    {/* Silk Bookmark Peeking at Bottom Edge */}
                    <div
                      aria-hidden="true"
                      className="absolute bottom-0 left-[140px] w-5 h-7 pointer-events-none shadow-md"
                      style={{
                        background: 'linear-gradient(90deg, #470329 0%, #5B0435 50%, #49032B 100%)',
                        clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 68%, 0 100%)',
                      }}
                    />

                    <div className="relative z-10 flex justify-between items-center text-sm">
                      <span
                        className={`font-typewriter tracking-widest uppercase px-3 py-1 rounded-sm border ${
                          isDarkCover
                            ? 'bg-[#FBF4EC]/15 text-[#EDA062] border-[#EDA062]/30'
                            : 'bg-[#FBF4EC]/80 text-[#633F34] border-[#633F34]/25'
                        }`}
                      >
                        {book.collection}
                      </span>
                      <div className="px-2.5 py-1 rounded-sm bg-[#FBF4EC]/92 shadow-xs">
                        <PrivacyIndicator privacy={book.privacy} />
                      </div>
                    </div>

                    {book.coverImage && (
                      <div className="relative z-10 w-[500px] h-[410px] mx-auto bg-[#FFFDF8] p-5 pb-10 shadow-[0_14px_30px_rgba(24,10,8,0.36)] -rotate-1 rounded-[2px] border border-[#633F34]/20">
                        <div className="relative w-full h-full overflow-hidden">
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <div className="photo-gloss-sheen" aria-hidden="true" />
                        </div>
                      </div>
                    )}

                    <div className="relative z-10 bg-[#FBF4EC]/96 p-8 border border-[#633F34]/35 shadow-[0_10px_24px_rgba(24,10,8,0.28),inset_0_0_0_4px_rgba(243,226,206,0.9),inset_0_0_0_5px_rgba(164,82,76,0.32)] text-center rounded-[3px]">
                      <h1 className="font-serif-display text-5xl font-semibold text-[#5B0435]">{book.title}</h1>
                      {book.subtitle && (
                        <p className="font-handwritten text-3xl text-[#633F34] mt-2">{book.subtitle}</p>
                      )}
                      <button
                        onClick={() => goToSlide(0)}
                        className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-lg hover:bg-[#49032B] cursor-pointer shadow-sm"
                      >
                        <span>Open Book</span>
                        <ChevronRight className="w-4 h-4 text-[#EDA062]" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Slide 0: Contents Page */}
                {slideIndex === 0 && (
                  <div className="w-full h-full paper-parchment text-[#633F34] p-16 flex flex-col justify-between relative">
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 open-book-page-curve pointer-events-none z-10"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-6 left-[7px] w-[1.5px] pointer-events-none opacity-30"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(180deg, rgba(99, 63, 52, 0.7) 0px, rgba(99, 63, 52, 0.7) 10px, transparent 10px, transparent 24px)',
                      }}
                    />
                    <div>
                      <p className="font-typewriter text-xs tracking-widest uppercase text-[#A4524C]">
                        Table of Contents
                      </p>
                      <h2 className="font-serif-display text-4xl font-semibold text-[#5B0435] mt-2">{book.title}</h2>
                      {audience === 'shared-or-public' && book.pages.length > visiblePages.length && (
                        <p className="text-xs text-[#5B0435] mt-2 flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5 text-[#A4524C]" />
                          <span>
                            {book.pages.length - visiblePages.length} private{' '}
                            {book.pages.length - visiblePages.length === 1 ? 'page is' : 'pages are'} hidden in guest
                            preview.
                          </span>
                        </p>
                      )}

                      <div className="mt-10 divide-y divide-[#633F34]/15">
                        {visiblePages.length === 0 ? (
                          <p className="py-8 text-[#633F34]/80 italic">No shared or public pages in this book yet.</p>
                        ) : (
                          visiblePages.map((pg, idx) => (
                            <button
                              key={pg.id}
                              onClick={() => goToSlide(idx + 1)}
                              className="w-full py-4 flex items-center justify-between text-left hover:bg-[#F3E2CE]/65 px-3 rounded-lg transition-colors cursor-pointer"
                            >
                              <div className="flex items-baseline gap-4">
                                <span className="font-typewriter text-sm text-[#A4524C] tabular-nums">
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                <span className="font-serif-display text-xl text-[#5B0435]">{pg.title}</span>
                              </div>
                              <PrivacyIndicator privacy={pg.privacy} />
                            </button>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-[#A4524C] font-typewriter flex justify-between pt-4 border-t border-[#633F34]/15">
                      <span>EVERPAGES ARCHIVE</span>
                      <span className="tabular-nums">{visiblePages.length} VISIBLE PAGES</span>
                    </div>
                  </div>
                )}

                {/* Slides 1..N: Scrapbook Pages */}
                {currentPage && (
                  <ScrapbookPageSurface
                    page={currentPage}
                    bookTheme={book.theme}
                    className="w-full h-full relative overflow-hidden"
                  >
                    <div className="absolute inset-0 open-book-page-curve pointer-events-none z-50" />
                    {[...currentPage.elements]
                      .sort((a, b) => a.zIndex - b.zIndex)
                      .map((el) => {
                        const canReveal =
                          el.hiddenLayer &&
                          !(audience === 'shared-or-public' && el.hiddenLayer.privacy === 'private');
                        return (
                          <div
                            key={el.id}
                            onClick={() => {
                              if (el.type === 'pocket' && el.pocket) {
                                setOpenPocketElement(el);
                              } else if (canReveal) {
                                setRevealedElement(el);
                              }
                            }}
                            className={canReveal || el.type === 'pocket' ? 'cursor-pointer' : undefined}
                            style={{
                              position: 'absolute',
                              left: el.x,
                              top: el.y,
                              width: el.width,
                              height: el.height,
                              transform: `rotate(${el.rotation}deg)`,
                              opacity: el.opacity,
                              zIndex: el.zIndex,
                            }}
                          >
                            <ScrapbookElementView
                              element={el}
                              hidePrivateSecrets={audience === 'shared-or-public'}
                              onRevealSecret={(target) => setRevealedElement(target)}
                              onOpenPocket={(target) => setOpenPocketElement(target)}
                              onOpenPhotoStory={(target) => setOpenPhotoStoryElement(target)}
                            />
                          </div>
                        );
                      })}
                  </ScrapbookPageSurface>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Bottom Page Navigation Bar */}
      <footer className="h-14 px-4 sm:px-6 border-t border-[#EDA062]/20 bg-[#230916]/94 flex items-center justify-between shrink-0">
        <button
          onClick={() => goToSlide(slideIndex - 1)}
          disabled={slideIndex <= -1}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 disabled:opacity-30 cursor-pointer whitespace-nowrap"
        >
          <ChevronLeft className="w-4 h-4 text-[#EDA062]" />
          <span>Previous</span>
        </button>

        <div className="flex items-center gap-3 text-xs text-[#E0AE7F]">
          <button
            onClick={() => goToSlide(0)}
            className="inline-flex items-center gap-1 hover:text-white cursor-pointer whitespace-nowrap"
          >
            <List className="w-3.5 h-3.5 text-[#EDA062]" />
            <span>Contents</span>
          </button>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {slideIndex === -1
              ? 'Cover'
              : slideIndex === 0
                ? 'Contents'
                : `Page ${slideIndex} of ${visiblePages.length}`}
          </span>
        </div>

        <button
          onClick={() => goToSlide(slideIndex + 1)}
          disabled={slideIndex >= maxSlide}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#EDA062] text-[#5B0435] hover:bg-[#E0AE7F] disabled:opacity-30 cursor-pointer whitespace-nowrap shadow-xs"
        >
          <span>Turn Page</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>

      {/* Surprise Bookmark Sticker Note on Book Cover/Contents */}
      {slideIndex <= 0 && !surpriseOpen && (
        <button
          onClick={() => setSurpriseOpen(true)}
          title="Little hidden bookmark note"
          className="fixed bottom-16 right-6 z-40 px-3.5 py-1.5 rounded-full bg-[#EDA062] text-[#5B0435] border border-[#5B0435]/20 text-sm font-handwritten font-semibold shadow-lg hover:scale-105 transition-transform cursor-pointer"
        >
          ✦ surprise note
        </button>
      )}
      {surpriseOpen && (
        <div
          onClick={() => setSurpriseOpen(false)}
          className="fixed bottom-16 right-6 z-40 max-w-xs stationery-card text-[#5B0435] p-4 rounded-xl border border-[#633F34]/30 shadow-2xl cursor-pointer"
        >
          <p className="font-handwritten text-xl leading-snug">
            “Every page you keep here is a quiet gift to the person you’ll be years from now.”
          </p>
          <p className="text-[10px] text-[#A4524C] mt-1">Tap to tuck away</p>
        </div>
      )}

      {revealedElement?.hiddenLayer && (
        <SecretLayerModal
          hiddenLayer={revealedElement.hiddenLayer}
          onClose={() => setRevealedElement(null)}
        />
      )}

      {openPocketElement?.pocket && (
        <PocketModal
          pocket={openPocketElement.pocket}
          editable={false}
          onClose={() => setOpenPocketElement(null)}
        />
      )}

      {openPhotoStoryElement && (
        <PhotoStoryModal
          element={openPhotoStoryElement}
          editable={false}
          onClose={() => setOpenPhotoStoryElement(null)}
        />
      )}
    </div>
  );
};

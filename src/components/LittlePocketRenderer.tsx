import React from 'react';
import { LittlePocketConfig } from '../types/scrapbook';
import { STICKER_LIBRARY, WASHI_LIBRARY } from '../data/stickersAndWashi';

interface LittlePocketRendererProps {
  pocket: LittlePocketConfig;
  onOpen?: () => void;
}

export const LittlePocketRenderer: React.FC<LittlePocketRendererProps> = ({ pocket, onOpen }) => {
  const isDark = pocket.color === '#5B0435' || pocket.color === '#633F34';
  const textColor = isDark ? '#FBF4EC' : '#633F34';
  const borderColor = isDark ? 'rgba(251, 244, 236, 0.34)' : 'rgba(99, 63, 52, 0.34)';

  const getPatternStyle = (): React.CSSProperties => {
    const lineCol = isDark ? 'rgba(251,244,236,0.14)' : 'rgba(99,63,52,0.13)';
    switch (pocket.pattern) {
      case 'dots':
        return {
          backgroundImage: `radial-gradient(${lineCol} 1.6px, transparent 1.8px)`,
          backgroundSize: '14px 14px',
        };
      case 'stripes':
        return {
          backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 9px, ${lineCol} 9px, ${lineCol} 11px)`,
        };
      case 'grid':
        return {
          backgroundImage: `linear-gradient(to right, ${lineCol} 1px, transparent 1px), linear-gradient(to bottom, ${lineCol} 1px, transparent 1px)`,
          backgroundSize: '16px 16px',
        };
      case 'floral':
        return {
          backgroundImage: `radial-gradient(circle at 12px 12px, rgba(164,82,76,0.22) 3px, transparent 3.5px), radial-gradient(circle at 22px 18px, rgba(237,160,98,0.28) 2.5px, transparent 3px)`,
          backgroundSize: '32px 32px',
        };
      default:
        return {};
    }
  };

  const baseBg =
    pocket.design === 'vellum'
      ? 'rgba(251, 244, 236, 0.72)'
      : pocket.color || '#E0AE7F';

  const washiDef = pocket.hasWashiTape
    ? WASHI_LIBRARY.find((w) => w.id === pocket.washiAssetId) ?? WASHI_LIBRARY[0]
    : null;

  const stickerDef = pocket.stickerId
    ? STICKER_LIBRARY.find((s) => s.id === pocket.stickerId)
    : null;

  const frontClipPath =
    pocket.shape === 'notch'
      ? 'polygon(0 0, 32% 0, 38% 12%, 50% 15%, 62% 12%, 68% 0, 100% 0, 100% 100%, 0 100%)'
      : pocket.shape === 'scalloped'
        ? 'polygon(0 5%, 10% 0, 20% 5%, 30% 0, 40% 5%, 50% 0, 60% 5%, 70% 0, 80% 5%, 90% 0, 100% 5%, 100% 100%, 0 100%)'
        : undefined;

  return (
    <div
      onClick={(e) => {
        if (onOpen) {
          e.stopPropagation();
          onOpen();
        }
      }}
      className={`w-full h-full relative select-none group/pocket ${
        onOpen ? 'cursor-pointer' : ''
      }`}
      style={{ filter: 'drop-shadow(0 8px 14px rgba(99,63,52,0.22))' }}
      title={onOpen ? `Click to open pocket (${pocket.items.length} items)` : undefined}
    >
      {/* Peeking tucked items sticking out of pocket mouth */}
      <div className="absolute inset-x-3 top-0 h-[36%] pointer-events-none">
        {pocket.items.slice(0, 3).map((item, idx) => (
          <div
            key={item.id}
            className="absolute bottom-0 rounded-t-[3px] border border-[#633F34]/32 shadow-xs transition-transform duration-200 group-hover/pocket:-translate-y-2 paper-fiber-overlay"
            style={{
              left: `${10 + idx * 24}%`,
              width: '38%',
              height: `${74 + (idx % 2) * 14}%`,
              backgroundColor: item.paperColor || (idx % 2 === 0 ? '#FBF4EC' : '#F3E2CE'),
              transform: `rotate(${(idx - 1) * 6}deg)`,
              zIndex: idx + 1,
            }}
          >
            {item.photoSrc && (
              <img
                src={item.photoSrc}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-90"
              />
            )}
          </div>
        ))}
      </div>

      {/* Back wall of pocket with inner shadow depth */}
      <div
        className="absolute inset-x-0 bottom-0 top-[16%] rounded-b-lg border shadow-[inset_0_8px_14px_rgba(45,18,14,0.22)]"
        style={{
          backgroundColor: pocket.design === 'vellum' ? 'rgba(224,174,127,0.35)' : pocket.color,
          borderColor,
          filter: 'brightness(0.88)',
        }}
      />

      {/* Front handmade paper pocket */}
      <div
        className="absolute inset-x-0 bottom-0 top-[22%] rounded-b-lg border paper-fiber-overlay shadow-[0_8px_18px_-4px_rgba(91,4,53,0.22)] overflow-hidden flex flex-col justify-between p-3 transition-transform duration-200 group-hover/pocket:scale-[1.01]"
        style={{
          backgroundColor: baseBg,
          borderColor,
          backdropFilter: pocket.design === 'vellum' ? 'blur(3.5px)' : undefined,
          clipPath: frontClipPath,
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35)',
          ...getPatternStyle(),
        }}
      >
        {/* Handmade stitched seam border inside front flap */}
        <div
          className="absolute inset-1.5 rounded-b-md border border-dashed pointer-events-none opacity-45"
          style={{ borderColor: textColor }}
        />

        {/* Design-specific handmade details */}
        {pocket.design === 'vintage-envelope' && (
          <div
            className="absolute inset-x-0 top-0 h-[44%] border-b border-dashed pointer-events-none"
            style={{
              borderColor,
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(99,63,52,0.07)',
            }}
          />
        )}

        {pocket.design === 'folded-paper' && (
          <div
            className="absolute inset-0 pointer-events-none opacity-28"
            style={{
              background:
                'linear-gradient(135deg, transparent 49%, rgba(99,63,52,0.35) 50%, transparent 51%)',
            }}
          />
        )}

        {pocket.design === 'notebook' && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(90deg, transparent 24px, rgba(164,82,76,0.45) 24px, rgba(164,82,76,0.45) 25px, transparent 25px), repeating-linear-gradient(transparent, transparent 15px, rgba(99,63,52,0.18) 15px, rgba(99,63,52,0.18) 16px)',
            }}
          />
        )}

        {pocket.design === 'library-card' && (
          <div
            className="w-full border border-dashed rounded-xs px-2 py-1 text-center mt-2 bg-[#FBF4EC]/25"
            style={{ borderColor }}
          >
            <div
              className="font-typewriter text-[8px] tracking-widest uppercase opacity-85"
              style={{ color: textColor }}
            >
              EVERPAGES ARCHIVE
            </div>
          </div>
        )}

        {pocket.shape === 'pointed-flap' && (
          <div
            className="absolute inset-x-0 top-0 h-5 border-b"
            style={{
              borderColor,
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              backgroundColor: 'rgba(255,255,255,0.16)',
            }}
          />
        )}

        {/* Label & tucked counter */}
        <div className="flex-1 flex flex-col items-center justify-center text-center pt-2 relative z-10">
          {pocket.label && (
            <span
              className="font-handwritten text-lg leading-tight px-2.5 py-0.5 rounded-[2px] shadow-[0_1px_2px_rgba(99,63,52,0.08)]"
              style={{
                color: textColor,
                backgroundColor:
                  pocket.design === 'library-card' ? 'rgba(251,244,236,0.75)' : undefined,
              }}
            >
              {pocket.label}
            </span>
          )}
          <span
            className="text-[10px] font-typewriter mt-1 opacity-85"
            style={{ color: textColor }}
          >
            {pocket.items.length} {pocket.items.length === 1 ? 'item' : 'items'} · tap to open
          </span>
        </div>

        {/* Attached decorative die-cut sticker */}
        {stickerDef && (
          <div className="absolute bottom-1.5 right-1.5 w-10 h-10 pointer-events-none opacity-95 diecut-sticker">
            {stickerDef.render()}
          </div>
        )}
      </div>

      {/* Decorative Washi Tape holding the pocket */}
      {washiDef && (
        <div
          className="absolute top-[16%] -left-2 w-16 h-4 washi-edge pointer-events-none z-20"
          style={{
            ...washiDef.bgStyle,
            transform: 'rotate(-16deg)',
          }}
        />
      )}

      {/* Antique Brass / Crimson Paper Clip */}
      {pocket.hasPaperClip && (
        <svg
          viewBox="0 0 60 120"
          className="absolute top-1 right-3 w-6 h-12 drop-shadow-sm pointer-events-none z-20"
        >
          <path
            d="M22 92 V30 C22 14, 42 14, 42 30 V88 C42 104, 16 104, 16 88 V34 C16 22, 34 22, 34 34 V78"
            fill="none"
            stroke="#EDA062"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          <path
            d="M22 92 V30 C22 14, 42 14, 42 30 V88 C42 104, 16 104, 16 88 V34 C16 22, 34 22, 34 34 V78"
            fill="none"
            stroke="#5B0435"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.65"
          />
        </svg>
      )}
    </div>
  );
};

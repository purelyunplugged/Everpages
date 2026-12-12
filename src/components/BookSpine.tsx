import React from 'react';
import { BookSpineDesign, ReadingRoomBook, SpineIllustration } from '../types/scrapbook';
import { isColorDark } from '../data/scrapbookPalettes';

interface SpineArtworkProps {
  illustration: SpineIllustration;
  color: string;
  size?: number;
}

export const SpineIllustrationGlyph: React.FC<SpineArtworkProps> = ({
  illustration,
  color,
  size = 14,
}) => {
  if (illustration === 'none') return null;

  switch (illustration) {
    case 'star':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2.5L14.4 9.2L21.5 12L14.4 14.8L12 21.5L9.6 14.8L2.5 12L9.6 9.2L12 2.5Z"
            fill={color}
            opacity="0.92"
          />
        </svg>
      );
    case 'botanical':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 20V5M12 15C8.5 15 6.5 12.5 6.5 9.5C9.5 9.5 11.5 11.5 12 15ZM12 11C15.5 11 17.5 8.5 17.5 5.5C14.5 5.5 12.5 7.5 12 11Z"
            stroke={color}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'moon':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M15.8 3.5A8.5 8.5 0 1 0 20.5 15.8A7.2 7.2 0 0 1 15.8 3.5Z"
            fill={color}
            opacity="0.9"
          />
          <circle cx="17.5" cy="7.5" r="1.1" fill={color} />
        </svg>
      );
    case 'crown':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M3.5 17.5L5 8.5L9.5 12.5L12 6.5L14.5 12.5L19 8.5L20.5 17.5H3.5Z"
            stroke={color}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'key':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="8" cy="12" r="3.8" stroke={color} strokeWidth="1.6" />
          <path d="M11.8 12H20.5M17.5 12V15.5M20 12V14.5" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'compass':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" stroke={color} strokeWidth="1.4" />
          <path d="M12 5.5L14 12L12 18.5L10 12L12 5.5Z" fill={color} opacity="0.88" />
        </svg>
      );
    case 'flower':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="2.2" fill={color} />
          <circle cx="12" cy="6.8" r="2.2" stroke={color} strokeWidth="1.3" />
          <circle cx="12" cy="17.2" r="2.2" stroke={color} strokeWidth="1.3" />
          <circle cx="6.8" cy="12" r="2.2" stroke={color} strokeWidth="1.3" />
          <circle cx="17.2" cy="12" r="2.2" stroke={color} strokeWidth="1.3" />
        </svg>
      );
    case 'ribbon':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M7 3.5H17V20.5L12 16.5L7 20.5V3.5Z"
            stroke={color}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    default:
      return null;
  }
};

function getTitleFontClass(t: BookSpineDesign['titleTypography']): string {
  switch (t) {
    case 'editorial':
      return 'font-editorial';
    case 'handwritten':
      return 'font-handwritten';
    case 'typewriter':
      return 'font-typewriter';
    case 'sans':
      return 'font-sans-ui';
    case 'serif':
    default:
      return 'font-serif-display';
  }
}

function getAuthorFontClass(t: BookSpineDesign['authorTypography']): string {
  switch (t) {
    case 'handwritten':
      return 'font-handwritten';
    case 'typewriter':
      return 'font-typewriter';
    case 'sans':
      return 'font-sans-ui';
    case 'serif':
    default:
      return 'font-serif-display';
  }
}

interface BookSpineProps {
  book: ReadingRoomBook;
  onClick?: () => void;
  isFeatured?: boolean;
  interactive?: boolean;
  tiltDeg?: number;
  depthOffsetPx?: number;
}

export const BookSpine: React.FC<BookSpineProps> = ({
  book,
  onClick,
  isFeatured = false,
  interactive = true,
  tiltDeg = 0,
  depthOffsetPx = 0,
}) => {
  const { spine } = book;
  const darkSpine = isColorDark(spine.color);
  const inkColor = spine.accentColor || (darkSpine ? '#F6E7CB' : '#3D211B');
  const materialClass = `spine-material-${spine.material}`;
  const titleFont = getTitleFontClass(spine.titleTypography);
  const authorFont = getAuthorFontClass(spine.authorTypography);
  const showAuthor = spine.widthPx >= 42;
  const isCompleted = book.status === 'read';
  const isReading = book.status === 'currently-reading';

  const progressPct =
    isReading && book.pageCount && book.pageCount > 0
      ? Math.min(100, Math.round(((book.currentPage ?? 0) / book.pageCount) * 100))
      : null;

  const goldTextShadow = spine.goldFoil
    ? '0 1px 0 rgba(40, 22, 12, 0.55), 0 0 6px rgba(237, 160, 98, 0.28)'
    : darkSpine
      ? '0 1px 1px rgba(20, 8, 6, 0.45)'
      : '0 1px 0 rgba(255, 250, 242, 0.28)';

  const lastName = (() => {
    const cleaned = book.author.split('(')[0].trim();
    const parts = cleaned.split(/\s+/);
    return parts.length > 1 ? parts[parts.length - 1] : cleaned;
  })();

  return (
    <div
      className="group relative flex flex-col items-center shrink-0 select-none"
      style={{
        transform: tiltDeg || depthOffsetPx
          ? `translateY(${depthOffsetPx}px) rotate(${tiltDeg}deg)`
          : undefined,
        transformOrigin: 'bottom center',
      }}
    >
      {/* Top bookmark silk ribbon loop if enabled */}
      {book.bookmark?.enabled && (
        <div
          aria-hidden="true"
          className="w-2.5 h-3.5 rounded-t-sm -mb-1 z-20 shadow-xs"
          style={{
            backgroundColor: book.bookmark.color || '#5B0435',
            border: `1px solid ${book.bookmark.accentColor || '#EDA062'}`,
          }}
        />
      )}

      {/* Main Physical Spine Button */}
      <button
        type="button"
        onClick={onClick}
        disabled={!interactive}
        aria-label={`${book.title} by ${book.author}`}
        style={{
          width: `${spine.widthPx}px`,
          height: `${spine.heightPx}px`,
          backgroundColor: spine.color,
          color: inkColor,
        }}
        className={`relative rounded-t-[3px] rounded-b-[2px] overflow-visible flex flex-col items-center justify-between py-3 px-1 transition-all duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EDA062] ${materialClass} ${
          interactive
            ? 'cursor-pointer hover:-translate-y-2.5 hover:scale-[1.03] hover:z-20 active:translate-y-0'
            : ''
        } ${isFeatured ? 'ring-2 ring-[#EDA062] ring-offset-2 ring-offset-[#3D231B]' : ''}`}
      >
        {/* 3D Trapezoidal Top Perspective Page-Block Going Back Into the Shelf */}
        <span
          aria-hidden="true"
          className="absolute -top-[8px] left-[2px] right-[2px] h-[8px] pointer-events-none"
          style={{
            clipPath: 'polygon(10% 0%, 90% 0%, 100% 100%, 0% 100%)',
            background:
              'linear-gradient(180deg, #B59C82 0%, #DFCCB5 36%, #FBF4EC 72%, #D4BC9F 100%)',
            boxShadow: 'inset 0 2px 3px rgba(45, 22, 16, 0.35)',
          }}
        >
          {/* Woven headband peeking at the front edge of the top page block */}
          <span
            className="block mx-auto w-[52%] h-[2.5px] mt-[5px] rounded-t-[1px]"
            style={{
              background:
                'repeating-linear-gradient(90deg, #5B0435 0px, #5B0435 2px, #EDA062 2px, #EDA062 4px)',
            }}
          />
        </span>

        {/* Grounded base contact shadow directly resting on the shelf ledge */}
        <span
          aria-hidden="true"
          className="absolute -bottom-[2px] -left-[3px] -right-[3px] h-[5px] rounded-full pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(14, 6, 4, 0.78) 0%, transparent 76%)',
          }}
        />

        {/* Cylindrical spine curvature specular rib & left/right neighbor crevice shadow */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-t-[3px] rounded-b-[2px] pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(14,6,4,0.38) 0%, rgba(255,244,230,0.24) 17%, rgba(255,244,230,0.06) 32%, transparent 56%, rgba(14,6,4,0.42) 100%)',
            boxShadow:
              'inset 1.5px 0 0 rgba(255,246,232,0.18), inset -1.5px 0 0 rgba(16,7,5,0.36), inset 0 1px 0 rgba(255,246,232,0.25), 5px 6px 14px rgba(16,7,5,0.52), -2px 2px 6px rgba(16,7,5,0.34)',
          }}
        />

        {/* Decorative Borders & Raised Spine Bands */}
        {spine.borderStyle === 'bands' && (
          <>
            <span
              aria-hidden="true"
              className="absolute top-3 left-0 right-0 h-[6px] pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,242,224,0.26) 0%, rgba(255,242,224,0.06) 45%, rgba(16,7,5,0.42) 100%)',
                borderTop: `1px solid ${inkColor}66`,
                borderBottom: `1px solid rgba(16,7,5,0.45)`,
                boxShadow: '0 2px 3px rgba(16,7,5,0.28)',
              }}
            />
            <span
              aria-hidden="true"
              className="absolute top-6 left-0 right-0 h-[5px] pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,242,224,0.22) 0%, rgba(16,7,5,0.36) 100%)',
                borderBottom: `1px solid ${inkColor}55`,
                boxShadow: '0 2px 3px rgba(16,7,5,0.24)',
              }}
            />
            <span
              aria-hidden="true"
              className="absolute bottom-6 left-0 right-0 h-[5px] pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,242,224,0.22) 0%, rgba(16,7,5,0.36) 100%)',
                borderTop: `1px solid ${inkColor}55`,
                boxShadow: '0 2px 3px rgba(16,7,5,0.24)',
              }}
            />
            <span
              aria-hidden="true"
              className="absolute bottom-3 left-0 right-0 h-[6px] pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,242,224,0.26) 0%, rgba(16,7,5,0.42) 100%)',
                borderTop: `1px solid ${inkColor}66`,
                borderBottom: `1px solid rgba(16,7,5,0.45)`,
                boxShadow: '0 2px 3px rgba(16,7,5,0.28)',
              }}
            />
          </>
        )}

        {spine.borderStyle === 'double-rule' && (
          <>
            <span
              aria-hidden="true"
              className="absolute top-2.5 left-1.5 right-1.5 h-[4px] border-t border-b pointer-events-none"
              style={{ borderColor: `${inkColor}88` }}
            />
            <span
              aria-hidden="true"
              className="absolute bottom-2.5 left-1.5 right-1.5 h-[4px] border-t border-b pointer-events-none"
              style={{ borderColor: `${inkColor}88` }}
            />
          </>
        )}

        {spine.borderStyle === 'filigree' && (
          <span
            aria-hidden="true"
            className="absolute inset-x-1.5 inset-y-2 border rounded-[2px] pointer-events-none"
            style={{ borderColor: `${inkColor}66` }}
          />
        )}

        {spine.borderStyle === 'corner-frame' && (
          <span
            aria-hidden="true"
            className="absolute inset-x-1 inset-y-1.5 border border-dashed pointer-events-none"
            style={{ borderColor: `${inkColor}55` }}
          />
        )}

        {spine.borderStyle === 'minimal-tick' && (
          <>
            <span
              aria-hidden="true"
              className="absolute top-3 left-2 right-2 h-px pointer-events-none"
              style={{ backgroundColor: `${inkColor}77` }}
            />
            <span
              aria-hidden="true"
              className="absolute bottom-3 left-2 right-2 h-px pointer-events-none"
              style={{ backgroundColor: `${inkColor}77` }}
            />
          </>
        )}

        {/* Top Crest / Illustration / Completion Emblem */}
        <div className="relative z-10 flex flex-col items-center gap-1 pt-1 shrink-0">
          {spine.illustration !== 'none' ? (
            <SpineIllustrationGlyph
              illustration={spine.illustration}
              color={inkColor}
              size={spine.widthPx >= 50 ? 14 : 11}
            />
          ) : (
            <span
              className="w-1.5 h-1.5 rounded-full opacity-70"
              style={{ backgroundColor: inkColor }}
            />
          )}
        </div>

        {/* Vertical Title */}
        <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center w-full overflow-hidden py-1">
          <span
            className={`${titleFont} font-semibold tracking-wide leading-tight text-center`}
            style={{
              writingMode: 'vertical-rl',
              transform: 'rotate(180deg)',
              maxHeight: `${spine.heightPx - 74}px`,
              fontSize:
                spine.widthPx >= 56
                  ? '13px'
                  : spine.widthPx >= 46
                    ? '11.5px'
                    : '10px',
              textShadow: goldTextShadow,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {book.title}
          </span>
        </div>

        {/* Bottom Author & Subtle Status Signifier */}
        <div className="relative z-10 flex flex-col items-center gap-1 pb-0.5 shrink-0">
          {showAuthor && (
            <span
              className={`${authorFont} uppercase tracking-[0.14em] opacity-85 truncate max-w-[38px] text-[8px]`}
              style={{ textShadow: goldTextShadow }}
            >
              {lastName}
            </span>
          )}
          {isCompleted && (
            <span
              title="Finished reading"
              className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full text-[8px]"
              style={{
                backgroundColor: `${inkColor}24`,
                border: `1px solid ${inkColor}75`,
                color: inkColor,
              }}
            >
              ✓
            </span>
          )}
          {isReading && (
            <span
              title={progressPct !== null ? `${progressPct}% read` : 'Currently reading'}
              className="w-4 h-1 rounded-full overflow-hidden"
              style={{ backgroundColor: `${inkColor}33` }}
            >
              <span
                className="block h-full rounded-full"
                style={{
                  width: `${progressPct ?? 45}%`,
                  backgroundColor: inkColor,
                }}
              />
            </span>
          )}
        </div>
      </button>

      {/* Hanging silk bookmark tail */}
      {book.bookmark?.enabled && book.bookmark.ribbonTail && (
        <div
          aria-hidden="true"
          className="w-2.5 h-3.5 -mt-0.5 z-10 pointer-events-none"
          style={{
            backgroundColor: book.bookmark.color || '#5B0435',
            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
          }}
        />
      )}

      {/* Hover Tooltip Card */}
      {interactive && (
        <div
          role="tooltip"
          className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute -top-2 -translate-y-full left-1/2 -translate-x-1/2 z-40 w-52 rounded-xl bg-[#FBF4EC] border border-[#633F34]/25 shadow-[0_12px_28px_rgba(45,22,16,0.28)] px-3 py-2.5 text-left"
        >
          <p className="font-serif-display text-sm font-semibold text-[#5B0435] leading-snug line-clamp-2">
            {book.title}
          </p>
          <p className="text-[11px] text-[#633F34] mt-0.5 truncate">{book.author}</p>
          <div className="mt-1.5 pt-1.5 border-t border-[#633F34]/12 flex items-center justify-between text-[10px] text-[#A4524C] font-medium">
            <span>{book.genre}</span>
            {book.rating ? (
              <span className="text-[#8B5A1E] tabular-nums">
                {'★'.repeat(book.rating)}
              </span>
            ) : progressPct !== null ? (
              <span className="tabular-nums">{progressPct}% read</span>
            ) : (
              <span>Open journal</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { ReadingRoomBook } from '../types/scrapbook';
import { isColorDark } from '../data/scrapbookPalettes';
import { SpineIllustrationGlyph } from './BookSpine';

export const BrassBookendLeft: React.FC = () => (
  <svg
    width="26"
    height="112"
    viewBox="0 0 26 112"
    fill="none"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[2px_4px_4px_rgba(45,22,16,0.3)]"
  >
    <defs>
      <linearGradient id="brass-be-l" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#E6C27D" />
        <stop offset="45%" stopColor="#B88940" />
        <stop offset="100%" stopColor="#75521F" />
      </linearGradient>
    </defs>
    <rect x="16" y="6" width="6" height="102" rx="1.5" fill="url(#brass-be-l)" />
    <rect x="4" y="102" width="18" height="6" rx="1.5" fill="url(#brass-be-l)" />
    <path
      d="M16 26C9 26 6 38 6 52C6 66 10 78 16 84"
      stroke="url(#brass-be-l)"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <circle cx="10.5" cy="52" r="3" fill="#E6C27D" />
  </svg>
);

export const BrassBookendRight: React.FC = () => (
  <svg
    width="26"
    height="112"
    viewBox="0 0 26 112"
    fill="none"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[2px_4px_4px_rgba(45,22,16,0.3)]"
  >
    <defs>
      <linearGradient id="brass-be-r" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#E6C27D" />
        <stop offset="45%" stopColor="#B88940" />
        <stop offset="100%" stopColor="#75521F" />
      </linearGradient>
    </defs>
    <rect x="4" y="6" width="6" height="102" rx="1.5" fill="url(#brass-be-r)" />
    <rect x="4" y="102" width="18" height="6" rx="1.5" fill="url(#brass-be-r)" />
    <path
      d="M10 26C17 26 20 38 20 52C20 66 16 78 10 84"
      stroke="url(#brass-be-r)"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <circle cx="15.5" cy="52" r="3" fill="#E6C27D" />
  </svg>
);

export const ShelfBotanicalVase: React.FC = () => (
  <svg
    width="56"
    height="118"
    viewBox="0 0 56 118"
    fill="none"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[2px_5px_5px_rgba(45,22,16,0.28)]"
  >
    {/* Stems & dried leaves */}
    <path d="M28 62C24 44 19 28 14 14" stroke="#5A6C50" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M28 62C28 42 29 24 29 8" stroke="#687B5C" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M29 62C33 45 38 30 43 17" stroke="#5A6C50" strokeWidth="1.6" strokeLinecap="round" />
    <ellipse cx="15" cy="18" rx="3.2" ry="6" transform="rotate(-24 15 18)" fill="#8B749B" />
    <ellipse cx="18" cy="28" rx="2.8" ry="5" transform="rotate(-18 18 28)" fill="#9E87AE" />
    <ellipse cx="29" cy="12" rx="3.2" ry="6.2" fill="#846D95" />
    <ellipse cx="29" cy="24" rx="2.8" ry="5" fill="#9E87AE" />
    <ellipse cx="42" cy="21" rx="3" ry="5.5" transform="rotate(22 42 21)" fill="#8B749B" />
    <ellipse cx="38" cy="33" rx="2.6" ry="4.5" transform="rotate(15 38 33)" fill="#9E87AE" />
    {/* Ceramic Vase */}
    <path
      d="M20 60H36L34 67C40 74 42 90 38 108C37 112 34 114 28 114C22 114 19 112 18 108C14 90 16 74 22 67L20 60Z"
      fill="#EAD9C3"
      stroke="#A4524C"
      strokeWidth="1.2"
    />
    <path d="M18 82H38" stroke="#A4524C" strokeWidth="1" opacity="0.45" />
    <path d="M17 87H39" stroke="#5B0435" strokeWidth="0.9" opacity="0.3" />
  </svg>
);

export const ShelfCandleAndSpectacles: React.FC = () => (
  <svg
    width="68"
    height="86"
    viewBox="0 0 68 86"
    fill="none"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[2px_4px_5px_rgba(45,22,16,0.28)]"
  >
    {/* Warm glow halo */}
    <circle cx="24" cy="22" r="18" fill="#EDA062" opacity="0.22" />
    {/* Flame */}
    <path
      d="M24 12C24 12 28.5 18 28.5 22C28.5 24.5 26.5 26.5 24 26.5C21.5 26.5 19.5 24.5 19.5 22C19.5 18 24 12 24 12Z"
      fill="#F7C978"
    />
    <ellipse cx="24" cy="22.5" rx="2" ry="3" fill="#FFF7DF" />
    {/* Candle pillar & brass holder */}
    <rect x="17" y="28" width="14" height="36" rx="2" fill="#FBF4EC" stroke="#D7C3AA" />
    <path d="M17 33C20 35 23 33 25 36C27 34 29 35 31 33" stroke="#E8D8C3" strokeWidth="2" />
    <rect x="11" y="64" width="26" height="6" rx="3" fill="#B88940" />
    <rect x="14" y="70" width="20" height="5" rx="2" fill="#8C6226" />
    {/* Stacked small vintage notebooks on right */}
    <rect x="40" y="64" width="25" height="6" rx="1" fill="#A4524C" />
    <rect x="42" y="58" width="22" height="6" rx="1" fill="#5B0435" />
    {/* Brass spectacles resting atop */}
    <circle cx="47" cy="54" r="4" stroke="#D3A456" strokeWidth="1.4" />
    <circle cx="59" cy="54" r="4" stroke="#D3A456" strokeWidth="1.4" />
    <path d="M51 54H55" stroke="#D3A456" strokeWidth="1.3" />
  </svg>
);

export const ShelfTeacupStack: React.FC = () => (
  <svg
    width="64"
    height="84"
    viewBox="0 0 64 84"
    fill="none"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[2px_4px_5px_rgba(45,22,16,0.28)]"
  >
    {/* Stacked horizontal book */}
    <rect x="4" y="66" width="56" height="12" rx="2" fill="#5B0435" />
    <rect x="7" y="69" width="48" height="6" rx="1" fill="#F6ECE0" />
    <rect x="4" y="65" width="56" height="2" fill="#EDA062" opacity="0.7" />
    {/* Saucer */}
    <ellipse cx="32" cy="63" rx="17" ry="3.5" fill="#FBF4EC" stroke="#C5AD93" />
    {/* Teacup */}
    <path
      d="M20 44H44C44 55 39 62 32 62C25 62 20 55 20 44Z"
      fill="#FBF4EC"
      stroke="#A4524C"
      strokeWidth="1.2"
    />
    <path
      d="M44 47C48.5 47 50 51 48 54.5C46.5 57 43 56.5 42 56"
      stroke="#A4524C"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path d="M22 48H42" stroke="#EDA062" strokeWidth="1.2" opacity="0.7" />
    {/* Gentle steam */}
    <path d="M27 37C25 33 29 30 27 25" stroke="#633F34" strokeOpacity="0.28" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M35 38C33 34 37 31 35 26" stroke="#633F34" strokeOpacity="0.28" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

export const ShelfHourglass: React.FC = () => (
  <svg
    width="42"
    height="92"
    viewBox="0 0 42 92"
    fill="none"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[2px_4px_5px_rgba(45,22,16,0.28)]"
  >
    <rect x="5" y="10" width="32" height="5" rx="2" fill="#8C6226" />
    <rect x="5" y="79" width="32" height="5" rx="2" fill="#8C6226" />
    <line x1="9" y1="15" x2="9" y2="79" stroke="#B88940" strokeWidth="2" />
    <line x1="33" y1="15" x2="33" y2="79" stroke="#B88940" strokeWidth="2" />
    <path
      d="M12 15H30C30 32 23 42 21 47C19 42 12 32 12 15Z"
      fill="#FBF4EC"
      fillOpacity="0.55"
      stroke="#C9B29B"
    />
    <path
      d="M12 79H30C30 62 23 52 21 47C19 52 12 62 12 79Z"
      fill="#FBF4EC"
      fillOpacity="0.55"
      stroke="#C9B29B"
    />
    {/* Warm sand */}
    <path d="M15 28H27C25 36 22 41 21 44C20 41 17 36 15 28Z" fill="#E0AE7F" />
    <path d="M13 78H29C28 70 24 65 21 63C18 65 14 70 13 78Z" fill="#EDA062" />
  </svg>
);

interface BookFrontCoverArtProps {
  book: ReadingRoomBook;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BookFrontCoverArt: React.FC<BookFrontCoverArtProps> = ({
  book,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const dark = isColorDark(book.spine.color);
  const accent = book.spine.accentColor || (dark ? '#F6E7CB' : '#3E2720');

  const dimensions =
    size === 'sm'
      ? 'w-24 h-36'
      : size === 'lg'
        ? 'w-44 h-64 sm:w-48 sm:h-72'
        : 'w-32 h-48';

  const hasCoverImg = Boolean(book.coverImage && !imgError);

  return (
    <div
      className={`relative ${dimensions} rounded-r-md rounded-l-[3px] shrink-0 overflow-hidden shadow-[6px_10px_22px_rgba(45,22,16,0.34),2px_2px_6px_rgba(45,22,16,0.22)] ${className}`}
      style={{
        backgroundColor: book.spine.color,
      }}
    >
      {/* Left spine hinge crease & page edges on right */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-2.5 z-20 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,0.28) 0%, rgba(255,255,255,0.18) 55%, rgba(0,0,0,0.12) 100%)',
        }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-y-[2px] right-0 w-[4px] z-20 pointer-events-none"
        style={{
          background:
            'repeating-linear-gradient(90deg, #FBF4EC 0px, #FBF4EC 1px, #DFCBB2 1px, #DFCBB2 2px)',
        }}
      />

      {hasCoverImg ? (
        <img
          src={book.coverImage}
          alt={`Cover of ${book.title}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div
          className={`w-full h-full flex flex-col justify-between p-3.5 pl-4 text-center spine-material-${book.spine.material}`}
          style={{ color: accent }}
        >
          <div
            className="border border-current/35 rounded-[2px] flex-1 flex flex-col items-center justify-between p-2.5"
          >
            <div className="flex items-center gap-1.5 opacity-85">
              <SpineIllustrationGlyph
                illustration={book.spine.illustration}
                color={accent}
                size={size === 'lg' ? 18 : 13}
              />
            </div>

            <div className="my-auto px-1">
              <p
                className={`font-serif-display font-semibold leading-tight ${
                  size === 'sm' ? 'text-[11px]' : size === 'lg' ? 'text-lg' : 'text-sm'
                }`}
              >
                {book.title}
              </p>
              <div className="w-8 h-px bg-current opacity-40 mx-auto my-2" />
              <p
                className={`opacity-85 ${
                  size === 'sm' ? 'text-[9px]' : 'text-[11px]'
                }`}
              >
                {book.author}
              </p>
            </div>

            <div className="flex items-center gap-1 text-[9px] uppercase tracking-[0.16em] opacity-75">
              <BookOpen className="w-2.5 h-2.5" />
              <span className="truncate max-w-[90px]">{book.genre}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

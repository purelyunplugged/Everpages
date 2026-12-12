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
        <stop offset="0%" stopColor="#EDA062" />
        <stop offset="45%" stopColor="#C67C46" />
        <stop offset="100%" stopColor="#633F34" />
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
    <circle cx="10.5" cy="52" r="3" fill="#EDA062" />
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
        <stop offset="0%" stopColor="#EDA062" />
        <stop offset="45%" stopColor="#C67C46" />
        <stop offset="100%" stopColor="#633F34" />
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
    <circle cx="15.5" cy="52" r="3" fill="#EDA062" />
  </svg>
);

export const ShelfBotanicalVase: React.FC = () => (
  <svg
    width="58"
    height="118"
    viewBox="0 0 58 118"
    fill="none"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[2px_5px_6px_rgba(24,10,8,0.42)]"
  >
    <defs>
      <linearGradient id="vase-stoneware" x1="14" y1="62" x2="42" y2="112" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FBF4EC" />
        <stop offset="52%" stopColor="#E6CEB3" />
        <stop offset="100%" stopColor="#B88766" />
      </linearGradient>
    </defs>
    {/* Grounded shelf shadow */}
    <ellipse cx="29" cy="114" rx="14" ry="2.6" fill="#1C0C08" fillOpacity="0.48" />
    {/* Dried autumn stems */}
    <path d="M29 62C25 44 20 28 15 14" stroke="#633F34" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M29 62C29 42 30 24 30 8" stroke="#7A4C3C" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M30 62C34 45 39 30 44 17" stroke="#633F34" strokeWidth="1.6" strokeLinecap="round" />
    {/* Dried wheat & warm berry sprigs strictly in 5-color family */}
    <ellipse cx="16" cy="18" rx="3.2" ry="6" transform="rotate(-24 16 18)" fill="#A4524C" />
    <ellipse cx="19" cy="28" rx="2.8" ry="5" transform="rotate(-18 19 28)" fill="#EDA062" />
    <ellipse cx="30" cy="12" rx="3.2" ry="6.2" fill="#5B0435" />
    <ellipse cx="30" cy="24" rx="2.8" ry="5" fill="#E0AE7F" />
    <ellipse cx="43" cy="21" rx="3" ry="5.5" transform="rotate(22 43 21)" fill="#A4524C" />
    <ellipse cx="39" cy="33" rx="2.6" ry="4.5" transform="rotate(15 39 33)" fill="#EDA062" />
    <circle cx="22" cy="38" r="2.2" fill="#5B0435" />
    <circle cx="36" cy="41" r="2" fill="#A4524C" />
    {/* Stoneware Ceramic Vase with glaze highlight */}
    <path
      d="M21 60H37L35 67C41 74 43 90 39 108C38 112 35 114 29 114C23 114 20 112 19 108C15 90 17 74 23 67L21 60Z"
      fill="url(#vase-stoneware)"
      stroke="#633F34"
      strokeWidth="1.2"
    />
    <path d="M23 61H35" stroke="#FFF9F0" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
    <path d="M19 82H39" stroke="#A4524C" strokeWidth="1.1" opacity="0.55" />
    <path d="M18 87H40" stroke="#5B0435" strokeWidth="1" opacity="0.4" />
  </svg>
);

export const ShelfCandleAndSpectacles: React.FC = () => (
  <svg
    width="68"
    height="86"
    viewBox="0 0 68 86"
    fill="none"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[2px_4px_6px_rgba(24,10,8,0.4)]"
  >
    {/* Contact shadow on wooden shelf */}
    <ellipse cx="35" cy="79" rx="28" ry="3.2" fill="#1C0C08" fillOpacity="0.45" />
    {/* Warm glow halo */}
    <circle cx="24" cy="22" r="19" fill="#EDA062" opacity="0.28" />
    {/* Flame */}
    <path
      d="M24 12C24 12 28.5 18 28.5 22C28.5 24.5 26.5 26.5 24 26.5C21.5 26.5 19.5 24.5 19.5 22C19.5 18 24 12 24 12Z"
      fill="#EDA062"
    />
    <ellipse cx="24" cy="22.5" rx="2" ry="3" fill="#FFF7DF" />
    {/* Candle pillar & brass holder */}
    <rect x="17" y="28" width="14" height="36" rx="2" fill="#FBF4EC" stroke="#D7C3AA" />
    <path d="M17 33C20 35 23 33 25 36C27 34 29 35 31 33" stroke="#E8D8C3" strokeWidth="2" />
    <rect x="11" y="64" width="26" height="6" rx="3" fill="#C67C46" />
    <rect x="14" y="70" width="20" height="5" rx="2" fill="#633F34" />
    {/* Stacked small vintage notebooks on right */}
    <rect x="40" y="64" width="25" height="6" rx="1" fill="#A4524C" />
    <rect x="42" y="58" width="22" height="6" rx="1" fill="#5B0435" />
    <rect x="43" y="65" width="20" height="1.5" fill="#EDA062" opacity="0.55" />
    {/* Brass spectacles resting atop */}
    <circle cx="47" cy="54" r="4" stroke="#E0AE7F" strokeWidth="1.4" />
    <circle cx="59" cy="54" r="4" stroke="#E0AE7F" strokeWidth="1.4" />
    <path d="M51 54H55" stroke="#E0AE7F" strokeWidth="1.3" />
  </svg>
);

export const ShelfTeacupStack: React.FC = () => (
  <svg
    width="64"
    height="84"
    viewBox="0 0 64 84"
    fill="none"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[2px_4px_6px_rgba(24,10,8,0.4)]"
  >
    <ellipse cx="32" cy="80" rx="27" ry="2.8" fill="#1C0C08" fillOpacity="0.45" />
    {/* Stacked horizontal book */}
    <rect x="4" y="66" width="56" height="12" rx="2" fill="#5B0435" />
    <rect x="7" y="69" width="48" height="6" rx="1" fill="#F6ECE0" />
    <rect x="4" y="65" width="56" height="2" fill="#EDA062" opacity="0.75" />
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
    <path d="M22 48H42" stroke="#EDA062" strokeWidth="1.2" opacity="0.75" />
    {/* Gentle steam */}
    <path d="M27 37C25 33 29 30 27 25" stroke="#FBF4EC" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M35 38C33 34 37 31 35 26" stroke="#FBF4EC" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

export const ShelfHourglass: React.FC = () => (
  <svg
    width="42"
    height="92"
    viewBox="0 0 42 92"
    fill="none"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[2px_4px_6px_rgba(24,10,8,0.4)]"
  >
    <ellipse cx="21" cy="86" rx="16" ry="2.6" fill="#1C0C08" fillOpacity="0.45" />
    <rect x="5" y="10" width="32" height="5" rx="2" fill="#633F34" />
    <rect x="5" y="79" width="32" height="5" rx="2" fill="#633F34" />
    <line x1="9" y1="15" x2="9" y2="79" stroke="#C67C46" strokeWidth="2" />
    <line x1="33" y1="15" x2="33" y2="79" stroke="#C67C46" strokeWidth="2" />
    <path
      d="M12 15H30C30 32 23 42 21 47C19 42 12 32 12 15Z"
      fill="#FBF4EC"
      fillOpacity="0.58"
      stroke="#C9B29B"
    />
    <path
      d="M12 79H30C30 62 23 52 21 47C19 52 12 62 12 79Z"
      fill="#FBF4EC"
      fillOpacity="0.58"
      stroke="#C9B29B"
    />
    {/* Specular glass reflection */}
    <path d="M15 19C15.5 27 17.5 34 19 38" stroke="#FFFDF9" strokeOpacity="0.6" strokeWidth="1" strokeLinecap="round" />
    <path d="M15 74C15.5 66 17.5 59 19 55" stroke="#FFFDF9" strokeOpacity="0.55" strokeWidth="1" strokeLinecap="round" />
    {/* Warm sand */}
    <path d="M15 28H27C25 36 22 41 21 44C20 41 17 36 15 28Z" fill="#E0AE7F" />
    <path d="M13 78H29C28 70 24 65 21 63C18 65 14 70 13 78Z" fill="#EDA062" />
  </svg>
);

export const ShelfFramedBotanical: React.FC = () => (
  <svg
    width="86"
    height="112"
    viewBox="0 0 86 112"
    fill="none"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[4px_6px_9px_rgba(16,7,5,0.52)]"
  >
    <defs>
      <linearGradient id="gilt-frame" x1="0" y1="0" x2="86" y2="112" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#EDA062" />
        <stop offset="50%" stopColor="#C67C46" />
        <stop offset="100%" stopColor="#633F34" />
      </linearGradient>
    </defs>
    {/* Ground shadow */}
    <ellipse cx="43" cy="108" rx="34" ry="2.8" fill="#140704" fillOpacity="0.55" />
    {/* Brass & walnut frame */}
    <rect x="8" y="10" width="70" height="96" rx="2.5" fill="#4A2B22" stroke="url(#gilt-frame)" strokeWidth="4" />
    {/* Museum cream mat */}
    <rect x="14" y="16" width="58" height="84" fill="#F3E2CE" stroke="#C7AD91" strokeWidth="1" />
    <rect x="20" y="23" width="46" height="70" fill="#FBF4EC" stroke="#A4524C" strokeOpacity="0.35" strokeWidth="1" />
    {/* Pressed botanical ink etching */}
    <path d="M43 82C43 66 43 49 44 33" stroke="#633F34" strokeWidth="1.4" strokeLinecap="round" />
    <ellipse cx="36" cy="48" rx="5" ry="2.4" transform="rotate(-32 36 48)" fill="#A4524C" fillOpacity="0.8" />
    <ellipse cx="50" cy="44" rx="5" ry="2.4" transform="rotate(28 50 44)" fill="#EDA062" fillOpacity="0.85" />
    <ellipse cx="35" cy="60" rx="5.5" ry="2.5" transform="rotate(-24 35 60)" fill="#5B0435" fillOpacity="0.75" />
    <ellipse cx="51" cy="57" rx="5.5" ry="2.5" transform="rotate(22 51 57)" fill="#A4524C" fillOpacity="0.78" />
    <ellipse cx="44" cy="32" rx="3" ry="4.5" fill="#5B0435" fillOpacity="0.85" />
    <path d="M27 86H59" stroke="#633F34" strokeOpacity="0.35" strokeWidth="0.9" />
    {/* Subtle glass glare diagonal */}
    <path d="M16 32L32 18M16 42L42 18" stroke="#FFFDF9" strokeOpacity="0.35" strokeWidth="2" />
  </svg>
);

export const ShelfHorizontalBookStack: React.FC = () => (
  <svg
    width="124"
    height="64"
    viewBox="0 0 124 64"
    fill="none"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[3px_6px_8px_rgba(16,7,5,0.52)]"
  >
    <ellipse cx="62" cy="61" rx="56" ry="2.5" fill="#140704" fillOpacity="0.6" />
    {/* Bottom heavy folio book */}
    <rect x="6" y="42" width="112" height="17" rx="2.5" fill="#5B0435" />
    <rect x="12" y="45" width="102" height="11" rx="1" fill="#F4E6D4" />
    <line x1="14" y1="48" x2="112" y2="48" stroke="#CBB398" strokeWidth="0.8" />
    <line x1="14" y1="51" x2="112" y2="51" stroke="#CBB398" strokeWidth="0.8" />
    <line x1="14" y1="54" x2="112" y2="54" stroke="#CBB398" strokeWidth="0.8" />
    <rect x="6" y="42" width="112" height="3" rx="1" fill="#49032B" />
    <rect x="6" y="56" width="112" height="3" rx="1" fill="#3B0422" />
    <rect x="26" y="42" width="2" height="17" fill="#EDA062" fillOpacity="0.7" />
    <rect x="92" y="42" width="2" height="17" fill="#EDA062" fillOpacity="0.7" />

    {/* Middle terracotta cloth book */}
    <rect x="12" y="25" width="98" height="17" rx="2.5" fill="#A4524C" />
    <rect x="18" y="28" width="88" height="11" rx="1" fill="#FBF4EC" />
    <line x1="20" y1="31" x2="104" y2="31" stroke="#D7C3AA" strokeWidth="0.8" />
    <line x1="20" y1="34" x2="104" y2="34" stroke="#D7C3AA" strokeWidth="0.8" />
    <line x1="20" y1="37" x2="104" y2="37" stroke="#D7C3AA" strokeWidth="0.8" />
    <rect x="12" y="25" width="98" height="3" rx="1" fill="#A4524C" />
    <rect x="12" y="39" width="98" height="3" rx="1" fill="#75342F" />

    {/* Top slim sandy-clay notebook with ribbon */}
    <rect x="20" y="12" width="80" height="13" rx="2" fill="#633F34" />
    <rect x="25" y="14.5" width="71" height="8" rx="1" fill="#F7EBDC" />
    <line x1="27" y1="17.5" x2="94" y2="17.5" stroke="#D7C3AA" strokeWidth="0.7" />
    <line x1="27" y1="20" x2="94" y2="20" stroke="#D7C3AA" strokeWidth="0.7" />
    <rect x="20" y="12" width="80" height="2.5" rx="1" fill="#825548" />
    <path d="M74 22V31L77 28.5L80 31V22H74Z" fill="#EDA062" />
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
      className={`relative ${dimensions} rounded-r-md rounded-l-[3px] shrink-0 overflow-hidden book-cover-bevel book-cover-shadow border border-[#2C140F]/45 ${className}`}
      style={{
        backgroundColor: book.spine.color,
      }}
    >
      {/* Left spine hinge crease with subtle raised cord ticks */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-3 z-20 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(16,7,5,0.42) 0%, rgba(255,246,232,0.22) 52%, rgba(16,7,5,0.24) 100%)',
        }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-y-[2px] right-0 w-[6px] z-20 pointer-events-none"
        style={{
          background:
            'repeating-linear-gradient(90deg, #FBF4EC 0px, #FBF4EC 1.2px, #DFCBB2 1.2px, #DFCBB2 2.4px)',
          boxShadow: 'inset 1px 0 2px rgba(61,33,27,0.28)',
        }}
      />
      {/* Brass corner protectors */}
      <span
        aria-hidden="true"
        className="absolute top-0 right-0 w-3.5 h-3.5 border-t-[2.5px] border-r-[2.5px] border-[#EDA062]/85 rounded-tr-md z-20 pointer-events-none"
      />
      <span
        aria-hidden="true"
        className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-[2.5px] border-r-[2.5px] border-[#EDA062]/85 rounded-br-md z-20 pointer-events-none"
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

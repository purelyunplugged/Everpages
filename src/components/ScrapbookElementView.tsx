import React, { useState } from 'react';
import { Disc3, ExternalLink, ImageOff } from 'lucide-react';
import { ScrapbookElement } from '../types/scrapbook';
import {
  DECORATION_LIBRARY,
  STICKER_LIBRARY,
  WASHI_LIBRARY,
  renderDecorationGraphic,
} from '../data/stickersAndWashi';
import { LittlePocketRenderer } from './LittlePocketRenderer';
import { hasPhotoStoryContent } from './PhotoStoryModal';
import { SpotifyBrandMark } from './SpotifyBrandMark';

interface ScrapbookElementViewProps {
  element: ScrapbookElement;
  isEditingText?: boolean;
  hidePrivateSecrets?: boolean;
  onRevealSecret?: (element: ScrapbookElement) => void;
  onOpenPocket?: (element: ScrapbookElement) => void;
  onOpenPhotoStory?: (element: ScrapbookElement) => void;
  onTextChange?: (val: string) => void;
  onFinishTextEdit?: () => void;
}

export const ScrapbookElementView: React.FC<ScrapbookElementViewProps> = ({
  element,
  isEditingText = false,
  hidePrivateSecrets = false,
  onRevealSecret,
  onOpenPocket,
  onOpenPhotoStory,
  onTextChange,
  onFinishTextEdit,
}) => {
  const [imgError, setImgError] = useState(false);

  const visibleSecret =
    element.hiddenLayer && !(hidePrivateSecrets && element.hiddenLayer.privacy === 'private')
      ? element.hiddenLayer
      : undefined;

  const visiblePhotoStory =
    element.type === 'photo' &&
    hasPhotoStoryContent(element.photoStory) &&
    !(hidePrivateSecrets && element.photoStory?.privacy === 'private')
      ? element.photoStory
      : undefined;

  const wrapWithSecretIndicator = (content: React.ReactNode) => {
    const animClass =
      element.animatedEffect === 'float'
        ? 'animate-ep-float'
        : element.animatedEffect === 'pulse'
          ? 'animate-ep-pulse'
          : element.animatedEffect === 'flutter'
            ? 'animate-ep-flutter'
            : '';

    return (
      <div className={`w-full h-full relative ${animClass}`}>
        {content}
        {visiblePhotoStory && onOpenPhotoStory && (
          <button
            type="button"
            title="Read the story behind this photograph"
            onClick={(e) => {
              e.stopPropagation();
              onOpenPhotoStory(element);
            }}
            className="absolute bottom-1.5 left-2 z-30 px-2.5 py-0.5 rounded-xs bg-[#5B0435]/95 hover:bg-[#5B0435] text-[#FBF4EC] border border-[#EDA062]/45 font-handwritten text-sm shadow-sm cursor-pointer transition-transform hover:scale-105"
          >
            The story behind it
          </button>
        )}
        {visibleSecret && (
          <button
            type="button"
            title={`Hidden memory: ${visibleSecret.title} (click to reveal)`}
            onClick={(e) => {
              if (onRevealSecret) {
                e.stopPropagation();
                onRevealSecret(element);
              }
            }}
            className="absolute -bottom-1 -right-1 z-30 group/secret cursor-pointer focus:outline-none"
          >
            {visibleSecret.indicatorStyle === 'corner' && (
              <span
                className="block w-6 h-6 bg-[#FBF4EC] border-t border-l border-[#633F34]/45 shadow-[-2px_-2px_5px_rgba(99,63,52,0.18)] transition-transform group-hover/secret:scale-125"
                style={{ clipPath: 'polygon(100% 0, 0 100%, 100% 100%)' }}
              />
            )}
            {visibleSecret.indicatorStyle === 'star' && (
              <span className="w-5 h-5 rounded-full bg-[#EDA062] border border-[#633F34]/50 text-[#5B0435] text-[10px] font-bold flex items-center justify-center shadow-sm transition-transform group-hover/secret:scale-125">
                ✦
              </span>
            )}
            {visibleSecret.indicatorStyle === 'seal' && (
              <span className="w-5 h-5 rounded-full bg-radial from-[#A4524C] to-[#5B0435] border border-[#FBF4EC]/80 block shadow-sm transition-transform group-hover/secret:scale-125" />
            )}
            {visibleSecret.indicatorStyle === 'subtle' && (
              <span className="w-3.5 h-3.5 rounded-full bg-[#E0AE7F]/90 border border-[#633F34]/60 block shadow-xs transition-transform group-hover/secret:scale-125" />
            )}
          </button>
        )}
      </div>
    );
  };

  const renderCore = (): React.ReactNode => {
    if (element.type === 'photo') {
      const frame = element.frameStyle ?? 'polaroid';
      const shadow =
        element.shadowIntensity === 'none'
          ? ''
          : element.shadowIntensity === 'lifted'
            ? 'shadow-[0_18px_34px_-8px_rgba(91,4,53,0.28),0_6px_14px_-4px_rgba(99,63,52,0.22)]'
            : 'shadow-[0_8px_18px_-4px_rgba(99,63,52,0.22),0_2px_6px_-2px_rgba(99,63,52,0.14)]';

      const crop = element.crop ?? { zoom: 1, offsetX: 0, offsetY: 0 };
      const shapeClass =
        element.photoShape === 'circle'
          ? 'rounded-full'
          : element.photoShape === 'arch'
            ? 'rounded-t-full rounded-b-md'
            : frame === 'rounded'
              ? 'rounded-2xl'
              : '';

      const renderPhotoImg = (extraClass = '') =>
        imgError || !element.src ? (
          <div className="w-full h-full bg-[#F3E2CE] flex flex-col items-center justify-center text-[#633F34] p-3 text-center">
            <ImageOff className="w-6 h-6 mb-1 opacity-60 text-[#A4524C]" />
            <span className="text-xs font-medium">Photo frame</span>
          </div>
        ) : (
          <div
            className={`w-full h-full overflow-hidden relative bg-[#EBD2B7] photo-gloss-sheen shadow-[inset_0_0_0_1px_rgba(99,63,52,0.12)] ${shapeClass} ${extraClass}`}
          >
            <img
              src={element.src}
              alt={element.caption || 'Scrapbook photograph'}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              draggable={false}
              className="w-full h-full object-cover select-none pointer-events-none"
              style={{
                transform: `scale(${crop.zoom}) translate(${crop.offsetX}%, ${crop.offsetY}%)`,
                transformOrigin: 'center center',
              }}
            />
          </div>
        );

      if (frame === 'polaroid') {
        return (
          <div
            className={`w-full h-full bg-[#FFFDF8] paper-fiber-overlay p-3 pb-10 flex flex-col border border-[#633F34]/18 rounded-[2px] ${shadow}`}
            style={{
              borderColor: element.borderColor,
              boxShadow:
                element.shadowIntensity === 'none'
                  ? undefined
                  : 'inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -1px 3px rgba(99,63,52,0.08), 0 16px 32px -8px rgba(91,4,53,0.24), 0 4px 10px -2px rgba(99,63,52,0.18)',
            }}
          >
            <div className="flex-1 min-h-0 relative">{renderPhotoImg()}</div>
            {(element.caption || element.dateText || element.locationText) && (
              <div className="pt-2.5 text-center leading-tight">
                {element.caption && (
                  <p className="font-handwritten text-xl text-[#5B0435] truncate">{element.caption}</p>
                )}
                {(element.dateText || element.locationText) && (
                  <p className="font-typewriter text-[10px] tracking-wider text-[#633F34]/85 mt-0.5 truncate">
                    {[element.dateText, element.locationText].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            )}
            {element.sideNote && (
              <div className="mt-1 text-[11px] font-handwritten text-[#A4524C] text-right truncate">
                {element.sideNote}
              </div>
            )}
          </div>
        );
      }

      if (frame === 'instant') {
        return (
          <div
            className={`w-full h-full bg-[#FBF4EC] paper-fiber-overlay p-2.5 flex flex-col border border-[#633F34]/20 rounded-[2px] ${shadow}`}
            style={{ borderColor: element.borderColor }}
          >
            <div className="flex-1 min-h-0">{renderPhotoImg()}</div>
            {element.caption && (
              <p className="font-handwritten text-base text-[#633F34] pt-2 text-center truncate">
                {element.caption}
              </p>
            )}
          </div>
        );
      }

      if (frame === 'film') {
        return (
          <div
            className={`w-full h-full bg-[#241214] p-3 flex flex-col text-[#FBF4EC] rounded-[2px] border border-[#633F34]/50 ${shadow}`}
          >
            <div className="flex justify-between items-center text-[9px] font-typewriter tracking-widest text-[#EDA062] mb-1.5 px-1">
              <span>PORTRA 400 · EP</span>
              <span>{element.dateText || '36A'}</span>
            </div>
            <div className="flex-1 min-h-0 border border-[#633F34]/60">{renderPhotoImg()}</div>
            <div className="flex justify-between items-center text-[10px] font-typewriter text-[#E0AE7F] mt-1.5 px-1">
              <span className="truncate">
                {element.caption || element.locationText || 'EVERPAGES 35MM'}
              </span>
              <span>▶ 24</span>
            </div>
          </div>
        );
      }

      if (frame === 'filmstrip') {
        return (
          <div
            className={`w-full h-full bg-[#261416] px-2.5 py-4 flex flex-col relative rounded-[2px] ${shadow}`}
          >
            <div className="flex justify-between px-1 mb-1.5">
              {Array.from({ length: 7 }).map((_, i) => (
                <span key={i} className="w-2.5 h-2 rounded-[2px] bg-[#FBF4EC]/85 shadow-inner" />
              ))}
            </div>
            <div className="flex-1 min-h-0">{renderPhotoImg()}</div>
            <div className="flex justify-between px-1 mt-1.5">
              {Array.from({ length: 7 }).map((_, i) => (
                <span key={i} className="w-2.5 h-2 rounded-[2px] bg-[#FBF4EC]/85 shadow-inner" />
              ))}
            </div>
          </div>
        );
      }

      if (frame === 'contact') {
        return (
          <div className={`w-full h-full bg-[#201112] p-2.5 flex flex-col rounded-[2px] ${shadow}`}>
            <div className="grid grid-cols-2 grid-rows-2 gap-1.5 flex-1 min-h-0">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="w-full h-full overflow-hidden border border-[#633F34]/55">
                  {renderPhotoImg()}
                </div>
              ))}
            </div>
            <div className="text-[9px] font-typewriter text-[#EDA062] mt-1.5 flex justify-between">
              <span>CONTACT SHEET NO. 07</span>
              <span>{element.dateText || 'PROOF'}</span>
            </div>
          </div>
        );
      }

      if (frame === 'torn') {
        return (
          <div
            className="w-full h-full relative"
            style={{
              filter:
                element.shadowIntensity === 'none'
                  ? undefined
                  : 'drop-shadow(0 8px 14px rgba(99,63,52,0.28))',
            }}
          >
            <div className="w-full h-full bg-[#FFFDF8] paper-fiber-overlay p-2 torn-edge-photo">
              <div className="w-full h-full torn-edge-photo">{renderPhotoImg()}</div>
            </div>
            {element.caption && (
              <div className="absolute bottom-2 left-3 right-3 bg-[#FBF4EC]/94 px-2 py-0.5 text-center font-handwritten text-base text-[#5B0435] border border-[#633F34]/15 shadow-xs">
                {element.caption}
              </div>
            )}
          </div>
        );
      }

      // 'rounded' or 'none'
      return (
        <div
          className={`w-full h-full relative ${shapeClass} ${shadow}`}
          style={{
            border: element.borderWidth
              ? `${element.borderWidth}px solid ${element.borderColor || '#FBF4EC'}`
              : element.borderColor
                ? `3px solid ${element.borderColor}`
                : undefined,
          }}
        >
          {renderPhotoImg()}
          {element.caption && (
            <div
              className="mt-1.5 text-center font-handwritten text-lg"
              style={{ color: element.textColor || '#5B0435' }}
            >
              {element.caption}
            </div>
          )}
        </div>
      );
    }

    if (element.type === 'text') {
      const fontMap = {
        serif: 'font-serif-display',
        sans: 'font-sans-ui',
        handwritten: 'font-handwritten',
        typewriter: 'font-typewriter',
        editorial: 'font-editorial',
      };
      const fontClass = fontMap[element.fontFamily ?? 'serif'];
      const variant = element.textVariant ?? 'paragraph';

      let extraBoxClass = '';
      if (variant === 'quote')
        extraBoxClass =
          'p-4 bg-[#FBF4EC]/90 paper-fiber-overlay border border-[#633F34]/22 rounded-[2px] shadow-[0_6px_16px_-6px_rgba(99,63,52,0.18)]';
      if (variant === 'bubble')
        extraBoxClass =
          'p-3.5 bg-[#FFFDF8] border-2 border-[#633F34] rounded-2xl shadow-[0_6px_14px_-4px_rgba(99,63,52,0.18)]';
      if (variant === 'labelmaker')
        extraBoxClass =
          'px-3 py-1.5 bg-[#5B0435] text-[#FBF4EC] tracking-widest uppercase shadow-[0_3px_0_rgba(45,10,25,0.45),0_5px_10px_rgba(99,63,52,0.25)] border-t border-white/20';
      if (variant === 'newspaper')
        extraBoxClass = 'border-b-2 border-[#633F34]/75 pb-1 font-bold tracking-tight';
      if (variant === 'marker') extraBoxClass = 'px-2 py-1 font-bold';

      const style: React.CSSProperties = {
        fontSize: `${element.fontSize ?? 22}px`,
        color: variant === 'labelmaker' ? element.textColor || '#FBF4EC' : element.textColor || '#633F34',
        textAlign: element.textAlign ?? 'left',
        lineHeight: element.lineHeight ?? 1.45,
        letterSpacing: element.letterSpacing ? `${element.letterSpacing}px` : undefined,
        backgroundColor: element.boxBgColor || undefined,
        borderColor: element.borderColor || undefined,
        borderWidth: element.borderWidth ? `${element.borderWidth}px` : undefined,
        borderStyle: element.borderWidth ? 'solid' : undefined,
      };

      if (isEditingText) {
        return (
          <textarea
            autoFocus
            value={element.content ?? ''}
            onChange={(e) => onTextChange?.(e.target.value)}
            onBlur={() => onFinishTextEdit?.()}
            onMouseDown={(e) => e.stopPropagation()}
            className={`w-full h-full resize-none bg-[#FFFDF9]/95 outline-2 outline-[#5B0435] rounded p-1.5 ${fontClass}`}
            style={{
              ...style,
              color: element.textColor || '#5B0435',
            }}
          />
        );
      }

      return (
        <div
          className={`w-full h-full whitespace-pre-wrap break-words overflow-hidden ${fontClass} ${extraBoxClass}`}
          style={style}
        >
          {element.highlightColor ? (
            <span
              style={{
                backgroundColor: element.highlightColor,
                padding: '2px 5px',
                boxDecorationBreak: 'clone',
              }}
            >
              {element.content}
            </span>
          ) : (
            element.content
          )}
        </div>
      );
    }

    if (element.type === 'sticker') {
      const def = STICKER_LIBRARY.find((s) => s.id === element.assetId) ?? STICKER_LIBRARY[0];
      return (
        <div
          className="w-full h-full select-none pointer-events-none diecut-sticker relative rounded-xl"
          style={{
            border: element.borderColor ? `2px dashed ${element.borderColor}` : undefined,
            backgroundColor: element.boxBgColor || undefined,
          }}
        >
          <div className="w-full h-full">{def.render()}</div>
          {element.tintColor && (
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-xl pointer-events-none mix-blend-color opacity-65"
              style={{ backgroundColor: element.tintColor }}
            />
          )}
        </div>
      );
    }

    if (element.type === 'washi') {
      const def = WASHI_LIBRARY.find((w) => w.id === element.assetId) ?? WASHI_LIBRARY[0];
      const mergedBgStyle: React.CSSProperties = {
        ...def.bgStyle,
        ...(element.washiColor ? { backgroundColor: element.washiColor } : {}),
      };
      return (
        <div
          className="w-full h-full washi-edge relative overflow-hidden"
          style={mergedBgStyle}
        >
          {/* Semi-transparent Japanese rice-paper fiber & subtle adhesive crease highlight */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:
                'repeating-linear-gradient(108deg, rgba(255,255,255,0.16) 0px, rgba(255,255,255,0.16) 2px, transparent 2px, transparent 19px)',
            }}
          />
        </div>
      );
    }

    if (element.type === 'decoration') {
      const def =
        DECORATION_LIBRARY.find((d) => d.id === element.assetId) ?? DECORATION_LIBRARY[0];
      return (
        <div
          className="w-full h-full select-none drop-shadow-[0_5px_9px_rgba(99,63,52,0.22)] rounded-md"
          style={{
            color: element.labelColor || undefined,
            border: element.borderColor ? `2px solid ${element.borderColor}` : undefined,
          }}
        >
          {renderDecorationGraphic(def, element.decorationLabel, element.decorationColor)}
        </div>
      );
    }

    if (element.type === 'pocket' && element.pocket) {
      return (
        <LittlePocketRenderer
          pocket={element.pocket}
          onOpen={onOpenPocket ? () => onOpenPocket(element) : undefined}
        />
      );
    }

    if (element.type === 'music' && element.musicCard) {
      const mc = element.musicCard;
      return (
        <div className="w-full h-full bg-[#FBF4EC] paper-fiber-overlay border border-[#633F34]/28 rounded-lg shadow-[0_12px_26px_-6px_rgba(91,4,53,0.28)] p-3 flex items-center gap-3 relative overflow-hidden">
          {/* Embossed corner stitches */}
          <div className="w-full h-full absolute inset-0 pointer-events-none border border-dashed border-[#633F34]/12 m-1 rounded-md" />
          {/* Mini vinyl peeking out from album sleeve */}
          <div className="relative w-20 h-20 shrink-0 flex items-center">
            <div
              className="absolute right-0 w-16 h-16 rounded-full bg-[#1C0F11] border border-[#EDA062]/55 shadow-md"
              style={{
                backgroundImage:
                  'repeating-radial-gradient(circle at center, rgba(255,255,255,0.07) 0 1px, transparent 1px 3.5px)',
              }}
            />
            <div className="relative z-10 w-16 h-16 rounded-[4px] overflow-hidden bg-[#5B0435] border border-[#633F34]/30 shadow-sm flex items-center justify-center">
              {mc.artworkUrl ? (
                <img
                  src={mc.artworkUrl}
                  alt={mc.title}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-cover select-none"
                />
              ) : (
                <Disc3 className="w-7 h-7 text-[#EDA062]" />
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1 flex flex-col justify-between h-full py-0.5 relative z-10">
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-1 text-[10px] font-medium text-[#A4524C]">
                <span className="inline-flex items-center gap-1 truncate">
                  <SpotifyBrandMark className="w-3 h-3 shrink-0" tone="green" />
                  <span>Music Memory{mc.year ? ` · ${mc.year}` : ''}</span>
                </span>
              </div>
              <p className="font-serif-display text-sm font-semibold text-[#5B0435] truncate mt-0.5">
                {mc.title}
              </p>
              <p className="text-[11px] text-[#633F34] truncate">{mc.subtitle}</p>
              {mc.story && (
                <p className="font-handwritten text-base text-[#5B0435] line-clamp-2 leading-tight mt-1">
                  “{mc.story}”
                </p>
              )}
            </div>

            {mc.spotifyUrl && (
              <a
                href={mc.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5B0435] hover:underline w-fit mt-1"
              >
                <span>Open in Spotify</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
        </div>
      );
    }

    return null;
  };

  return <>{wrapWithSecretIndicator(renderCore())}</>;
};

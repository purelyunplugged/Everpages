import React, { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import {
  DECORATION_LIBRARY,
  STICKER_CATEGORIES,
  STICKER_LIBRARY,
  StickerCategory,
  WASHI_LIBRARY,
  renderDecorationGraphic,
} from '../data/stickersAndWashi';
import { ScrapbookBook, ScrapbookElement } from '../types/scrapbook';

interface StickerLibraryViewProps {
  books: ScrapbookBook[];
  onInsertAssetToBook: (bookId: string, element: Omit<ScrapbookElement, 'id' | 'zIndex'>) => void;
}

export const StickerLibraryView: React.FC<StickerLibraryViewProps> = ({ books, onInsertAssetToBook }) => {
  const [section, setSection] = useState<'stickers' | 'washi' | 'decorations'>('stickers');
  const [activeCategory, setActiveCategory] = useState<StickerCategory | 'All'>('All');
  const [targetBookId, setTargetBookId] = useState(books[0]?.id ?? '');
  const [stickerEffect, setStickerEffect] = useState<'none' | 'float' | 'pulse' | 'flutter'>('none');
  const [addedToast, setAddedToast] = useState<string | null>(null);

  const visibleStickers =
    activeCategory === 'All'
      ? STICKER_LIBRARY
      : STICKER_LIBRARY.filter((s) => s.category === activeCategory);

  const notifyAdded = (label: string) => {
    setAddedToast(`Added “${label}” to the first page of your chosen book.`);
    setTimeout(() => setAddedToast(null), 2200);
  };

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-7xl mx-auto w-full">
      <header className="pb-6 border-b border-[#633F34]/18 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#A4524C]">Hand-Crafted SVG & Paper Assets</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            Sticker & Washi Library
          </h1>
          <p className="text-sm text-[#633F34] mt-2">
            Browse every sticker, washi tape pattern, stamp, and paper prop—or send one straight into a book.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {books.length > 0 && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#633F34]">Add into:</span>
              <select
                value={targetBookId}
                onChange={(e) => setTargetBookId(e.target.value)}
                className="px-3 py-2 bg-[#FBF4EC] border border-[#633F34]/25 rounded-lg text-[#5B0435]"
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1 bg-[#EEDCC5] p-1 rounded-xl text-xs">
            {(
              [
                { id: 'stickers', label: `Stickers (${STICKER_LIBRARY.length})` },
                { id: 'washi', label: `Washi Tape (${WASHI_LIBRARY.length})` },
                { id: 'decorations', label: `Paper Props (${DECORATION_LIBRARY.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSection(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer whitespace-nowrap ${
                  section === tab.id ? 'bg-[#FBF4EC] text-[#5B0435] shadow-xs' : 'text-[#633F34]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {addedToast && (
        <div className="mt-4 px-4 py-2.5 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-medium inline-flex items-center gap-2">
          <Check className="w-4 h-4 text-[#EDA062]" />
          <span>{addedToast}</span>
        </div>
      )}

      {section === 'stickers' && (
        <div className="mt-6 space-y-6">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
            <button
              onClick={() => setActiveCategory('All')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                activeCategory === 'All'
                  ? 'bg-[#5B0435] text-[#FBF4EC]'
                  : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/55'
              }`}
            >
              All Categories
            </button>
            {STICKER_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-[#5B0435] text-[#FBF4EC]'
                    : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/55'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#633F34]">
              Optional gentle motion when placing stickers:
            </span>
            <div className="flex items-center gap-1.5 text-xs">
              {(['none', 'float', 'pulse', 'flutter'] as const).map((eff) => (
                <button
                  key={eff}
                  type="button"
                  onClick={() => setStickerEffect(eff)}
                  className={`px-2.5 py-1 rounded-lg capitalize cursor-pointer border whitespace-nowrap ${
                    stickerEffect === eff
                      ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                      : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/20'
                  }`}
                >
                  {eff === 'none' ? 'Static' : eff}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {visibleStickers.map((stk) => {
              const animClass =
                stickerEffect === 'float'
                  ? 'animate-ep-float'
                  : stickerEffect === 'pulse'
                    ? 'animate-ep-pulse'
                    : stickerEffect === 'flutter'
                      ? 'animate-ep-flutter'
                      : '';
              return (
                <div
                  key={stk.id}
                  className="stationery-card rounded-2xl p-4 flex flex-col items-center justify-between gap-3 hover:border-[#5B0435]/40 transition-colors"
                >
                  <div className={`w-20 h-20 flex items-center justify-center diecut-sticker ${animClass}`}>
                    {stk.render()}
                  </div>
                  <div className="text-center">
                    <div className="text-xs font-medium text-[#5B0435]">{stk.name}</div>
                    <div className="text-[11px] text-[#A4524C] mt-0.5">{stk.category}</div>
                  </div>
                  {targetBookId && (
                    <button
                      onClick={() => {
                        onInsertAssetToBook(targetBookId, {
                          type: 'sticker',
                          x: 280,
                          y: 280,
                          width: stk.defaultW,
                          height: stk.defaultH,
                          rotation: 0,
                          locked: false,
                          opacity: 1,
                          assetId: stk.id,
                          animatedEffect: stickerEffect,
                        });
                        notifyAdded(stk.name);
                      }}
                      className="w-full py-1.5 rounded-lg bg-[#EEDCC5] hover:bg-[#5B0435] hover:text-[#FBF4EC] text-xs font-medium text-[#5B0435] inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {section === 'washi' && (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {WASHI_LIBRARY.map((w) => (
            <div
              key={w.id}
              className="stationery-card rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="h-9 w-full washi-edge shadow-xs" style={w.bgStyle} />
                <h2 className="font-serif-display text-lg font-semibold text-[#5B0435] mt-3">{w.name}</h2>
                <p className="text-xs text-[#633F34]">{w.pattern}</p>
              </div>
              {targetBookId && (
                <button
                  onClick={() => {
                    onInsertAssetToBook(targetBookId, {
                      type: 'washi',
                      x: 240,
                      y: 180,
                      width: 170,
                      height: 30,
                      rotation: -6,
                      locked: false,
                      opacity: 0.9,
                      assetId: w.id,
                    });
                    notifyAdded(w.name);
                  }}
                  className="py-2 rounded-lg bg-[#EEDCC5] hover:bg-[#5B0435] hover:text-[#FBF4EC] text-xs font-medium text-[#5B0435] cursor-pointer transition-colors"
                >
                  Place Tape in Book
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {section === 'decorations' && (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {DECORATION_LIBRARY.map((dec) => (
            <div
              key={dec.id}
              className="stationery-card rounded-2xl p-5 flex flex-col items-center justify-between gap-4"
            >
              <div className="w-36 h-24 flex items-center justify-center">
                {renderDecorationGraphic(dec)}
              </div>
              <div className="text-center">
                <div className="text-sm font-medium text-[#5B0435]">{dec.name}</div>
              </div>
              {targetBookId && (
                <button
                  onClick={() => {
                    onInsertAssetToBook(targetBookId, {
                      type: 'decoration',
                      x: 220,
                      y: 220,
                      width: dec.defaultW,
                      height: dec.defaultH,
                      rotation: 0,
                      locked: false,
                      opacity: 1,
                      assetId: dec.id,
                      decorationLabel: dec.defaultText,
                    });
                    notifyAdded(dec.name);
                  }}
                  className="w-full py-2 rounded-lg bg-[#EEDCC5] hover:bg-[#5B0435] hover:text-[#FBF4EC] text-xs font-medium text-[#5B0435] cursor-pointer transition-colors"
                >
                  Add to Book
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

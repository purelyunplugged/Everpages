import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  FileText,
  ImagePlus,
  Mail,
  PenTool,
  Plus,
  Quote,
  Sparkles,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import { LittlePocketConfig, PocketItem, PocketItemType } from '../types/scrapbook';
import { readAndOptimizeImageFile } from '../utils/storage';
import { PALETTE_PAPER_SWATCHES } from '../data/scrapbookPalettes';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface PocketModalProps {
  pocket: LittlePocketConfig;
  editable: boolean;
  onClose: () => void;
  onUpdatePocket?: (next: LittlePocketConfig) => void;
}

const ITEM_TYPE_META: Record<
  PocketItemType,
  { label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  photo: { label: 'Photograph', Icon: ImagePlus },
  note: { label: 'Handwritten Note', Icon: FileText },
  letter: { label: 'Letter', Icon: Mail },
  quote: { label: 'Quote', Icon: Quote },
  ticket: { label: 'Ticket', Icon: Ticket },
  memory: { label: 'Small Memory', Icon: Sparkles },
  drawing: { label: 'Drawing', Icon: PenTool },
  card: { label: 'Little Card', Icon: FileText },
};

export const PocketModal: React.FC<PocketModalProps> = ({
  pocket,
  editable,
  onClose,
  onUpdatePocket,
}) => {
  const [pulledItemId, setPulledItemId] = useState<string | null>(pocket.items[0]?.id ?? null);
  const [addingItem, setAddingItem] = useState(false);

  // Add item form
  const [itemType, setItemType] = useState<PocketItemType>('note');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [dateISO, setDateISO] = useState(() => new Date().toISOString().slice(0, 10));
  const [photoSrc, setPhotoSrc] = useState<string | undefined>(undefined);
  const [paperColor, setPaperColor] = useState('#FBF4EC');
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);

  const pulledItem = pocket.items.find((i) => i.id === pulledItemId) ?? null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoSrc(await readAndOptimizeImageFile(file, 1000));
  };

  const handleDrawPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    isDrawingRef.current = true;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.strokeStyle = '#5B0435';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(
      ((e.clientX - rect.left) / rect.width) * canvas.width,
      ((e.clientY - rect.top) / rect.height) * canvas.height
    );
  };

  const handleDrawPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !drawCanvasRef.current) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(
      ((e.clientX - rect.left) / rect.width) * canvas.width,
      ((e.clientY - rect.top) / rect.height) * canvas.height
    );
    ctx.stroke();
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdatePocket) return;
    let drawingDataUrl: string | undefined;
    if (itemType === 'drawing' && drawCanvasRef.current) {
      drawingDataUrl = drawCanvasRef.current.toDataURL('image/png');
    }
    const created: PocketItem = {
      id: `pi_${Date.now()}`,
      type: itemType,
      title: title.trim() || ITEM_TYPE_META[itemType].label,
      content: content.trim(),
      photoSrc,
      drawingDataUrl,
      dateISO,
      paperColor,
    };
    const nextPocket: LittlePocketConfig = {
      ...pocket,
      items: [created, ...pocket.items],
    };
    onUpdatePocket(nextPocket);
    setPulledItemId(created.id);
    setTitle('');
    setContent('');
    setPhotoSrc(undefined);
    setAddingItem(false);
  };

  const handleDeleteItem = (itemId: string) => {
    if (!onUpdatePocket) return;
    const remaining = pocket.items.filter((i) => i.id !== itemId);
    onUpdatePocket({ ...pocket, items: remaining });
    if (pulledItemId === itemId) setPulledItemId(remaining[0]?.id ?? null);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-[#5B0435]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FBF4EC] border border-[#633F34]/30 rounded-2xl max-w-3xl w-full max-h-[88vh] overflow-hidden shadow-2xl flex flex-col"
      >
        {/* Pocket Flap Header */}
        <div
          className="px-6 py-4 border-b border-[#633F34]/20 flex items-center justify-between"
          style={{ backgroundColor: pocket.color === '#5B0435' ? '#5B0435' : '#F5E6D4' }}
        >
          <div>
            <p
              className={`text-xs font-medium ${
                pocket.color === '#5B0435' ? 'text-[#EDA062]' : 'text-[#A4524C]'
              }`}
            >
              The Little Pocket · {pocket.items.length} tucked{' '}
              {pocket.items.length === 1 ? 'keepsake' : 'keepsakes'}
            </p>
            <h2
              className={`font-serif-display text-xl font-semibold ${
                pocket.color === '#5B0435' ? 'text-[#FBF4EC]' : 'text-[#633F34]'
              }`}
            >
              {pocket.label || 'Paper Keepsake Pocket'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {editable && (
              <button
                type="button"
                onClick={() => setAddingItem((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{addingItem ? 'Back to Pocket' : 'Tuck Item Inside'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#FBF4EC]/80 text-[#633F34] hover:bg-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Interior Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {addingItem && editable ? (
            <form onSubmit={handleAddItem} className="space-y-4 max-w-xl mx-auto">
              <h3 className="font-serif-display text-lg font-semibold text-[#633F34]">
                Tuck a Little Item Inside
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(ITEM_TYPE_META) as PocketItemType[]).map((t) => {
                  const Meta = ITEM_TYPE_META[t];
                  const active = itemType === t;
                  return (
                    <button
                      type="button"
                      key={t}
                      onClick={() => setItemType(t)}
                      className={`px-2.5 py-2 rounded-xl border text-xs flex items-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                          : 'bg-white text-[#633F34] border-[#633F34]/20'
                      }`}
                    >
                      <Meta.Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{Meta.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title (e.g., Cinema Stub, Little Note)"
                  className="px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#633F34]"
                />
                <input
                  type="date"
                  value={dateISO}
                  onChange={(e) => setDateISO(e.target.value)}
                  className="px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#633F34]"
                />
              </div>

              {itemType === 'drawing' ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#633F34]">
                    <span>Sketch a tiny doodle to tuck inside</span>
                    <button
                      type="button"
                      onClick={() => {
                        const ctx = drawCanvasRef.current?.getContext('2d');
                        if (ctx && drawCanvasRef.current) {
                          ctx.clearRect(0, 0, drawCanvasRef.current.width, drawCanvasRef.current.height);
                        }
                      }}
                      className="text-[#A4524C] hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  <canvas
                    ref={drawCanvasRef}
                    width={460}
                    height={190}
                    onPointerDown={handleDrawPointerDown}
                    onPointerMove={handleDrawPointerMove}
                    onPointerUp={() => {
                      isDrawingRef.current = false;
                    }}
                    onPointerLeave={() => {
                      isDrawingRef.current = false;
                    }}
                    className="w-full h-44 bg-white border border-[#633F34]/25 rounded-xl cursor-crosshair touch-none"
                  />
                </div>
              ) : null}

              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write the note, quote, letter, or memory on this slip..."
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#633F34]"
              />

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs text-[#633F34] cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-[#A4524C]" />
                    <span>{photoSrc ? 'Photo Attached' : 'Attach Photo / Scan'}</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {PALETTE_PAPER_SWATCHES.map((swatch) => (
                      <button
                        type="button"
                        key={swatch.value}
                        title={swatch.label}
                        onClick={() => setPaperColor(swatch.value)}
                        className={`w-5 h-5 rounded-full border-2 cursor-pointer transition-transform ${
                          paperColor === swatch.value
                            ? 'border-[#5B0435] ring-1 ring-[#EDA062] scale-110'
                            : 'border-black/15 hover:scale-105'
                        }`}
                        style={{ backgroundColor: swatch.value }}
                      />
                    ))}
                  </div>
                </div>

                {photoSrc && (
                  <div className="flex items-center gap-2.5">
                    <img
                      src={photoSrc}
                      alt="Pocket attachment"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-md object-cover border border-[#633F34]/25"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoSrc(undefined)}
                      className="text-xs text-[#A4524C] hover:underline cursor-pointer"
                    >
                      Remove photo
                    </button>
                  </div>
                )}

                <AestheticPhotoPicker
                  selected={photoSrc}
                  onSelect={(src) => setPhotoSrc(src)}
                  onClear={() => setPhotoSrc(undefined)}
                  buttonLabel="Choose Aesthetic Picture"
                  gridCols={4}
                  maxHeightClass="max-h-40"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddingItem(false)}
                  className="px-4 py-2 text-xs text-[#633F34] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
                >
                  Slip into Pocket
                </button>
              </div>
            </form>
          ) : pocket.items.length === 0 ? (
            <div className="text-center py-14 space-y-2">
              <Mail className="w-9 h-9 text-[#A4524C] mx-auto opacity-80" />
              <h3 className="font-serif-display text-xl text-[#633F34]">This pocket is empty</h3>
              <p className="text-xs text-[#633F34]/80">
                {editable
                  ? 'Click “Tuck Item Inside” above to add photographs, notes, tickets, quotes, or drawings.'
                  : 'Open the editor to tuck photographs, letters, or tickets into this pocket.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* Slips tucked inside pocket */}
              <div className="md:col-span-5 space-y-2.5">
                <p className="text-xs font-medium text-[#A4524C]">
                  Click an item to pull it out
                </p>
                {pocket.items.map((item) => {
                  const active = pulledItem?.id === item.id;
                  const Meta = ITEM_TYPE_META[item.type] ?? ITEM_TYPE_META.note;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setPulledItemId(item.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435] translate-x-1 shadow-md'
                          : 'bg-white text-[#633F34] border-[#633F34]/20 hover:bg-[#F5E6D4]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Meta.Icon className="w-4 h-4 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{item.title}</div>
                          <div className={`text-[10px] truncate ${active ? 'text-[#EDA062]' : 'text-[#A4524C]'}`}>
                            {Meta.label}
                            {item.dateISO ? ` · ${item.dateISO}` : ''}
                          </div>
                        </div>
                      </div>
                      {editable && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteItem(item.id);
                          }}
                          className={`p-1 rounded cursor-pointer ${
                            active ? 'hover:bg-white/15 text-[#EDA062]' : 'hover:bg-[#F5E0DC] text-[#A4524C]'
                          }`}
                          title="Remove from pocket"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Pulled-out Item Display */}
              <div className="md:col-span-7">
                <AnimatePresence mode="wait">
                  {pulledItem && (
                    <motion.div
                      key={pulledItem.id}
                      initial={{ opacity: 0, y: 26, rotate: -1.5 }}
                      animate={{ opacity: 1, y: 0, rotate: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="rounded-xl p-6 border border-[#633F34]/25 shadow-lg space-y-4"
                      style={{ backgroundColor: pulledItem.paperColor || '#FBF4EC' }}
                    >
                      <div className="flex items-center justify-between text-xs text-[#A4524C] border-b border-dashed border-[#633F34]/25 pb-2">
                        <span>{ITEM_TYPE_META[pulledItem.type]?.label}</span>
                        {pulledItem.dateISO && <span className="tabular-nums">{pulledItem.dateISO}</span>}
                      </div>

                      <h3 className="font-serif-display text-2xl font-semibold text-[#633F34]">
                        {pulledItem.title}
                      </h3>

                      {pulledItem.photoSrc && (
                        <div className="bg-white p-2 pb-4 border border-[#633F34]/15 shadow-xs rounded-xs">
                          <img
                            src={pulledItem.photoSrc}
                            alt={pulledItem.title}
                            referrerPolicy="no-referrer"
                            className="w-full max-h-64 object-cover"
                          />
                          {pulledItem.caption && (
                            <p className="font-handwritten text-lg text-[#633F34] text-center mt-1.5">
                              {pulledItem.caption}
                            </p>
                          )}
                        </div>
                      )}

                      {pulledItem.drawingDataUrl && (
                        <div className="bg-white p-3 border border-[#633F34]/20 rounded-lg">
                          <img
                            src={pulledItem.drawingDataUrl}
                            alt={pulledItem.title}
                            className="w-full max-h-52 object-contain"
                          />
                        </div>
                      )}

                      {pulledItem.content && (
                        <p className="font-handwritten text-2xl leading-relaxed text-[#633F34] whitespace-pre-wrap">
                          {pulledItem.content}
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

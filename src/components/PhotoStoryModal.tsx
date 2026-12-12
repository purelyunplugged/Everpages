import React, { useRef, useState } from 'react';
import {
  BookOpen,
  ImagePlus,
  Lock,
  Mic,
  Square,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  PhotoBehindStory,
  PrivacyLevel,
  ScrapbookElement,
} from '../types/scrapbook';
import { readAndOptimizeImageFile } from '../utils/storage';
import { PrivacyIndicator } from './PrivacyBadge';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface PhotoStoryModalProps {
  element: ScrapbookElement;
  editable: boolean;
  onClose: () => void;
  onSaveStory?: (story: PhotoBehindStory) => void;
  onRemoveStory?: () => void;
}

const STORY_PROMPTS: Array<{
  key: keyof Pick<
    PhotoBehindStory,
    | 'before'
    | 'during'
    | 'after'
    | 'whoWasThere'
    | 'rememberedMost'
    | 'howIFelt'
    | 'whySpecial'
  >;
  question: string;
  placeholder: string;
}> = [
  {
    key: 'before',
    question: 'What happened before this photo?',
    placeholder: 'Where were you coming from or setting up right before?',
  },
  {
    key: 'during',
    question: 'What was happening when it was taken?',
    placeholder: 'What sounds, jokes, or little details were happening in that instant?',
  },
  {
    key: 'after',
    question: 'What happened afterwards?',
    placeholder: 'How did the rest of the afternoon or evening unfold?',
  },
  {
    key: 'whoWasThere',
    question: 'Who was there?',
    placeholder: 'Names of people with you, even those outside the frame...',
  },
  {
    key: 'rememberedMost',
    question: 'What do I remember most about this moment?',
    placeholder: 'A scent, a song, a laugh, or a tiny detail you never want to lose...',
  },
  {
    key: 'howIFelt',
    question: 'How did I feel?',
    placeholder: 'Calm, relieved, bittersweet, laughing too hard...',
  },
  {
    key: 'whySpecial',
    question: 'Why is this photograph special?',
    placeholder: 'Why does this particular frame matter to your story?',
  },
];

export const hasPhotoStoryContent = (story?: PhotoBehindStory): boolean => {
  if (!story) return false;
  return Boolean(
    story.before?.trim() ||
      story.during?.trim() ||
      story.after?.trim() ||
      story.whoWasThere?.trim() ||
      story.rememberedMost?.trim() ||
      story.howIFelt?.trim() ||
      story.whySpecial?.trim() ||
      story.notes?.trim() ||
      story.audioDataUrl ||
      (story.extraPhotos && story.extraPhotos.length > 0)
  );
};

export const PhotoStoryModal: React.FC<PhotoStoryModalProps> = ({
  element,
  editable,
  onClose,
  onSaveStory,
  onRemoveStory,
}) => {
  const initial: PhotoBehindStory = element.photoStory ?? {
    extraPhotos: [],
    privacy: 'shared',
  };

  const [draft, setDraft] = useState<PhotoBehindStory>({
    ...initial,
    extraPhotos: [...(initial.extraPhotos ?? [])],
  });
  const [recording, setRecording] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const handleUploadExtraPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const added: string[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const opt = await readAndOptimizeImageFile(file, 960);
      added.push(opt);
    }
    setDraft((prev) => ({ ...prev, extraPhotos: [...prev.extraPhotos, ...added] }));
    e.target.value = '';
  };

  const startVoiceRecording = async () => {
    setMicError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError('Voice recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          setDraft((prev) => ({ ...prev, audioDataUrl: reader.result as string }));
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setMicError('Microphone permission was declined or unavailable.');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveStory?.(draft);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#5B0435]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FBF4EC] border border-[#633F34]/30 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5 text-[#3B231E]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#633F34]/15">
          <div>
            <p className="text-xs font-medium text-[#A4524C] inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Photo Behind the Photo</span>
            </p>
            <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435] mt-0.5">
              {element.caption || 'The Story Behind It'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#633F34] hover:bg-[#E0AE7F]/30 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* First, the Photograph itself */}
        {element.src && (
          <div className="bg-white p-3 pb-5 border border-[#633F34]/20 shadow-md rounded-xs max-w-md mx-auto -rotate-[0.6deg]">
            <img
              src={element.src}
              alt={element.caption || 'Photograph'}
              referrerPolicy="no-referrer"
              className="w-full max-h-64 object-cover"
            />
            {(element.caption || element.dateText || element.locationText) && (
              <div className="pt-2.5 text-center">
                {element.caption && (
                  <p className="font-handwritten text-xl text-[#5B0435]">{element.caption}</p>
                )}
                {(element.dateText || element.locationText) && (
                  <p className="font-typewriter text-[10px] text-[#633F34] mt-0.5">
                    {[element.dateText, element.locationText].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {editable ? (
          <form onSubmit={handleSave} className="space-y-4">
            <p className="text-xs text-[#633F34]">
              Every prompt below is completely optional—answer just the ones that help future-you step back into this photograph.
            </p>

            <div className="space-y-3">
              {STORY_PROMPTS.map((item) => (
                <div key={item.key}>
                  <label className="block text-xs font-semibold text-[#5B0435] mb-1">
                    {item.question}
                  </label>
                  <textarea
                    rows={2}
                    value={draft[item.key] ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, [item.key]: e.target.value }))
                    }
                    placeholder={item.placeholder}
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-xl text-xs sm:text-sm text-[#3B231E] focus:outline-none focus:border-[#5B0435]"
                  />
                </div>
              ))}
            </div>

            {/* Little notes */}
            <div>
              <label className="block text-xs font-semibold text-[#5B0435] mb-1">
                Little Margin Notes
              </label>
              <textarea
                rows={2}
                value={draft.notes ?? ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Any extra thought, song playing, or reminder..."
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-xl text-xs sm:text-sm"
              />
            </div>

            {/* Extra Photos */}
            <div className="pt-2 border-t border-[#633F34]/15 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#5B0435]">
                  Extra Behind-the-Scenes Photographs
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-xs text-[#5B0435] hover:bg-[#F5E6D4] cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>Add Extra Photos</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleUploadExtraPhoto}
                    className="hidden"
                  />
                </label>
              </div>
              <AestheticPhotoPicker
                selected={draft.extraPhotos}
                onSelect={(src) =>
                  setDraft((prev) => ({
                    ...prev,
                    extraPhotos: prev.extraPhotos.includes(src)
                      ? prev.extraPhotos.filter((p) => p !== src)
                      : [...prev.extraPhotos, src],
                  }))
                }
                buttonLabel="Choose Aesthetic Picture"
                gridCols={4}
                maxHeightClass="max-h-40"
              />
              {draft.extraPhotos.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {draft.extraPhotos.map((src, i) => (
                    <div key={i} className="relative group rounded-lg overflow-hidden border border-[#633F34]/20">
                      <img src={src} alt="Extra behind the scenes" className="w-full h-24 object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            extraPhotos: prev.extraPhotos.filter((_, idx) => idx !== i),
                          }))
                        }
                        className="absolute top-1 right-1 p-1 rounded bg-[#5B0435] text-white opacity-85 hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Voice Recording */}
            <div className="pt-2 border-t border-[#633F34]/15 space-y-2">
              <label className="block text-xs font-semibold text-[#5B0435]">
                Optional Voice Note
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {!recording ? (
                  <button
                    type="button"
                    onClick={startVoiceRecording}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F5E6D4] hover:bg-[#EDA062]/40 text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5 text-[#A4524C]" />
                    <span>{draft.audioDataUrl ? 'Re-record Voice Note' : 'Record Voice Note'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopVoiceRecording}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#A4524C] text-white text-xs font-medium rounded-lg cursor-pointer animate-pulse"
                  >
                    <Square className="w-3 h-3" />
                    <span>Stop Recording</span>
                  </button>
                )}
                {draft.audioDataUrl && (
                  <>
                    <audio controls src={draft.audioDataUrl} className="h-8" />
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, audioDataUrl: undefined }))}
                      className="text-xs text-[#A4524C] hover:underline cursor-pointer"
                    >
                      Remove Audio
                    </button>
                  </>
                )}
              </div>
              {micError && <p className="text-[11px] text-[#A4524C]">{micError}</p>}
            </div>

            {/* Privacy & Secret Layer Integration */}
            <div className="pt-2 border-t border-[#633F34]/15 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#5B0435] mb-1">
                  Story Privacy
                </label>
                <div className="flex flex-wrap gap-2">
                  {(['private', 'shared', 'collaborative', 'public'] as PrivacyLevel[]).map((lvl) => (
                    <button
                      type="button"
                      key={lvl}
                      onClick={() => setDraft((prev) => ({ ...prev, privacy: lvl }))}
                      className={`px-3 py-1 rounded-lg text-xs capitalize border cursor-pointer ${
                        draft.privacy === lvl
                          ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                          : 'bg-white text-[#633F34] border-[#633F34]/20'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#633F34] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(draft.attachAsSecretLayer)}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, attachAsSecretLayer: e.target.checked }))
                  }
                  className="accent-[#5B0435]"
                />
                <span>Also mirror summary as a Secret Layer reveal on this photograph</span>
              </label>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#633F34]/15">
              {element.photoStory && onRemoveStory ? (
                <button
                  type="button"
                  onClick={() => {
                    onRemoveStory();
                    onClose();
                  }}
                  className="text-xs text-[#A4524C] hover:underline cursor-pointer"
                >
                  Clear Story
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs text-[#633F34] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg hover:bg-[#49032B] cursor-pointer"
                >
                  Save Photo Story
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#633F34]">
              <span className="inline-flex items-center gap-1.5">
                {draft.privacy === 'private' ? (
                  <Lock className="w-3.5 h-3.5 text-[#5B0435]" />
                ) : (
                  <Users className="w-3.5 h-3.5 text-[#A4524C]" />
                )}
                <span>Story visibility</span>
              </span>
              <PrivacyIndicator privacy={draft.privacy} />
            </div>

            <div className="space-y-3">
              {STORY_PROMPTS.map((item) => {
                const val = draft[item.key];
                if (!val || !val.trim()) return null;
                return (
                  <div
                    key={item.key}
                    className="bg-[#F5E6D4]/75 border border-[#633F34]/15 rounded-xl p-3.5"
                  >
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A4524C]">
                      {item.question}
                    </div>
                    <p className="text-sm text-[#3B231E] mt-1 leading-relaxed whitespace-pre-wrap">
                      {val}
                    </p>
                  </div>
                );
              })}

              {draft.notes?.trim() && (
                <div className="bg-white border border-[#633F34]/20 rounded-xl p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A4524C]">
                    Margin Notes
                  </div>
                  <p className="font-handwritten text-2xl text-[#5B0435] mt-1 leading-snug whitespace-pre-wrap">
                    {draft.notes}
                  </p>
                </div>
              )}
            </div>

            {draft.audioDataUrl && (
              <div className="bg-[#F5E6D4] border border-[#633F34]/20 rounded-xl p-3.5 space-y-1.5">
                <div className="text-xs font-semibold text-[#5B0435] flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>Voice Note</span>
                </div>
                <audio controls src={draft.audioDataUrl} className="w-full h-9" />
              </div>
            )}

            {draft.extraPhotos && draft.extraPhotos.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#5B0435]">
                  More Photographs from That Moment
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {draft.extraPhotos.map((src, i) => (
                    <div key={i} className="bg-white p-1.5 pb-3 border border-[#633F34]/20 shadow-xs">
                      <img
                        src={src}
                        alt="Moment outtake"
                        referrerPolicy="no-referrer"
                        className="w-full h-32 object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

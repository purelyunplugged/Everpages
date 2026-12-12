import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  History,
  ImagePlus,
  MessageSquareWarning,
  PenTool,
  Send,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ContributionInvite,
  PendingContribution,
  ScrapbookBook,
  ScrapbookElement,
} from '../types/scrapbook';
import { STICKER_LIBRARY } from '../data/stickersAndWashi';
import { readAndOptimizeImageFile } from '../utils/storage';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface ContributionsViewProps {
  books: ScrapbookBook[];
  invites: ContributionInvite[];
  contributions: PendingContribution[];
  onToggleBookContributions: (bookId: string, enabled: boolean) => void;
  onCreateInvite: (invite: Omit<ContributionInvite, 'id' | 'createdAt' | 'inviteCode'>) => void;
  onRevokeInvite: (inviteId: string) => void;
  onSubmitDemoContribution: (
    contrib: Omit<PendingContribution, 'id' | 'submittedAt' | 'status'>
  ) => void;
  onAcceptContribution: (
    contribId: string,
    edited: { title: string; body: string; caption?: string },
    targetPageId: string
  ) => void;
  onRejectContribution: (contribId: string) => void;
  onRequestChanges: (contribId: string, feedback: string) => void;
}

export const ContributionsView: React.FC<ContributionsViewProps> = ({
  books,
  invites,
  contributions,
  onToggleBookContributions,
  onCreateInvite,
  onRevokeInvite,
  onSubmitDemoContribution,
  onAcceptContribution,
  onRejectContribution,
  onRequestChanges,
}) => {
  const [activeTab, setActiveTab] = useState<'pending' | 'invites' | 'submit-demo' | 'history'>('pending');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [feedbackForId, setFeedbackForId] = useState<string | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [targetPageByContrib, setTargetPageByContrib] = useState<Record<string, string>>({});

  // Invite creation state
  const [inviteBookId, setInviteBookId] = useState(
    books.find((b) => b.contributionsEnabled)?.id ?? books[0]?.id ?? ''
  );
  const [invitePageId, setInvitePageId] = useState<string>('');
  const [recipientName, setRecipientName] = useState('');
  const [inviteMessage, setInviteMessage] = useState(
    'I saved a spot in our collaborative memory page for your photos, quotes, drawings, and stories!'
  );
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Guest submission simulator state
  const collaborativeBooks = useMemo(
    () => books.filter((b) => b.contributionsEnabled),
    [books]
  );
  const [guestBookId, setGuestBookId] = useState(collaborativeBooks[0]?.id ?? books[0]?.id ?? '');
  const [guestName, setGuestName] = useState('');
  const [guestRelation, setGuestRelation] = useState('Family');
  const [guestType, setGuestType] = useState<PendingContribution['type']>('photo');
  const [guestTitle, setGuestTitle] = useState('');
  const [guestBody, setGuestBody] = useState('');
  const [guestPhoto, setGuestPhoto] = useState<string | undefined>(undefined);
  const [guestCaption, setGuestCaption] = useState('');
  const [guestStickerId, setGuestStickerId] = useState(STICKER_LIBRARY[0].id);
  const [guestSuccess, setGuestSuccess] = useState(false);

  // Drawing canvas ref
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const pendingList = contributions.filter((c) => c.status === 'pending');
  const historyList = contributions.filter((c) => c.status !== 'pending');

  const handleCopyInvite = (code: string) => {
    const demoUrl = `${window.location.origin}/?invite=${code}`;
    navigator.clipboard?.writeText(demoUrl).catch(() => undefined);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleCreateInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteBookId || !recipientName.trim()) return;
    onToggleBookContributions(inviteBookId, true);
    onCreateInvite({
      bookId: inviteBookId,
      pageId: invitePageId || undefined,
      recipientName: recipientName.trim(),
      message: inviteMessage.trim(),
      active: true,
    });
    setRecipientName('');
  };

  const handleGuestPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGuestPhoto(await readAndOptimizeImageFile(file, 1200));
  };

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    isDrawingRef.current = true;
    ctx.strokeStyle = '#5B0435';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !drawCanvasRef.current) return;
    const ctx = drawCanvasRef.current.getContext('2d');
    if (!ctx) return;
    const rect = drawCanvasRef.current.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const endDraw = () => {
    isDrawingRef.current = false;
  };

  const clearDrawing = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestBookId || !guestName.trim()) return;
    let drawingDataUrl: string | undefined;
    if (guestType === 'drawing' && drawCanvasRef.current) {
      drawingDataUrl = drawCanvasRef.current.toDataURL('image/png');
    }

    const book = books.find((b) => b.id === guestBookId);
    onSubmitDemoContribution({
      bookId: guestBookId,
      pageId: book?.pages[0]?.id,
      contributorName: guestName.trim(),
      relationship: guestRelation.trim() || 'Friend',
      type: guestType,
      title: guestTitle.trim() || `Shared ${guestType}`,
      body: guestBody.trim() || `Sent a ${guestType}`,
      photoSrc: guestPhoto,
      drawingDataUrl,
      stickerId: guestType === 'sticker' ? guestStickerId : undefined,
      caption: guestCaption.trim() || undefined,
    });
    setGuestName('');
    setGuestTitle('');
    setGuestBody('');
    setGuestPhoto(undefined);
    setGuestCaption('');
    clearDrawing();
    setGuestSuccess(true);
    setTimeout(() => {
      setGuestSuccess(false);
      setActiveTab('pending');
    }, 1000);
  };

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-6xl mx-auto w-full">
      <header className="pb-6 border-b border-[#633F34]/18 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#A4524C]">Collaborative Friendship & Family Pages</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            Contributions
          </h1>
          <p className="text-sm text-[#633F34] mt-2 leading-relaxed">
            Invite friends and family to suggest photos, stories, captions, quotes, drawings, or stickers. You review
            every submission before it reaches a page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#EEDCC5] p-1 rounded-xl text-xs shrink-0">
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-3 py-2 rounded-lg font-medium cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'pending' ? 'bg-[#FBF4EC] text-[#5B0435] shadow-xs' : 'text-[#633F34]'
            }`}
          >
            Pending ({pendingList.length})
          </button>
          <button
            onClick={() => setActiveTab('invites')}
            className={`px-3 py-2 rounded-lg font-medium cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'invites' ? 'bg-[#FBF4EC] text-[#5B0435] shadow-xs' : 'text-[#633F34]'
            }`}
          >
            Invites
          </button>
          <button
            onClick={() => setActiveTab('submit-demo')}
            className={`px-3 py-2 rounded-lg font-medium cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'submit-demo' ? 'bg-[#FBF4EC] text-[#5B0435] shadow-xs' : 'text-[#633F34]'
            }`}
          >
            Guest Form Demo
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-2 rounded-lg font-medium cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'history' ? 'bg-[#FBF4EC] text-[#5B0435] shadow-xs' : 'text-[#633F34]'
            }`}
          >
            History ({historyList.length})
          </button>
        </div>
      </header>

      <div className="mt-5 px-4 py-3 rounded-xl bg-[#EEDCC5]/65 border border-[#633F34]/20 text-xs text-[#633F34]">
        Local prototype demonstration: submissions and approvals run locally on your device. Cross-device sharing with
        friends requires authenticated accounts and a cloud database with server-enforced access rules.
      </div>

      {/* TAB 1: PENDING APPROVAL QUEUE */}
      {activeTab === 'pending' && (
        <div className="mt-8 space-y-6">
          {pendingList.length === 0 ? (
            <div className="stationery-card rounded-2xl p-10 text-center max-w-lg mx-auto">
              <Users className="w-9 h-9 text-[#A4524C] mx-auto mb-3 opacity-80" />
              <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">No pending submissions</h2>
              <p className="text-sm text-[#633F34] mt-1.5 mb-5">
                All incoming memories have been reviewed. Try the Guest Form Demo tab to test suggesting a drawing,
                quote, sticker, or photo.
              </p>
              <button
                onClick={() => setActiveTab('submit-demo')}
                className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg hover:bg-[#49032B] cursor-pointer"
              >
                Open Guest Form Demo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {pendingList.map((item) => {
                const book = books.find((b) => b.id === item.bookId);
                const pages = book?.pages ?? [];
                const chosenPageId = targetPageByContrib[item.id] || item.pageId || pages[0]?.id || '';
                const isEditing = editingId === item.id;
                const stickerDef = item.stickerId
                  ? STICKER_LIBRARY.find((s) => s.id === item.stickerId)
                  : undefined;

                return (
                  <article
                    key={item.id}
                    className="stationery-card rounded-2xl p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs text-[#A4524C] font-medium">
                            {item.contributorName} · {item.relationship} ·{' '}
                            <span className="capitalize">{item.type}</span> ·{' '}
                            <span className="tabular-nums">{item.submittedAt.slice(0, 10)}</span>
                          </div>
                          {isEditing ? (
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="mt-1.5 w-full px-2.5 py-1 bg-white border border-[#633F34]/30 rounded-lg font-serif-display text-lg text-[#5B0435]"
                            />
                          ) : (
                            <h2 className="font-serif-display text-xl font-semibold text-[#5B0435] mt-1">
                              {item.title}
                            </h2>
                          )}
                          <p className="text-xs text-[#633F34] mt-0.5">
                            For: <strong className="font-medium text-[#5B0435]">{book?.title ?? 'Unknown'}</strong>
                          </p>
                        </div>

                        <button
                          onClick={() => {
                            if (isEditing) setEditingId(null);
                            else {
                              setEditingId(item.id);
                              setEditTitle(item.title);
                              setEditBody(item.body);
                              setEditCaption(item.caption ?? '');
                            }
                          }}
                          className="p-2 rounded-lg hover:bg-[#EEDCC5] text-[#633F34] cursor-pointer"
                          title="Edit before accepting"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>

                      {item.photoSrc && (
                        <div className="bg-white p-2.5 pb-4 border border-[#E0AE7F]/50 paper-sheet-shadow photo-gloss-sheen max-w-xs">
                          <img
                            src={item.photoSrc}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full aspect-[4/3] object-cover"
                          />
                          {isEditing ? (
                            <input
                              type="text"
                              value={editCaption}
                              onChange={(e) => setEditCaption(e.target.value)}
                              placeholder="Photo caption..."
                              className="mt-2 w-full px-2 py-1 text-xs border border-[#633F34]/25 rounded"
                            />
                          ) : (
                            item.caption && (
                              <p className="font-handwritten text-lg text-[#5B0435] text-center mt-1.5">
                                {item.caption}
                              </p>
                            )
                          )}
                        </div>
                      )}

                      {item.drawingDataUrl && (
                        <div className="bg-white p-3 border border-[#633F34]/20 rounded-xl max-w-xs">
                          <img src={item.drawingDataUrl} alt="Guest sketch" className="w-full h-36 object-contain" />
                        </div>
                      )}

                      {stickerDef && (
                        <div className="w-20 h-20 p-2 bg-white rounded-xl border border-[#633F34]/15">
                          {stickerDef.render()}
                        </div>
                      )}

                      {isEditing ? (
                        <textarea
                          rows={3}
                          value={editBody}
                          onChange={(e) => setEditBody(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-white border border-[#633F34]/30 rounded-lg text-[#633F34]"
                        />
                      ) : (
                        <p className="text-sm text-[#633F34] leading-relaxed bg-white/75 p-3.5 rounded-xl border border-[#633F34]/12">
                          {item.body}
                        </p>
                      )}
                    </div>

                    <div className="pt-4 border-t border-[#633F34]/15 space-y-3">
                      {pages.length > 0 && (
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <label className="text-[#633F34]">Place on page:</label>
                          <select
                            value={chosenPageId}
                            onChange={(e) =>
                              setTargetPageByContrib((prev) => ({ ...prev, [item.id]: e.target.value }))
                            }
                            className="px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                          >
                            {pages.map((pg, idx) => (
                              <option key={pg.id} value={pg.id}>
                                Page {idx + 1}: {pg.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {feedbackForId === item.id && (
                        <div className="p-3 bg-white rounded-xl border border-[#633F34]/25 space-y-2 text-xs">
                          <input
                            type="text"
                            value={feedbackText}
                            onChange={(e) => setFeedbackText(e.target.value)}
                            placeholder="Write change request note for contributor..."
                            className="w-full px-2.5 py-1.5 border border-[#633F34]/20 rounded-lg"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => setFeedbackForId(null)}
                              className="text-[#633F34] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => {
                                onRequestChanges(
                                  item.id,
                                  feedbackText.trim() || 'Could you add a little more detail or date?'
                                );
                                setFeedbackForId(null);
                                setFeedbackText('');
                              }}
                              className="px-3 py-1 bg-[#633F34] text-[#FBF4EC] rounded-lg cursor-pointer"
                            >
                              Send Request
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            setFeedbackForId(feedbackForId === item.id ? null : item.id);
                            setFeedbackText('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium text-[#633F34] hover:bg-[#EEDCC5] cursor-pointer whitespace-nowrap"
                        >
                          <MessageSquareWarning className="w-3.5 h-3.5 text-[#EDA062]" />
                          <span>Request Changes</span>
                        </button>
                        <button
                          onClick={() => onRejectContribution(item.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium text-[#A4524C] hover:bg-[#A4524C]/12 cursor-pointer whitespace-nowrap"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                        <button
                          disabled={!chosenPageId}
                          onClick={() => {
                            onAcceptContribution(
                              item.id,
                              {
                                title: isEditing ? editTitle : item.title,
                                body: isEditing ? editBody : item.body,
                                caption: isEditing ? editCaption : item.caption,
                              },
                              chosenPageId
                            );
                            setEditingId(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#5B0435] text-[#FBF4EC] hover:bg-[#49032B] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5 text-[#EDA062]" />
                          <span>Accept & Place</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INVITATIONS */}
      {activeTab === 'invites' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
              Collaborative Books
            </h2>
            <div className="space-y-2.5">
              {books.map((book) => (
                <div
                  key={book.id}
                  className="p-4 stationery-card rounded-xl flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-serif-display font-semibold text-[#5B0435]">{book.title}</div>
                    <div className="text-xs text-[#633F34] mt-0.5">
                      {book.pages.length} pages · {book.collection}
                    </div>
                  </div>
                  <button
                    onClick={() => onToggleBookContributions(book.id, !book.contributionsEnabled)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      book.contributionsEnabled
                        ? 'bg-[#5B0435] text-[#FBF4EC]'
                        : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/55'
                    }`}
                  >
                    {book.contributionsEnabled ? 'Accepting Suggestions' : 'Enable'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <form
              onSubmit={handleCreateInviteSubmit}
              className="stationery-card rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-[#A4524C]" />
                <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">Invite Contributors</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1">Book</label>
                  <select
                    value={inviteBookId}
                    onChange={(e) => {
                      setInviteBookId(e.target.value);
                      setInvitePageId('');
                    }}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                  >
                    {books.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1">Specific Page</label>
                  <select
                    value={invitePageId}
                    onChange={(e) => setInvitePageId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                  >
                    <option value="">Any page in book</option>
                    {(books.find((b) => b.id === inviteBookId)?.pages ?? []).map((pg) => (
                      <option key={pg.id} value={pg.id}>
                        {pg.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">Who are you inviting?</label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g., Uncle Ben, Maya"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">Invitation Note</label>
                <textarea
                  rows={2}
                  value={inviteMessage}
                  onChange={(e) => setInviteMessage(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                />
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg hover:bg-[#49032B] cursor-pointer"
              >
                Create Invitation
              </button>
            </form>

            <div className="space-y-2.5">
              <h3 className="text-xs font-medium text-[#633F34]">Active Invitations</h3>
              {invites.map((inv) => {
                const targetBook = books.find((b) => b.id === inv.bookId);
                return (
                  <div
                    key={inv.id}
                    className="p-4 stationery-card rounded-xl flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#5B0435] truncate">{inv.recipientName}</div>
                      <div className="text-xs text-[#633F34] truncate">
                        {targetBook?.title ?? 'Book'} · Code <span className="font-typewriter">{inv.inviteCode}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleCopyInvite(inv.inviteCode)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EEDCC5] text-xs text-[#5B0435] cursor-pointer whitespace-nowrap"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedCode === inv.inviteCode ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        onClick={() => onRevokeInvite(inv.id)}
                        className="p-1.5 rounded-lg hover:bg-[#A4524C]/12 text-[#A4524C] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GUEST SUBMISSION DEMO (Supports Photo, Story, Caption, Quote, Drawing, Sticker) */}
      {activeTab === 'submit-demo' && (
        <div className="mt-8 max-w-2xl mx-auto">
          <form
            onSubmit={handleGuestSubmit}
            className="stationery-card rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <div>
              <p className="text-xs font-medium text-[#A4524C]">Contributor View Preview</p>
              <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435] mt-1">
                Suggest an Addition
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">Scrapbook</label>
                <select
                  value={guestBookId}
                  onChange={(e) => setGuestBookId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                >
                  {(collaborativeBooks.length > 0 ? collaborativeBooks : books).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">Suggestion Type</label>
                <select
                  value={guestType}
                  onChange={(e) => setGuestType(e.target.value as PendingContribution['type'])}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                >
                  <option value="photo">Photo + Story</option>
                  <option value="memory">Written Story</option>
                  <option value="caption">Caption Suggestion</option>
                  <option value="quote">Favorite Quote</option>
                  <option value="drawing">Hand-Drawn Sketch</option>
                  <option value="sticker">Decorative Sticker</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g., Maya"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">Relationship</label>
                <input
                  type="text"
                  value={guestRelation}
                  onChange={(e) => setGuestRelation(e.target.value)}
                  placeholder="e.g., Best Friend"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#633F34] mb-1">Title</label>
              <input
                type="text"
                value={guestTitle}
                onChange={(e) => setGuestTitle(e.target.value)}
                placeholder="Give your memory a title..."
                className="w-full px-3 py-2 text-sm bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
              />
            </div>

            {guestType === 'drawing' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#633F34]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <PenTool className="w-3.5 h-3.5 text-[#A4524C]" /> Sketch Pad
                  </span>
                  <button type="button" onClick={clearDrawing} className="text-[#A4524C] cursor-pointer">
                    Clear Sketch
                  </button>
                </div>
                <canvas
                  ref={drawCanvasRef}
                  width={460}
                  height={180}
                  onPointerDown={startDraw}
                  onPointerMove={moveDraw}
                  onPointerUp={endDraw}
                  onPointerLeave={endDraw}
                  className="w-full bg-white border border-[#633F34]/30 rounded-xl touch-none cursor-crosshair"
                />
              </div>
            )}

            {guestType === 'sticker' && (
              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1.5">Pick a Sticker</label>
                <div className="grid grid-cols-5 gap-2 max-h-40 overflow-y-auto p-2 bg-white border border-[#633F34]/20 rounded-xl">
                  {STICKER_LIBRARY.slice(0, 15).map((stk) => (
                    <button
                      type="button"
                      key={stk.id}
                      onClick={() => setGuestStickerId(stk.id)}
                      className={`p-1.5 rounded-lg border cursor-pointer ${
                        guestStickerId === stk.id ? 'border-[#5B0435] bg-[#EEDCC5]' : 'border-transparent'
                      }`}
                    >
                      <div className="w-10 h-10 mx-auto">{stk.render()}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#633F34] mb-1">
                {guestType === 'quote' ? 'Quote' : 'Note or Story'}
              </label>
              <textarea
                rows={3}
                value={guestBody}
                onChange={(e) => setGuestBody(e.target.value)}
                placeholder="Write a story, quote, or message..."
                className="w-full px-3 py-2 text-sm bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              />
            </div>

            {guestType === 'photo' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#633F34]">Upload Photograph</label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-xs text-[#5B0435] cursor-pointer hover:bg-[#EEDCC5]">
                    <ImagePlus className="w-3.5 h-3.5 text-[#A4524C]" />
                    <span>Choose Photo</span>
                    <input type="file" accept="image/*" onChange={handleGuestPhotoUpload} className="hidden" />
                  </label>
                </div>
                <AestheticPhotoPicker
                  selected={guestPhoto}
                  onSelect={(src) => setGuestPhoto(src)}
                  onClear={() => setGuestPhoto(undefined)}
                  buttonLabel="Choose Aesthetic Picture"
                  gridCols={4}
                  maxHeightClass="max-h-44"
                />
                {guestPhoto && (
                  <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-[#633F34]/20">
                    <img src={guestPhoto} alt="Preview" className="w-16 h-16 object-cover rounded" />
                    <input
                      type="text"
                      value={guestCaption}
                      onChange={(e) => setGuestCaption(e.target.value)}
                      placeholder="Caption..."
                      className="flex-1 px-2.5 py-1.5 text-xs border border-[#633F34]/20 rounded-lg"
                    />
                  </div>
                )}
              </div>
            )}

            {guestSuccess && (
              <div className="p-3 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-medium">
                Suggestion placed into Pending Review!
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-lg hover:bg-[#49032B] cursor-pointer"
              >
                <Send className="w-4 h-4 text-[#EDA062]" />
                <span>Send for Approval</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: CONTRIBUTION HISTORY */}
      {activeTab === 'history' && (
        <div className="mt-8 space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#633F34]">
            <History className="w-4 h-4 text-[#A4524C]" />
            <span>Visual Contribution History</span>
          </div>

          {historyList.length === 0 ? (
            <p className="text-sm text-[#633F34] stationery-card rounded-2xl p-8 text-center">
              Accepted, declined, and change-requested contributions will appear here with timestamps.
            </p>
          ) : (
            <div className="space-y-3">
              {historyList.map((item) => {
                const book = books.find((b) => b.id === item.bookId);
                return (
                  <div
                    key={item.id}
                    className="p-5 stationery-card rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-xs text-[#A4524C] tabular-nums">
                        Submitted {item.submittedAt.slice(0, 10)} by <strong>{item.contributorName}</strong> (
                        {item.relationship}) · {book?.title ?? 'Book'}
                      </div>
                      <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">{item.title}</h3>
                      <p className="text-xs text-[#633F34]">{item.body}</p>
                      {item.ownerFeedback && (
                        <p className="text-xs text-[#A4524C] italic mt-1">
                          Owner feedback: “{item.ownerFeedback}”
                        </p>
                      )}
                    </div>
                    <span
                      className={`text-xs font-semibold capitalize shrink-0 ${
                        item.status === 'accepted'
                          ? 'text-[#5B0435]'
                          : item.status === 'changes-requested'
                            ? 'text-[#633F34]'
                            : 'text-[#A4524C]'
                      }`}
                    >
                      {item.status.replace('-', ' ')}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export function buildElementsFromContribution(
  contrib: PendingContribution,
  edited: { title: string; body: string; caption?: string },
  startingZ: number
): ScrapbookElement[] {
  const elements: ScrapbookElement[] = [];
  let z = startingZ;

  if (contrib.photoSrc || contrib.drawingDataUrl) {
    elements.push({
      id: `el_contrib_photo_${Date.now()}`,
      type: 'photo',
      x: 120,
      y: 160,
      width: 310,
      height: 345,
      rotation: -2,
      zIndex: ++z,
      locked: false,
      opacity: 1,
      src: contrib.photoSrc || contrib.drawingDataUrl,
      frameStyle: contrib.drawingDataUrl ? 'instant' : 'polaroid',
      shadowIntensity: 'lifted',
      caption: edited.caption || edited.title,
      sideNote: `From ${contrib.contributorName}`,
    });
  }

  if (contrib.stickerId) {
    elements.push({
      id: `el_contrib_stk_${Date.now() + 2}`,
      type: 'sticker',
      x: 340,
      y: 260,
      width: 100,
      height: 100,
      rotation: 4,
      zIndex: ++z,
      locked: false,
      opacity: 1,
      assetId: contrib.stickerId,
    });
  }

  elements.push({
    id: `el_contrib_text_${Date.now() + 1}`,
    type: 'text',
    x: contrib.photoSrc || contrib.drawingDataUrl ? 455 : 130,
    y: 190,
    width: 260,
    height: 220,
    rotation: 1.5,
    zIndex: ++z,
    locked: false,
    opacity: 1,
    content: `${edited.title}\n\n“${edited.body}”\n— ${contrib.contributorName} (${contrib.relationship})`,
    textVariant: 'quote',
    fontFamily: 'handwritten',
    fontSize: 23,
    textColor: '#5B0435',
    textAlign: 'left',
    boxBgColor: '#F6E3CA',
    lineHeight: 1.35,
  });

  return elements;
}

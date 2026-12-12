import React, { useMemo, useState } from 'react';
import { BookOpen, Cake, ImagePlus, Lock, Plus, Trash2, Users, X } from 'lucide-react';
import { FamilyMember, ScrapbookBook } from '../types/scrapbook';
import { readAndOptimizeImageFile } from '../utils/storage';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface FamilyTreeViewProps {
  members: FamilyMember[];
  books: ScrapbookBook[];
  onSaveMembers: (members: FamilyMember[]) => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
}

export function getDaysUntilBirthday(birthdayISO?: string): number | null {
  if (!birthdayISO || birthdayISO.length < 10) return null;
  const today = new Date();
  const [, m, d] = birthdayISO.split('-').map(Number);
  if (!m || !d) return null;
  let next = new Date(today.getFullYear(), m - 1, d);
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (next < startOfToday) next = new Date(today.getFullYear() + 1, m - 1, d);
  return Math.round((next.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24));
}

export const FamilyTreeView: React.FC<FamilyTreeViewProps> = ({
  members,
  books,
  onSaveMembers,
  onOpenReader,
}) => {
  const [selectedId, setSelectedId] = useState<string>(members[0]?.id ?? '');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStory, setNewStory] = useState('');

  // Add member form
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [birthdayISO, setBirthdayISO] = useState('');
  const [bio, setBio] = useState('');
  const [photoSrc, setPhotoSrc] = useState<string | undefined>(undefined);
  const [parentId, setParentId] = useState('');
  const [linkedBookId, setLinkedBookId] = useState('');

  // Group into generational levels for clean tree visualization
  const tiers = useMemo(() => {
    const roots = members.filter((m) => m.parentIds.length === 0);
    const rootIds = new Set(roots.map((r) => r.id));
    const middle = members.filter((m) => m.parentIds.some((pid) => rootIds.has(pid)));
    const midIds = new Set(middle.map((m) => m.id));
    const younger = members.filter((m) => !rootIds.has(m.id) && !midIds.has(m.id));
    return [
      { label: 'Elder Generation', list: roots },
      { label: 'Parents, Aunts & Uncles', list: middle },
      { label: 'Current & Next Generation', list: younger },
    ].filter((t) => t.list.length > 0);
  }, [members]);

  const activeMember = members.find((m) => m.id === selectedId) ?? members[0] ?? null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoSrc(await readAndOptimizeImageFile(file, 900));
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created: FamilyMember = {
      id: `fm_${Date.now()}`,
      name: name.trim(),
      relationship: relationship.trim() || 'Family',
      birthdayISO: birthdayISO || undefined,
      bio: bio.trim(),
      photoSrc,
      importantDates: [],
      parentIds: parentId ? [parentId] : [],
      stories: [],
      linkedBookId: linkedBookId || undefined,
      privacy: 'private',
    };
    onSaveMembers([...members, created]);
    setSelectedId(created.id);
    setName('');
    setRelationship('');
    setBirthdayISO('');
    setBio('');
    setPhotoSrc(undefined);
    setParentId('');
    setShowAddModal(false);
  };

  const handleAddStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember || !newStory.trim()) return;
    onSaveMembers(
      members.map((m) =>
        m.id === activeMember.id ? { ...m, stories: [newStory.trim(), ...m.stories] } : m
      )
    );
    setNewStory('');
  };

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-7xl mx-auto w-full space-y-6">
      <header className="pb-5 border-b border-[#633F34]/15 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-[#A4524C]">
            <Lock className="w-3.5 h-3.5" />
            <span>Private by default · Optional Family Archive</span>
          </div>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            Family Memory Tree
          </h1>
          <p className="text-sm text-[#633F34]/85 mt-2">
            Connect generations, keep birthdays and heirloom stories together, and browse linked scrapbooks.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-xl hover:bg-[#49032B] cursor-pointer shrink-0 whitespace-nowrap shadow-xs"
        >
          <Plus className="w-4 h-4 text-[#EDA062]" />
          <span>Add Person</span>
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Visual Generational Tree */}
        <div className="lg:col-span-7 stationery-card rounded-2xl p-6 space-y-8 relative overflow-hidden">
          {tiers.map((tier, tierIdx) => (
            <div key={tier.label} className="space-y-3 relative z-10">
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-medium text-[#A4524C] uppercase tracking-wider">
                  {tier.label}
                </span>
                <div className="flex-1 h-px bg-[#633F34]/15" />
              </div>
              <div className="flex flex-wrap justify-center gap-4">
                {tier.list.map((person) => {
                  const active = activeMember?.id === person.id;
                  const bdayDays = getDaysUntilBirthday(person.birthdayISO);
                  return (
                    <button
                      key={person.id}
                      onClick={() => setSelectedId(person.id)}
                      className={`w-44 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#FFFDF9] border-[#5B0435] shadow-md -translate-y-0.5 ring-1 ring-[#5B0435]/15'
                          : 'bg-[#F3E2CE]/65 border-[#633F34]/20 hover:bg-[#FBF4EC]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {person.photoSrc ? (
                          <img
                            src={person.photoSrc}
                            alt={person.name}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-full object-cover border-2 border-[#EDA062]/70 shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-[#E0AE7F]/55 border border-[#633F34]/20 flex items-center justify-center text-[#5B0435] font-serif-display font-semibold shrink-0">
                            {person.name.charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-serif-display font-semibold text-sm text-[#5B0435] truncate">
                            {person.name}
                          </div>
                          <div className="text-[11px] text-[#A4524C] truncate">{person.relationship}</div>
                        </div>
                      </div>
                      {bdayDays !== null && bdayDays <= 45 && (
                        <div className="mt-2 text-[10px] text-[#5B0435] flex items-center gap-1">
                          <Cake className="w-3 h-3 text-[#EDA062]" />
                          <span>{bdayDays === 0 ? 'Birthday today!' : `Birthday in ${bdayDays}d`}</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
              {tierIdx < tiers.length - 1 && (
                <div className="flex justify-center pt-1">
                  <svg width="80" height="24" viewBox="0 0 80 24" className="text-[#A4524C]/45">
                    <path d="M40 0 V12 M12 24 C12 12, 40 12, 40 12 C40 12, 68 12, 68 24" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Person Profile & Connected Stories */}
        <aside className="lg:col-span-5 stationery-card rounded-2xl p-6 space-y-5">
          {!activeMember ? (
            <div className="text-center py-10">
              <Users className="w-8 h-8 text-[#A4524C] mx-auto mb-2" />
              <p className="font-serif-display text-lg text-[#5B0435]">Select a family member</p>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#633F34]/15">
                <div className="flex items-center gap-3.5">
                  {activeMember.photoSrc ? (
                    <div className="photo-gloss-sheen rounded-xl overflow-hidden border border-[#633F34]/25">
                      <img
                        src={activeMember.photoSrc}
                        alt={activeMember.name}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-[#E0AE7F]/45 border border-[#633F34]/20 flex items-center justify-center font-serif-display text-2xl text-[#5B0435]">
                      {activeMember.name.charAt(0)}
                    </div>
                  )}
                  <div>
                    <span className="text-xs text-[#A4524C] font-medium">
                      {activeMember.relationship} · Private Profile
                    </span>
                    <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                      {activeMember.name}
                    </h2>
                    {activeMember.birthdayISO && (
                      <p className="text-xs text-[#633F34]/80 tabular-nums mt-0.5">
                        Birthday: {activeMember.birthdayISO}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => {
                    const next = members.filter((m) => m.id !== activeMember.id);
                    onSaveMembers(next);
                    setSelectedId(next[0]?.id ?? '');
                  }}
                  className="p-1.5 rounded-lg hover:bg-[#A4524C]/15 text-[#A4524C] cursor-pointer"
                  title="Remove profile"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {activeMember.bio && <p className="text-sm text-[#633F34] leading-relaxed">{activeMember.bio}</p>}

              {activeMember.parentIds.length > 0 && (
                <div className="text-xs text-[#633F34]/85">
                  Connected from:{' '}
                  <strong className="text-[#5B0435]">
                    {activeMember.parentIds
                      .map((pid) => members.find((m) => m.id === pid)?.name)
                      .filter(Boolean)
                      .join(', ')}
                  </strong>
                </div>
              )}

              {activeMember.linkedBookId && (
                <button
                  onClick={() => onOpenReader(activeMember.linkedBookId!, 0)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEDCC5] text-xs font-medium text-[#5B0435] hover:bg-[#E0AE7F]/50 cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>Open Linked Scrapbook</span>
                </button>
              )}

              {/* Family Stories */}
              <div className="pt-3 border-t border-[#633F34]/15 space-y-3">
                <h3 className="font-serif-display text-base font-semibold text-[#5B0435]">Family Stories</h3>
                {activeMember.stories.map((st, idx) => (
                  <div key={idx} className="p-3 bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl text-xs text-[#633F34]">
                    {st}
                  </div>
                ))}
                <form onSubmit={handleAddStory} className="flex gap-2">
                  <input
                    type="text"
                    value={newStory}
                    onChange={(e) => setNewStory(e.target.value)}
                    placeholder="Add a family story or favorite memory..."
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Add Family Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-[#230916]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="stationery-card rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#633F34]/15">
              <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">Add Family Member</h2>
              <button onClick={() => setShowAddModal(false)} className="text-[#633F34] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddMember} className="space-y-3 mt-4 text-xs">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#633F34]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder="Relationship (e.g., Uncle)"
                  className="px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                />
                <input
                  type="date"
                  value={birthdayISO}
                  onChange={(e) => setBirthdayISO(e.target.value)}
                  className="px-2.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                />
              </div>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Short biography or cherished traits..."
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="px-2.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                >
                  <option value="">Parent / Elder connection</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      Child of {m.name}
                    </option>
                  ))}
                </select>
                <select
                  value={linkedBookId}
                  onChange={(e) => setLinkedBookId(e.target.value)}
                  className="px-2.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                >
                  <option value="">Link scrapbook</option>
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg cursor-pointer text-[#5B0435] hover:bg-[#F3E2CE]">
                  <ImagePlus className="w-4 h-4 text-[#A4524C]" />
                  <span>{photoSrc ? 'Photo Attached' : 'Upload Portrait'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
                {photoSrc && (
                  <>
                    <img
                      src={photoSrc}
                      alt="Member preview"
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-[#633F34]/25"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoSrc(undefined)}
                      className="text-xs text-[#A4524C] hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </>
                )}
              </div>
              <AestheticPhotoPicker
                selected={photoSrc}
                onSelect={(src) => setPhotoSrc(src)}
                onClear={() => setPhotoSrc(undefined)}
                buttonLabel="Choose Aesthetic Picture"
                gridCols={4}
                maxHeightClass="max-h-40"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-3 py-2 text-[#633F34] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] font-medium rounded-lg cursor-pointer">
                  Save to Tree
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

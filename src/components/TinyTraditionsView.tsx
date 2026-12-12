import React, { useMemo, useState } from 'react';
import {
  BookHeart,
  BookOpen,
  Calendar,
  Check,
  ChefHat,
  Clock,
  Edit3,
  Eye,
  HeartHandshake,
  ImagePlus,
  Inbox,
  Lock,
  Plus,
  Send,
  Shield,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  FamilyTradition,
  PrivacyLevel,
  ScrapbookBook,
  TraditionStoryEntry,
  TraditionSubmission,
} from '../types/scrapbook';
import { readAndOptimizeImageFile } from '../utils/storage';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface TinyTraditionsViewProps {
  traditions: FamilyTradition[];
  submissions: TraditionSubmission[];
  books: ScrapbookBook[];
  onSaveTraditions: (traditions: FamilyTradition[]) => void;
  onSaveSubmissions: (submissions: TraditionSubmission[]) => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
}

const PRESET_COLLECTIONS = [
  'Christmas Traditions',
  'Birthday Traditions',
  'Family Recipes',
  'Annual Holidays',
  'Sunday Routines',
  'Favourite Family Sayings',
  'Little Rituals with Friends',
];

const PRIVACY_LABEL: Record<PrivacyLevel, string> = {
  private: 'Private',
  shared: 'Family & Friends',
  collaborative: 'Family & Friends',
  public: 'Public',
};

export const TinyTraditionsView: React.FC<TinyTraditionsViewProps> = ({
  traditions,
  submissions,
  books,
  onSaveTraditions,
  onSaveSubmissions,
  onOpenReader,
}) => {
  const [selectedCollection, setSelectedCollection] = useState<string>('All');
  const [sharedPreview, setSharedPreview] = useState(false);
  const [showQueuePanel, setShowQueuePanel] = useState(false);

  const [viewingTraditionId, setViewingTraditionId] = useState<string | null>(null);
  const [inlineStoryAuthor, setInlineStoryAuthor] = useState('Me');
  const [inlineStoryText, setInlineStoryText] = useState('');

  // Create / Edit Tradition Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCollection, setFormCollection] = useState('Christmas Traditions');
  const [customCollection, setCustomCollection] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formFrequency, setFormFrequency] = useState('');
  const [formPeople, setFormPeople] = useState('');
  const [formConnectedBookId, setFormConnectedBookId] = useState('');
  const [formPrivacy, setFormPrivacy] = useState<PrivacyLevel>('shared');
  const [formPhotos, setFormPhotos] = useState<string[]>([]);
  const [includeRecipe, setIncludeRecipe] = useState(false);
  const [recipePrepTime, setRecipePrepTime] = useState('');
  const [recipeServes, setRecipeServes] = useState('');
  const [recipeIngredientsText, setRecipeIngredientsText] = useState('');
  const [recipeSteps, setRecipeSteps] = useState('');
  const [recipeOriginNote, setRecipeOriginNote] = useState('');

  // Contributor Submission Modal (always goes into pending queue first!)
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [subTargetTraditionId, setSubTargetTraditionId] = useState<string>('');
  const [subCollection, setSubCollection] = useState('Family Recipes');
  const [subTitle, setSubTitle] = useState('');
  const [subContributorName, setSubContributorName] = useState('');
  const [subRelationship, setSubRelationship] = useState('');
  const [subStory, setSubStory] = useState('');
  const [subRecipeNote, setSubRecipeNote] = useState('');
  const [subPhoto, setSubPhoto] = useState<string | undefined>(undefined);
  const [submitBanner, setSubmitBanner] = useState<string | null>(null);

  const pendingSubmissions = useMemo(
    () => submissions.filter((s) => s.status === 'pending'),
    [submissions]
  );

  const collectionsList = useMemo(() => {
    const custom = Array.from(
      new Set(traditions.map((t) => t.collection).filter((c) => !PRESET_COLLECTIONS.includes(c)))
    );
    return ['All', ...PRESET_COLLECTIONS, ...custom];
  }, [traditions]);

  const visibleTraditions = useMemo(() => {
    return traditions.filter((t) => {
      if (sharedPreview && t.privacy === 'private') return false;
      if (selectedCollection !== 'All' && t.collection !== selectedCollection) return false;
      return true;
    });
  }, [traditions, selectedCollection, sharedPreview]);

  const viewingTradition = useMemo(
    () => traditions.find((t) => t.id === viewingTraditionId) ?? null,
    [traditions, viewingTraditionId]
  );

  const resetTraditionForm = () => {
    setEditingId(null);
    setFormCollection(selectedCollection !== 'All' ? selectedCollection : 'Christmas Traditions');
    setCustomCollection('');
    setFormTitle('');
    setFormDescription('');
    setFormFrequency('');
    setFormPeople('');
    setFormConnectedBookId('');
    setFormPrivacy('shared');
    setFormPhotos([]);
    setIncludeRecipe(false);
    setRecipePrepTime('');
    setRecipeServes('');
    setRecipeIngredientsText('');
    setRecipeSteps('');
    setRecipeOriginNote('');
  };

  const openCreateTradition = () => {
    resetTraditionForm();
    setEditorOpen(true);
  };

  const openEditTradition = (tradition: FamilyTradition) => {
    setEditingId(tradition.id);
    if (PRESET_COLLECTIONS.includes(tradition.collection)) {
      setFormCollection(tradition.collection);
      setCustomCollection('');
    } else {
      setFormCollection('__custom__');
      setCustomCollection(tradition.collection);
    }
    setFormTitle(tradition.title);
    setFormDescription(tradition.description);
    setFormFrequency(tradition.dateOrFrequency);
    setFormPeople(tradition.peopleInvolved);
    setFormConnectedBookId(tradition.connectedBookId ?? '');
    setFormPrivacy(tradition.privacy);
    setFormPhotos([...tradition.photographs]);
    if (tradition.recipe) {
      setIncludeRecipe(true);
      setRecipePrepTime(tradition.recipe.prepTime ?? '');
      setRecipeServes(tradition.recipe.serves ?? '');
      setRecipeIngredientsText(tradition.recipe.ingredients.join('\n'));
      setRecipeSteps(tradition.recipe.steps);
      setRecipeOriginNote(tradition.recipe.originNote ?? '');
    } else {
      setIncludeRecipe(false);
      setRecipePrepTime('');
      setRecipeServes('');
      setRecipeIngredientsText('');
      setRecipeSteps('');
      setRecipeOriginNote('');
    }
    setEditorOpen(true);
  };

  const handleSaveTraditionForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const now = new Date().toISOString();
    const resolvedCollection =
      formCollection === '__custom__'
        ? customCollection.trim() || 'Our Traditions'
        : formCollection;

    const recipeObj = includeRecipe
      ? {
          prepTime: recipePrepTime.trim() || undefined,
          serves: recipeServes.trim() || undefined,
          ingredients: recipeIngredientsText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          steps: recipeSteps.trim(),
          originNote: recipeOriginNote.trim() || undefined,
        }
      : undefined;

    if (editingId) {
      onSaveTraditions(
        traditions.map((t) =>
          t.id === editingId
            ? {
                ...t,
                collection: resolvedCollection,
                title: formTitle.trim(),
                description: formDescription.trim(),
                dateOrFrequency: formFrequency.trim() || 'Whenever we gather',
                peopleInvolved: formPeople.trim() || 'Family & Friends',
                photographs: formPhotos,
                connectedBookId: formConnectedBookId || undefined,
                privacy: formPrivacy,
                recipe: recipeObj,
                updatedAt: now,
              }
            : t
        )
      );
    } else {
      const created: FamilyTradition = {
        id: `trad_${Date.now()}`,
        collection: resolvedCollection,
        title: formTitle.trim(),
        description: formDescription.trim(),
        dateOrFrequency: formFrequency.trim() || 'Every year',
        peopleInvolved: formPeople.trim() || 'Family & Friends',
        personalStories: [],
        recipe: recipeObj,
        photographs: formPhotos,
        connectedBookId: formConnectedBookId || undefined,
        privacy: formPrivacy,
        createdAt: now,
        updatedAt: now,
      };
      onSaveTraditions([created, ...traditions]);
      setViewingTraditionId(created.id);
    }
    setEditorOpen(false);
  };

  const handleDeleteTradition = (id: string) => {
    onSaveTraditions(traditions.filter((t) => t.id !== id));
    if (viewingTraditionId === id) setViewingTraditionId(null);
  };

  const handleAddInlineStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingTradition || !inlineStoryText.trim()) return;
    const now = new Date().toISOString();
    const entry: TraditionStoryEntry = {
      id: `ts_${Date.now()}`,
      author: inlineStoryAuthor.trim() || 'Me',
      text: inlineStoryText.trim(),
      addedAt: now,
    };
    onSaveTraditions(
      traditions.map((t) =>
        t.id === viewingTradition.id
          ? {
              ...t,
              personalStories: [...t.personalStories, entry],
              updatedAt: now,
            }
          : t
      )
    );
    setInlineStoryText('');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndOptimizeImageFile(file, 900);
      setFormPhotos((prev) => [...prev, dataUrl]);
    } catch {
      // ignore invalid file
    }
    e.target.value = '';
  };

  const handleSubmissionPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndOptimizeImageFile(file, 900);
      setSubPhoto(dataUrl);
    } catch {
      // ignore invalid file
    }
    e.target.value = '';
  };

  const handleSubmitContribution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subContributorName.trim() || !subStory.trim()) return;
    const targetTrad = traditions.find((t) => t.id === subTargetTraditionId);
    const created: TraditionSubmission = {
      id: `tsub_${Date.now()}`,
      traditionId: targetTrad?.id,
      targetCollection: targetTrad ? targetTrad.collection : subCollection,
      title: targetTrad ? targetTrad.title : subTitle.trim() || 'New Family Tradition',
      contributorName: subContributorName.trim(),
      relationship: subRelationship.trim() || 'Loved One',
      story: subStory.trim(),
      recipeNote: subRecipeNote.trim() || undefined,
      photoSrc: subPhoto,
      submittedAt: new Date().toISOString(),
      status: 'pending',
    };
    onSaveSubmissions([created, ...submissions]);
    setSubmitModalOpen(false);
    setSubTargetTraditionId('');
    setSubTitle('');
    setSubContributorName('');
    setSubRelationship('');
    setSubStory('');
    setSubRecipeNote('');
    setSubPhoto(undefined);
    setSubmitBanner(
      `Thank you! ${created.contributorName}'s memory is waiting in your approval queue before appearing in the archive.`
    );
  };

  const handleApproveSubmission = (sub: TraditionSubmission) => {
    const now = new Date().toISOString();
    const authorLabel = sub.relationship
      ? `${sub.contributorName} (${sub.relationship})`
      : sub.contributorName;
    const storyEntry: TraditionStoryEntry = {
      id: `ts_${Date.now()}`,
      author: authorLabel,
      text: sub.recipeNote ? `${sub.story}\n\nKitchen note: ${sub.recipeNote}` : sub.story,
      addedAt: now,
    };

    const existingTarget = sub.traditionId
      ? traditions.find((t) => t.id === sub.traditionId)
      : undefined;

    if (existingTarget) {
      onSaveTraditions(
        traditions.map((t) =>
          t.id === existingTarget.id
            ? {
                ...t,
                personalStories: [...t.personalStories, storyEntry],
                photographs: sub.photoSrc ? [...t.photographs, sub.photoSrc] : t.photographs,
                updatedAt: now,
              }
            : t
        )
      );
      setViewingTraditionId(existingTarget.id);
    } else {
      const createdTradition: FamilyTradition = {
        id: `trad_${Date.now()}`,
        collection: sub.targetCollection || 'Family Recipes',
        title: sub.title,
        description: sub.story,
        dateOrFrequency: 'Shared Family Tradition',
        peopleInvolved: authorLabel,
        personalStories: [storyEntry],
        recipe: sub.recipeNote
          ? {
              ingredients: [],
              steps: sub.recipeNote,
              originNote: `Shared by ${authorLabel}`,
            }
          : undefined,
        photographs: sub.photoSrc ? [sub.photoSrc] : [],
        privacy: 'shared',
        createdAt: now,
        updatedAt: now,
      };
      onSaveTraditions([createdTradition, ...traditions]);
      setViewingTraditionId(createdTradition.id);
    }

    onSaveSubmissions(
      submissions.map((item) => (item.id === sub.id ? { ...item, status: 'approved' } : item))
    );
  };

  const handleDeclineSubmission = (subId: string) => {
    onSaveSubmissions(
      submissions.map((item) => (item.id === subId ? { ...item, status: 'declined' } : item))
    );
  };

  return (
    <div className="flex-1 min-h-screen px-5 sm:px-8 lg:px-12 py-8 pb-24 md:pb-12 max-w-7xl mx-auto w-full">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 pb-6 border-b border-[#633F34]/18">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#A4524C] font-semibold flex items-center gap-1.5">
            <BookHeart className="w-3.5 h-3.5 text-[#EDA062]" />
            <span>Heirloom Rituals & Kitchen Notes</span>
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] tracking-tight mt-1">
            Tiny Traditions Archive
          </h1>
          <p className="font-handwritten text-2xl text-[#633F34] mt-1">
            Recipes scribbled on receipts, holiday habits, sayings everyone quotes, and the small rituals that make us who we are.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!sharedPreview && (
            <button
              type="button"
              onClick={() => setShowQueuePanel((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                pendingSubmissions.length > 0
                  ? 'bg-[#EDA062]/30 border-[#EDA062] text-[#5B0435]'
                  : 'bg-[#F3E2CE]/75 border-[#633F34]/20 text-[#633F34]'
              }`}
            >
              <Inbox className="w-3.5 h-3.5 text-[#A4524C]" />
              <span>Pending Submissions</span>
              {pendingSubmissions.length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#5B0435] text-[#FBF4EC] text-[10px] tabular-nums">
                  {pendingSubmissions.length}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setSharedPreview((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
              sharedPreview
                ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                : 'bg-[#F3E2CE]/80 text-[#633F34] border-[#633F34]/20 hover:border-[#A4524C]'
            }`}
          >
            {sharedPreview ? (
              <>
                <Eye className="w-3.5 h-3.5 text-[#EDA062]" />
                <span>Family Preview Active</span>
              </>
            ) : (
              <>
                <Shield className="w-3.5 h-3.5 text-[#A4524C]" />
                <span>Owner Archive</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSubmitModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FBF4EC] hover:bg-[#F3E2CE] border border-[#633F34]/25 text-[#5B0435] text-xs font-semibold cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#A4524C]" />
            <span>Submit as Family/Friend</span>
          </button>

          {!sharedPreview && (
            <button
              type="button"
              onClick={openCreateTradition}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-semibold cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4 text-[#EDA062]" />
              <span>Record Tradition</span>
            </button>
          )}
        </div>
      </header>

      {submitBanner && (
        <div className="mt-5 px-4 py-3 rounded-xl bg-[#EEDCC5] border border-[#A4524C]/30 flex items-center justify-between gap-3 text-xs text-[#5B0435]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#A4524C] shrink-0" />
            <span>{submitBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSubmitBanner(null)}
            className="text-[#633F34] hover:text-[#5B0435] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Owner Approval Queue Drawer */}
      {!sharedPreview && (showQueuePanel || pendingSubmissions.length > 0) && (
        <section className="mt-6 stationery-card rounded-2xl border border-[#EDA062]/65 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#633F34]/15">
            <div className="flex items-center gap-2">
              <Inbox className="w-4 h-4 text-[#5B0435]" />
              <h2 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                Family &amp; Friend Submissions Waiting for Approval ({pendingSubmissions.length})
              </h2>
            </div>
            <p className="text-[11px] text-[#633F34]/80">
              Contributions remain tucked here privately until you approve them.
            </p>
          </div>

          {pendingSubmissions.length === 0 ? (
            <p className="text-xs text-[#633F34]/75 py-4">
              No pending family stories at the moment. Anyone invited can share a story or recipe using &ldquo;Submit as Family/Friend&rdquo;.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              {pendingSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="bg-[#FBF4EC] rounded-xl border border-[#633F34]/20 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-[#EEDCC5] text-[#5B0435] font-semibold">
                        {sub.targetCollection}
                      </span>
                      <span className="text-[#A4524C] font-medium">
                        {sub.submittedAt.slice(0, 10)}
                      </span>
                    </div>
                    <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                      {sub.title}
                    </h3>
                    <p className="text-xs font-medium text-[#A4524C]">
                      From {sub.contributorName}
                      {sub.relationship ? ` · ${sub.relationship}` : ''}
                    </p>
                    <p className="text-sm text-[#633F34] leading-relaxed whitespace-pre-line">
                      {sub.story}
                    </p>
                    {sub.recipeNote && (
                      <div className="p-2.5 rounded-lg bg-[#F3E2CE]/65 border border-[#633F34]/15 text-xs text-[#633F34]">
                        <span className="font-semibold text-[#5B0435]">Recipe Note: </span>
                        {sub.recipeNote}
                      </div>
                    )}
                    {sub.photoSrc && (
                      <img
                        src={sub.photoSrc}
                        alt={sub.title}
                        className="w-full max-h-40 object-cover rounded-lg border border-[#633F34]/15"
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#633F34]/12">
                    <button
                      type="button"
                      onClick={() => handleApproveSubmission(sub)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-semibold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 text-[#EDA062]" />
                      <span>Approve &amp; Add</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeclineSubmission(sub.id)}
                      className="px-3 py-2 rounded-lg bg-[#F3E2CE] hover:bg-[#E0AE7F]/50 text-[#A4524C] text-xs font-semibold cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Collection Tabs */}
      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Tradition collections">
        {collectionsList.map((col) => {
          const active = selectedCollection === col;
          const count =
            col === 'All'
              ? traditions.filter((t) => !(sharedPreview && t.privacy === 'private')).length
              : traditions.filter(
                  (t) => t.collection === col && !(sharedPreview && t.privacy === 'private')
                ).length;
          return (
            <button
              key={col}
              type="button"
              onClick={() => setSelectedCollection(col)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-2 ${
                active
                  ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435] shadow-sm'
                  : 'bg-[#FBF4EC]/85 text-[#633F34] border-[#633F34]/20 hover:border-[#A4524C]'
              }`}
            >
              <span>{col}</span>
              <span
                className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded ${
                  active ? 'bg-[#EDA062] text-[#5B0435]' : 'bg-[#EEDCC5] text-[#633F34]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Traditions Grid */}
      {visibleTraditions.length === 0 ? (
        <div className="mt-8 stationery-card rounded-2xl border border-[#633F34]/20 p-12 text-center space-y-3">
          <UtensilsCrossed className="w-10 h-10 text-[#A4524C] mx-auto opacity-75" />
          <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
            No traditions recorded in this collection yet
          </h2>
          <p className="text-sm text-[#633F34]/80 max-w-md mx-auto">
            Preserve the family recipes, Sunday morning routines, holiday habits, and funny sayings that deserve to outlive memory.
          </p>
          {!sharedPreview && (
            <button
              type="button"
              onClick={openCreateTradition}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#EDA062]" />
              <span>Add First Tradition</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-7">
          {visibleTraditions.map((trad) => {
            const heroPhoto = trad.photographs[0];
            return (
              <article
                key={trad.id}
                onClick={() => setViewingTraditionId(trad.id)}
                className="group stationery-card rounded-2xl border border-[#633F34]/20 shadow-sm hover:shadow-md hover:border-[#A4524C]/45 transition-all overflow-hidden flex flex-col cursor-pointer"
              >
                {heroPhoto ? (
                  <div className="h-44 overflow-hidden border-b border-[#633F34]/15 bg-[#EEDCC5]">
                    <img
                      src={heroPhoto}
                      alt={trad.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  </div>
                ) : (
                  <div className="h-24 px-5 flex items-center justify-between bg-gradient-to-br from-[#F3E2CE] to-[#EEDCC5] border-b border-[#633F34]/15">
                    <span className="font-handwritten text-2xl text-[#5B0435] truncate">
                      {trad.collection}
                    </span>
                    {trad.recipe ? (
                      <ChefHat className="w-6 h-6 text-[#A4524C] shrink-0" />
                    ) : (
                      <HeartHandshake className="w-6 h-6 text-[#A4524C] shrink-0" />
                    )}
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-[#EEDCC5] text-[#5B0435] font-semibold truncate">
                        {trad.collection}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#A4524C] shrink-0">
                        {trad.privacy === 'private' && <Lock className="w-3 h-3" />}
                        <span>{PRIVACY_LABEL[trad.privacy]}</span>
                      </span>
                    </div>

                    <h3 className="font-serif-display text-xl font-semibold text-[#5B0435] leading-snug">
                      {trad.title}
                    </h3>
                    <p className="text-xs text-[#633F34]/90 line-clamp-3 leading-relaxed">
                      {trad.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#633F34]/12 space-y-1.5 text-[11px] text-[#633F34]">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#A4524C] shrink-0" />
                      <span className="truncate">{trad.dateOrFrequency}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 truncate">
                        <Users className="w-3.5 h-3.5 text-[#A4524C] shrink-0" />
                        <span className="truncate">{trad.peopleInvolved}</span>
                      </span>
                      <span className="text-[#5B0435] font-semibold shrink-0">
                        {trad.personalStories.length}{' '}
                        {trad.personalStories.length === 1 ? 'story' : 'stories'}
                        {trad.recipe ? ' · Recipe' : ''}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Tradition Detail Folio Modal */}
      {viewingTradition && (
        <div
          onClick={() => setViewingTraditionId(null)}
          className="fixed inset-0 z-50 bg-[#5B0435]/55 backdrop-blur-[3px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto stationery-card rounded-2xl border border-[#633F34]/25 shadow-2xl paper-fiber-overlay"
          >
            <div className="bg-[#5B0435] text-[#FBF4EC] px-6 py-4 flex items-center justify-between gap-3 sticky top-0 z-10 border-b border-[#EDA062]/25">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#EDA062] font-semibold">
                  {viewingTradition.collection} · {PRIVACY_LABEL[viewingTradition.privacy]}
                </p>
                <h2 className="font-serif-display text-xl sm:text-2xl font-semibold truncate">
                  {viewingTradition.title}
                </h2>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!sharedPreview && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEditTradition(viewingTradition)}
                      className="p-2 rounded-lg hover:bg-white/10 text-[#EDA062] cursor-pointer"
                      title="Edit tradition"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTradition(viewingTradition.id)}
                      className="p-2 rounded-lg hover:bg-white/10 text-[#F3E2CE] cursor-pointer"
                      title="Delete tradition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setViewingTraditionId(null)}
                  className="p-2 rounded-lg hover:bg-white/10 text-[#FBF4EC] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Meta Strip */}
              <div className="flex flex-wrap gap-3 text-xs text-[#633F34]">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEDCC5]/85 text-[#5B0435] font-medium">
                  <Calendar className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>{viewingTradition.dateOrFrequency}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEDCC5]/85 text-[#5B0435] font-medium">
                  <Users className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>{viewingTradition.peopleInvolved}</span>
                </span>
                {viewingTradition.connectedBookId && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenReader(viewingTradition.connectedBookId!, 0);
                      setViewingTraditionId(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] font-medium cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#EDA062]" />
                    <span>Open Linked Scrapbook</span>
                  </button>
                )}
              </div>

              <p className="text-sm sm:text-base text-[#633F34] leading-relaxed whitespace-pre-line">
                {viewingTradition.description}
              </p>

              {/* Photos */}
              {viewingTradition.photographs.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {viewingTradition.photographs.map((src, idx) => (
                    <div
                      key={`${viewingTradition.id}_img_${idx}`}
                      className="bg-white p-2 pb-4 rounded-lg border border-[#633F34]/15 shadow-sm"
                    >
                      <img
                        src={src}
                        alt={`${viewingTradition.title} photo ${idx + 1}`}
                        className="w-full h-52 object-cover rounded-xs"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Styled Kitchen Recipe Card */}
              {viewingTradition.recipe && (
                <section className="rounded-2xl bg-[#FFFDF8] border-2 border-[#E0AE7F] p-5 sm:p-6 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#A4524C]/25">
                    <div className="flex items-center gap-2">
                      <ChefHat className="w-5 h-5 text-[#5B0435]" />
                      <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                        Family Recipe Card
                      </h3>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-[#A4524C] font-medium">
                      {viewingTradition.recipe.prepTime && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{viewingTradition.recipe.prepTime}</span>
                        </span>
                      )}
                      {viewingTradition.recipe.serves && (
                        <span>Serves {viewingTradition.recipe.serves}</span>
                      )}
                    </div>
                  </div>

                  {viewingTradition.recipe.ingredients.length > 0 && (
                    <div>
                      <h4 className="text-[11px] uppercase tracking-[0.14em] text-[#A4524C] font-semibold mb-2">
                        Ingredients
                      </h4>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-[#633F34]">
                        {viewingTradition.recipe.ingredients.map((ing, i) => (
                          <li
                            key={i}
                            className="pb-1 border-b border-dashed border-[#633F34]/20"
                          >
                            {ing}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {viewingTradition.recipe.steps && (
                    <div>
                      <h4 className="text-[11px] uppercase tracking-[0.14em] text-[#A4524C] font-semibold mb-1.5">
                        Method &amp; Kitchen Habits
                      </h4>
                      <p className="text-sm text-[#633F34] leading-relaxed whitespace-pre-line">
                        {viewingTradition.recipe.steps}
                      </p>
                    </div>
                  )}

                  {viewingTradition.recipe.originNote && (
                    <p className="font-handwritten text-xl text-[#5B0435] pt-2 border-t border-[#633F34]/12">
                      {viewingTradition.recipe.originNote}
                    </p>
                  )}
                </section>
              )}

              {/* Multi-Author Stories */}
              <section className="space-y-3 pt-2 border-t border-[#633F34]/15">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                    Stories &amp; Voices ({viewingTradition.personalStories.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setSubTargetTraditionId(viewingTradition.id);
                      setSubCollection(viewingTradition.collection);
                      setSubTitle(viewingTradition.title);
                      setSubmitModalOpen(true);
                    }}
                    className="text-xs font-semibold text-[#A4524C] hover:text-[#5B0435] cursor-pointer"
                  >
                    + Invite a relative&rsquo;s story
                  </button>
                </div>

                {viewingTradition.personalStories.length === 0 ? (
                  <p className="text-xs text-[#633F34]/75">
                    Be the first to jot down a memory about how this tradition began.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {viewingTradition.personalStories.map((st) => (
                      <div
                        key={st.id}
                        className="p-4 rounded-xl bg-[#FBF4EC] border border-[#633F34]/15 space-y-1.5"
                      >
                        <p className="text-sm text-[#633F34] leading-relaxed whitespace-pre-line">
                          &ldquo;{st.text}&rdquo;
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-[#A4524C] font-medium">
                          <span>— {st.author}</span>
                          <span>{st.addedAt.slice(0, 10)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!sharedPreview && (
                  <form
                    onSubmit={handleAddInlineStory}
                    className="mt-3 p-3.5 rounded-xl bg-[#F3E2CE]/60 border border-[#633F34]/18 space-y-2.5"
                  >
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={inlineStoryAuthor}
                        onChange={(e) => setInlineStoryAuthor(e.target.value)}
                        placeholder="Your name..."
                        className="sm:w-40 px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
                      />
                      <input
                        type="text"
                        value={inlineStoryText}
                        onChange={(e) => setInlineStoryText(e.target.value)}
                        placeholder="Add another small memory or variation to this tradition..."
                        className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs text-[#633F34]"
                      />
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer"
                      >
                        Add Story
                      </button>
                    </div>
                  </form>
                )}
              </section>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Tradition Modal */}
      {editorOpen && (
        <div
          onClick={() => setEditorOpen(false)}
          className="fixed inset-0 z-50 bg-[#5B0435]/55 backdrop-blur-[3px] flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveTraditionForm}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto stationery-card rounded-2xl border border-[#633F34]/25 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#633F34]/15">
              <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                {editingId ? 'Edit Family Tradition' : 'Record a Tiny Tradition'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#EEDCC5] text-[#633F34] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Collection
                </label>
                <select
                  value={formCollection}
                  onChange={(e) => setFormCollection(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
                >
                  {PRESET_COLLECTIONS.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                  <option value="__custom__">+ Custom Collection...</option>
                </select>
              </div>
              {formCollection === '__custom__' ? (
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                    Custom Collection Name
                  </label>
                  <input
                    type="text"
                    value={customCollection}
                    onChange={(e) => setCustomCollection(e.target.value)}
                    placeholder="e.g. Rainy Day Rituals"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                    Privacy
                  </label>
                  <select
                    value={formPrivacy}
                    onChange={(e) => setFormPrivacy(e.target.value as PrivacyLevel)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
                  >
                    <option value="shared">Family &amp; Friends (Shared)</option>
                    <option value="private">Private (Owner Only)</option>
                    <option value="public">Public Archive</option>
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                Tradition Title *
              </label>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g. Midnight New Year's Eve Polaroid"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-sm text-[#5B0435]"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                Description &amp; Ritual Details
              </label>
              <textarea
                rows={3}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="How does this tradition happen, and what makes it special?"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#633F34]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Date or Frequency
                </label>
                <input
                  type="text"
                  value={formFrequency}
                  onChange={(e) => setFormFrequency(e.target.value)}
                  placeholder="e.g. Every first Friday of autumn"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#633F34]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  People Involved
                </label>
                <input
                  type="text"
                  value={formPeople}
                  onChange={(e) => setFormPeople(e.target.value)}
                  placeholder="e.g. Grandma, Dad & the cousins"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#633F34]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Linked Scrapbook (Optional)
                </label>
                <select
                  value={formConnectedBookId}
                  onChange={(e) => setFormConnectedBookId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
                >
                  <option value="">None linked</option>
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Photographs
                </label>
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#EEDCC5] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-xs font-semibold cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-[#A4524C]" />
                  <span>Upload Photo ({formPhotos.length})</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
            </div>

            <AestheticPhotoPicker
              selected={formPhotos}
              onSelect={(src) =>
                setFormPhotos((prev) =>
                  prev.includes(src) ? prev.filter((p) => p !== src) : [...prev, src]
                )
              }
              buttonLabel="Choose Aesthetic Picture"
              gridCols={4}
              maxHeightClass="max-h-44"
            />

            {formPhotos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formPhotos.map((src, i) => (
                  <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#633F34]/20">
                    <img src={src} alt="Uploaded" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setFormPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#5B0435] text-white flex items-center justify-center text-[10px] cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Toggle Recipe Card */}
            <div className="pt-2 border-t border-[#633F34]/15 space-y-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#5B0435] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeRecipe}
                  onChange={(e) => setIncludeRecipe(e.target.checked)}
                  className="rounded border-[#633F34]"
                />
                <ChefHat className="w-4 h-4 text-[#A4524C]" />
                <span>Include a Family Recipe Card</span>
              </label>

              {includeRecipe && (
                <div className="p-4 rounded-xl bg-[#FFFDF8] border border-[#E0AE7F] space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={recipePrepTime}
                      onChange={(e) => setRecipePrepTime(e.target.value)}
                      placeholder="Prep / bake time (e.g. 45 mins)"
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                    />
                    <input
                      type="text"
                      value={recipeServes}
                      onChange={(e) => setRecipeServes(e.target.value)}
                      placeholder="Serves (e.g. 6 people)"
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={recipeIngredientsText}
                    onChange={(e) => setRecipeIngredientsText(e.target.value)}
                    placeholder="Ingredients (one per line)..."
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                  />
                  <textarea
                    rows={3}
                    value={recipeSteps}
                    onChange={(e) => setRecipeSteps(e.target.value)}
                    placeholder="Steps & secret tips..."
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                  />
                  <input
                    type="text"
                    value={recipeOriginNote}
                    onChange={(e) => setRecipeOriginNote(e.target.value)}
                    placeholder="Origin note (e.g. Written on Grandma's flour tin)"
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#F3E2CE] text-[#633F34] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer shadow-sm"
              >
                {editingId ? 'Save Changes' : 'Save Tradition'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Family & Friend Submission Modal (Always Requires Owner Approval) */}
      {submitModalOpen && (
        <div
          onClick={() => setSubmitModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#5B0435]/55 backdrop-blur-[3px] flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitContribution}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto stationery-card rounded-2xl border border-[#633F34]/25 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#633F34]/15">
              <div>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#A4524C] font-semibold">
                  Moderated Contribution
                </p>
                <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                  Share a Tradition or Family Story
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSubmitModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#EEDCC5] text-[#633F34] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#633F34]/85 bg-[#EEDCC5]/65 px-3 py-2 rounded-xl">
              Submitted stories, photos, and recipes go straight to the owner&rsquo;s approval queue and will not appear in the archive until approved.
            </p>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                Add to Existing Tradition or Propose New
              </label>
              <select
                value={subTargetTraditionId}
                onChange={(e) => setSubTargetTraditionId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
              >
                <option value="">+ Propose a brand-new tradition</option>
                {traditions
                  .filter((t) => t.privacy !== 'private')
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.collection})
                    </option>
                  ))}
              </select>
            </div>

            {!subTargetTraditionId && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                    Collection
                  </label>
                  <select
                    value={subCollection}
                    onChange={(e) => setSubCollection(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
                  >
                    {PRESET_COLLECTIONS.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                    Tradition Title
                  </label>
                  <input
                    type="text"
                    required={!subTargetTraditionId}
                    value={subTitle}
                    onChange={(e) => setSubTitle(e.target.value)}
                    placeholder="e.g. Auntie's Gingerbread House"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  value={subContributorName}
                  onChange={(e) => setSubContributorName(e.target.value)}
                  placeholder="e.g. Uncle Ben"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Relationship
                </label>
                <input
                  type="text"
                  value={subRelationship}
                  onChange={(e) => setSubRelationship(e.target.value)}
                  placeholder="e.g. Sister, Best Friend"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#633F34]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                Your Memory or Story *
              </label>
              <textarea
                rows={4}
                required
                value={subStory}
                onChange={(e) => setSubStory(e.target.value)}
                placeholder="Write down what you remember about this tradition..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#633F34]"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                Optional Recipe Tip / Saying
              </label>
              <input
                type="text"
                value={subRecipeNote}
                onChange={(e) => setSubRecipeNote(e.target.value)}
                placeholder="e.g. Extra nutmeg if it snowed that morning"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#633F34]"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#EEDCC5] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-xs font-semibold cursor-pointer">
                <ImagePlus className="w-4 h-4 text-[#A4524C]" />
                <span>{subPhoto ? 'Photo Attached' : 'Attach Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleSubmissionPhotoUpload}
                  className="hidden"
                />
              </label>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-semibold cursor-pointer shadow-sm"
              >
                <Send className="w-3.5 h-3.5 text-[#EDA062]" />
                <span>Send for Approval</span>
              </button>
            </div>

            <AestheticPhotoPicker
              selected={subPhoto}
              onSelect={(src) => setSubPhoto(src)}
              onClear={() => setSubPhoto(undefined)}
              buttonLabel="Choose Aesthetic Picture"
              gridCols={4}
              maxHeightClass="max-h-40"
            />
          </form>
        </div>
      )}
    </div>
  );
};

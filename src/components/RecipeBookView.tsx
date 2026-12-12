import React, { useMemo, useState } from 'react';
import {
  BookHeart,
  BookOpen,
  Calendar,
  Check,
  ChefHat,
  Clock,
  Copy,
  Edit3,
  Eye,
  Flame,
  Heart,
  ImagePlus,
  ListChecks,
  Lock,
  Minus,
  Plus,
  Search,
  Shield,
  ShoppingBasket,
  Shuffle,
  Sparkles,
  Star,
  Trash2,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  FamilyRecipeProvenance,
  PrivacyLevel,
  RecipeBookEntry,
  RecipeBookState,
  RecipeCookingSession,
  RecipeDifficulty,
  RecipeIngredient,
  RecipeStep,
  ShoppingListItem,
} from '../types/scrapbook';
import { PRESET_RECIPE_CATEGORIES } from '../data/champagneAndRecipeSeed';
import { readAndOptimizeImageFile } from '../utils/storage';
import {
  RecipeCookingModeModal,
  formatRecipeQuantity,
} from './RecipeCookingModeModal';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface RecipeBookViewProps {
  state: RecipeBookState;
  ownerName: string;
  onSaveState: (next: RecipeBookState) => void;
  embeddedInReadingRoom?: boolean;
}

type CookbookTab = 'cookbook' | 'discover' | 'family' | 'shopping';

function normalizeUnitForMerge(unit: string): string {
  const u = unit.trim().toLowerCase();
  if (u === 'cups') return 'cup';
  if (u === 'tbsps' || u === 'tablespoon' || u === 'tablespoons') return 'tbsp';
  if (u === 'tsps' || u === 'teaspoon' || u === 'teaspoons') return 'tsp';
  if (u === 'cloves') return 'clove';
  if (u === 'sprigs') return 'sprig';
  if (u === 'grams' || u === 'gram') return 'g';
  if (u === 'kilograms' || u === 'kilogram') return 'kg';
  if (u === 'milliliters' || u === 'millilitres') return 'ml';
  return u;
}

export const RecipeBookView: React.FC<RecipeBookViewProps> = ({
  state,
  ownerName,
  onSaveState,
  embeddedInReadingRoom = false,
}) => {
  const [activeTab, setActiveTab] = useState<CookbookTab>('cookbook');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [guestPreview, setGuestPreview] = useState(false);

  // Open Recipe Spread & Cooking Mode
  const [openedRecipeId, setOpenedRecipeId] = useState<string | null>(null);
  const [cookingRecipeId, setCookingRecipeId] = useState<string | null>(null);
  const [spreadPortions, setSpreadPortions] = useState<number | null>(null);
  const [selectedShopIngIds, setSelectedShopIngIds] = useState<Record<string, boolean>>({});
  const [shoppingNotice, setShoppingNotice] = useState<string | null>(null);
  const [scanLightboxSrc, setScanLightboxSrc] = useState<string | null>(null);

  // Random "What Shall I Cook Today?" pick
  const [randomRecipeId, setRandomRecipeId] = useState<string | null>(null);

  // Custom Category Creator
  const [showNewCatInput, setShowNewCatInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Manual Shopping List Addition
  const [manualItemName, setManualItemName] = useState('');
  const [manualItemQty, setManualItemQty] = useState('1');
  const [manualItemUnit, setManualItemUnit] = useState('whole');

  // Create / Edit Recipe Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formCategory, setFormCategory] = useState('Dinner');
  const [formDescription, setFormDescription] = useState('');
  const [formPortions, setFormPortions] = useState(4);
  const [formPrepMins, setFormPrepMins] = useState(15);
  const [formCookMins, setFormCookMins] = useState(30);
  const [formDifficulty, setFormDifficulty] = useState<RecipeDifficulty>('Easy');
  const [formSource, setFormSource] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formPrivacy, setFormPrivacy] = useState<PrivacyLevel>('shared');
  const [formPersonalNotes, setFormPersonalNotes] = useState('');
  const [formMainPhoto, setFormMainPhoto] = useState<string | undefined>(undefined);
  const [formGallery, setFormGallery] = useState<string[]>([]);
  const [formIngredients, setFormIngredients] = useState<RecipeIngredient[]>([]);
  const [formSteps, setFormSteps] = useState<RecipeStep[]>([]);
  const [formIsFamily, setFormIsFamily] = useState(false);
  const [formFamilyBy, setFormFamilyBy] = useState('');
  const [formFamilyRel, setFormFamilyRel] = useState('');
  const [formFamilyStory, setFormFamilyStory] = useState('');
  const [formFamilyTradition, setFormFamilyTradition] = useState('');
  const [formFamilyScan, setFormFamilyScan] = useState<string | undefined>(undefined);

  const allCategories = useMemo(() => {
    const presetNames = PRESET_RECIPE_CATEGORIES.map((c) => c.name);
    const merged = Array.from(new Set([...presetNames, ...state.customCategories]));
    return merged;
  }, [state.customCategories]);

  const visibleRecipes = useMemo(() => {
    return state.recipes.filter((r) => {
      if (guestPreview && r.privacy === 'private') return false;
      return true;
    });
  }, [state.recipes, guestPreview]);

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleRecipes.filter((r) => {
      if (activeTab === 'family') {
        if (!(r.isFamilyRecipe || r.category === 'Recipes From My Family' || r.category === 'Family Recipes')) {
          return false;
        }
      } else if (selectedCategory !== 'All') {
        if (selectedCategory === 'My Absolute Favourites') {
          if (!(r.notebook.isAbsoluteFavourite || r.category === 'My Absolute Favourites')) return false;
        } else if (selectedCategory === 'Recipes From My Family') {
          if (!(r.isFamilyRecipe || r.category === 'Recipes From My Family')) return false;
        } else if (r.category !== selectedCategory) {
          return false;
        }
      }

      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.tags.some((t) => t.toLowerCase().includes(q)) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q)) ||
        (r.sourceOrAuthor ?? '').toLowerCase().includes(q)
      );
    });
  }, [visibleRecipes, activeTab, selectedCategory, searchQuery]);

  const openedRecipe = useMemo(
    () => (openedRecipeId ? visibleRecipes.find((r) => r.id === openedRecipeId) ?? null : null),
    [visibleRecipes, openedRecipeId]
  );

  const cookingRecipe = useMemo(
    () => (cookingRecipeId ? visibleRecipes.find((r) => r.id === cookingRecipeId) ?? null : null),
    [visibleRecipes, cookingRecipeId]
  );

  const activeCategoryMeta = useMemo(
    () => PRESET_RECIPE_CATEGORIES.find((c) => c.name === selectedCategory),
    [selectedCategory]
  );

  const randomSuggestion = useMemo(() => {
    if (visibleRecipes.length === 0) return null;
    return visibleRecipes.find((r) => r.id === randomRecipeId) ?? visibleRecipes[0];
  }, [visibleRecipes, randomRecipeId]);

  const favouriteRecipes = useMemo(
    () =>
      visibleRecipes.filter(
        (r) => r.notebook.isAbsoluteFavourite || (r.notebook.rating ?? 0) >= 4
      ),
    [visibleRecipes]
  );

  const recentRecipes = useMemo(
    () => [...visibleRecipes].sort((a, b) => b.dateAddedISO.localeCompare(a.dateAddedISO)),
    [visibleRecipes]
  );

  const neglectedRecipes = useMemo(
    () =>
      [...visibleRecipes].sort((a, b) =>
        (a.lastCookedISO ?? '0000-00-00').localeCompare(b.lastCookedISO ?? '0000-00-00')
      ),
    [visibleRecipes]
  );

  const openRecipeSpread = (recipe: RecipeBookEntry) => {
    setOpenedRecipeId(recipe.id);
    const activeSess = state.cookingSessions[recipe.id];
    setSpreadPortions(activeSess?.activePortions ?? recipe.portions);
    const prechecked: Record<string, boolean> = {};
    recipe.ingredients.forEach((ing) => {
      prechecked[ing.id] = true;
    });
    setSelectedShopIngIds(prechecked);
    setShoppingNotice(null);
  };

  const handleOpenEditorCreate = () => {
    setEditingId(null);
    setFormTitle('');
    setFormSubtitle('');
    setFormCategory(
      selectedCategory !== 'All' &&
        selectedCategory !== 'My Absolute Favourites'
        ? selectedCategory
        : 'Dinner'
    );
    setFormDescription('');
    setFormPortions(4);
    setFormPrepMins(15);
    setFormCookMins(30);
    setFormDifficulty('Easy');
    setFormSource('');
    setFormTags('');
    setFormPrivacy(activeTab === 'family' ? 'private' : 'shared');
    setFormPersonalNotes('');
    setFormMainPhoto(undefined);
    setFormGallery([]);
    setFormIngredients([
      { id: `ing_${Date.now()}_1`, name: '', quantity: 100, unit: 'g' },
    ]);
    setFormSteps([
      { id: `stp_${Date.now()}_1`, stepNumber: 1, instruction: '' },
    ]);
    setFormIsFamily(activeTab === 'family' || selectedCategory === 'Recipes From My Family');
    setFormFamilyBy('');
    setFormFamilyRel('');
    setFormFamilyStory('');
    setFormFamilyTradition('');
    setFormFamilyScan(undefined);
    setEditorOpen(true);
  };

  const handleOpenEditorEdit = (recipe: RecipeBookEntry) => {
    setEditingId(recipe.id);
    setFormTitle(recipe.title);
    setFormSubtitle(recipe.subtitle ?? '');
    setFormCategory(recipe.category);
    setFormDescription(recipe.description);
    setFormPortions(recipe.portions);
    setFormPrepMins(recipe.prepTimeMinutes);
    setFormCookMins(recipe.cookTimeMinutes);
    setFormDifficulty(recipe.difficulty);
    setFormSource(recipe.sourceOrAuthor ?? '');
    setFormTags(recipe.tags.join(', '));
    setFormPrivacy(recipe.privacy);
    setFormPersonalNotes(recipe.personalNotes);
    setFormMainPhoto(recipe.mainPhotoSrc);
    setFormGallery([...recipe.galleryPhotos]);
    setFormIngredients(
      recipe.ingredients.length > 0
        ? recipe.ingredients.map((i) => ({ ...i }))
        : [{ id: `ing_${Date.now()}_1`, name: '', quantity: 1, unit: 'cup' }]
    );
    setFormSteps(
      recipe.steps.length > 0
        ? recipe.steps.map((s) => ({ ...s }))
        : [{ id: `stp_${Date.now()}_1`, stepNumber: 1, instruction: '' }]
    );
    setFormIsFamily(Boolean(recipe.isFamilyRecipe));
    setFormFamilyBy(recipe.familyProvenance?.sharedBy ?? '');
    setFormFamilyRel(recipe.familyProvenance?.relationship ?? '');
    setFormFamilyStory(recipe.familyProvenance?.familyStory ?? '');
    setFormFamilyTradition(recipe.familyProvenance?.traditions ?? '');
    setFormFamilyScan(recipe.familyProvenance?.handwrittenScanSrc);
    setEditorOpen(true);
  };

  const handleSaveRecipeForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const now = new Date().toISOString();
    const cleanedIngredients = formIngredients
      .filter((i) => i.name.trim())
      .map((i) => ({
        ...i,
        name: i.name.trim(),
        quantity: Number(i.quantity) || 0,
        unit: i.unit.trim() || 'whole',
      }));
    const cleanedSteps = formSteps
      .filter((s) => s.instruction.trim())
      .map((s, idx) => ({
        ...s,
        stepNumber: idx + 1,
        instruction: s.instruction.trim(),
        timerMinutes:
          s.timerMinutes && Number(s.timerMinutes) > 0 ? Number(s.timerMinutes) : undefined,
      }));
    const parsedTags = formTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const provenance: FamilyRecipeProvenance | undefined = formIsFamily
      ? {
          sharedBy: formFamilyBy.trim() || 'Family Member',
          relationship: formFamilyRel.trim() || undefined,
          familyStory: formFamilyStory.trim() || undefined,
          traditions: formFamilyTradition.trim() || undefined,
          handwrittenScanSrc: formFamilyScan,
          privacy: formPrivacy,
        }
      : undefined;

    const resolvedCover = formMainPhoto || formGallery[0];

    if (editingId) {
      onSaveState({
        ...state,
        recipes: state.recipes.map((r) =>
          r.id === editingId
            ? {
                ...r,
                title: formTitle.trim(),
                subtitle: formSubtitle.trim() || undefined,
                category: formCategory,
                description: formDescription.trim(),
                portions: Math.max(1, Number(formPortions) || 1),
                prepTimeMinutes: Math.max(0, Number(formPrepMins) || 0),
                cookTimeMinutes: Math.max(0, Number(formCookMins) || 0),
                difficulty: formDifficulty,
                sourceOrAuthor: formSource.trim() || undefined,
                tags: parsedTags,
                privacy: formPrivacy,
                personalNotes: formPersonalNotes.trim(),
                mainPhotoSrc: resolvedCover,
                galleryPhotos: formGallery,
                ingredients: cleanedIngredients,
                steps: cleanedSteps,
                isFamilyRecipe: formIsFamily,
                familyProvenance: provenance,
                updatedAt: now,
              }
            : r
        ),
      });
    } else {
      const created: RecipeBookEntry = {
        id: `rec_${Date.now()}`,
        title: formTitle.trim(),
        subtitle: formSubtitle.trim() || undefined,
        category: formCategory,
        description: formDescription.trim(),
        portions: Math.max(1, Number(formPortions) || 1),
        prepTimeMinutes: Math.max(0, Number(formPrepMins) || 0),
        cookTimeMinutes: Math.max(0, Number(formCookMins) || 0),
        difficulty: formDifficulty,
        sourceOrAuthor: formSource.trim() || undefined,
        tags: parsedTags,
        dateAddedISO: now.slice(0, 10),
        privacy: formPrivacy,
        personalNotes: formPersonalNotes.trim(),
        mainPhotoSrc: resolvedCover,
        galleryPhotos: formGallery,
        ingredients: cleanedIngredients,
        steps: cleanedSteps,
        isFamilyRecipe: formIsFamily,
        familyProvenance: provenance,
        notebook: {
          whatIChanged: '',
          workedWell: '',
          doDifferently: '',
          madeForWhom: '',
          everyoneEnjoyed: '',
          memories: '',
          rating: 0,
          isAbsoluteFavourite: formCategory === 'My Absolute Favourites',
          definitelyMakeAgain: false,
        },
        createdAt: now,
        updatedAt: now,
      };
      onSaveState({
        ...state,
        recipes: [created, ...state.recipes],
      });
      openRecipeSpread(created);
    }

    setEditorOpen(false);
  };

  const handleDuplicateRecipe = (recipe: RecipeBookEntry) => {
    const now = new Date().toISOString();
    const copy: RecipeBookEntry = {
      ...recipe,
      id: `rec_${Date.now()}`,
      title: `${recipe.title} (Copy)`,
      dateAddedISO: now.slice(0, 10),
      ingredients: recipe.ingredients.map((i, idx) => ({
        ...i,
        id: `ing_${Date.now()}_${idx}`,
      })),
      steps: recipe.steps.map((s, idx) => ({
        ...s,
        id: `stp_${Date.now()}_${idx}`,
      })),
      createdAt: now,
      updatedAt: now,
    };
    onSaveState({
      ...state,
      recipes: [copy, ...state.recipes],
    });
    openRecipeSpread(copy);
  };

  const handleDeleteRecipe = (recipeId: string) => {
    const nextSessions = { ...state.cookingSessions };
    delete nextSessions[recipeId];
    onSaveState({
      ...state,
      recipes: state.recipes.filter((r) => r.id !== recipeId),
      cookingSessions: nextSessions,
    });
    if (openedRecipeId === recipeId) setOpenedRecipeId(null);
    if (cookingRecipeId === recipeId) setCookingRecipeId(null);
  };

  const handleUpdateNotebook = (
    recipeId: string,
    patch: Partial<RecipeBookEntry['notebook']>
  ) => {
    const now = new Date().toISOString();
    onSaveState({
      ...state,
      recipes: state.recipes.map((r) =>
        r.id === recipeId
          ? {
              ...r,
              notebook: { ...r.notebook, ...patch, updatedAt: now },
              updatedAt: now,
            }
          : r
      ),
    });
  };

  const handleAddGalleryPhotoToRecipe = async (
    recipe: RecipeBookEntry,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndOptimizeImageFile(file, 960);
      const nextGallery = [...recipe.galleryPhotos, dataUrl];
      onSaveState({
        ...state,
        recipes: state.recipes.map((r) =>
          r.id === recipe.id
            ? {
                ...r,
                mainPhotoSrc: r.mainPhotoSrc ?? dataUrl,
                galleryPhotos: nextGallery,
                updatedAt: new Date().toISOString(),
              }
            : r
        ),
      });
    } catch {
      // ignore invalid file
    }
    e.target.value = '';
  };

  const handleSaveCookingSession = (session: RecipeCookingSession) => {
    onSaveState({
      ...state,
      cookingSessions: {
        ...state.cookingSessions,
        [session.recipeId]: session,
      },
    });
  };

  const handleResetCookingSession = (recipeId: string) => {
    const rec = state.recipes.find((r) => r.id === recipeId);
    onSaveState({
      ...state,
      cookingSessions: {
        ...state.cookingSessions,
        [recipeId]: {
          recipeId,
          checkedIngredientIds: [],
          checkedStepIds: [],
          activePortions: rec?.portions ?? 4,
          manualIngredientOverrides: {},
          focusMode: false,
          focusStepIndex: 0,
          updatedAt: new Date().toISOString(),
        },
      },
    });
  };

  const handleMarkCookedToday = (recipeId: string) => {
    const today = new Date().toISOString().slice(0, 10);
    onSaveState({
      ...state,
      recipes: state.recipes.map((r) =>
        r.id === recipeId ? { ...r, lastCookedISO: today } : r
      ),
    });
  };

  const addIngredientsToShoppingList = (
    recipe: RecipeBookEntry,
    onlySelected: boolean
  ) => {
    const activePortions = spreadPortions ?? recipe.portions;
    const scale = activePortions / Math.max(1, recipe.portions || 1);
    const chosen = recipe.ingredients.filter((ing) =>
      onlySelected ? selectedShopIngIds[ing.id] : true
    );
    if (chosen.length === 0) return;

    const nextList: ShoppingListItem[] = state.shoppingList.map((item) => ({
      ...item,
      sourceRecipeTitles: [...item.sourceRecipeTitles],
    }));

    chosen.forEach((ing) => {
      const scaledQty = Number((ing.quantity * scale).toFixed(2));
      const normName = ing.name.trim().toLowerCase();
      const normUnit = normalizeUnitForMerge(ing.unit);

      // Combine ONLY when BOTH name AND unit match! Never combine incompatible units.
      const existing = nextList.find(
        (item) =>
          item.name.trim().toLowerCase() === normName &&
          normalizeUnitForMerge(item.unit) === normUnit
      );

      if (existing) {
        existing.quantity = Number((existing.quantity + scaledQty).toFixed(2));
        if (!existing.sourceRecipeTitles.includes(recipe.title)) {
          existing.sourceRecipeTitles.push(recipe.title);
        }
      } else {
        nextList.push({
          id: `sl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: ing.name,
          quantity: scaledQty,
          unit: ing.unit,
          checked: false,
          sourceRecipeTitles: [recipe.title],
        });
      }
    });

    onSaveState({ ...state, shoppingList: nextList });
    setShoppingNotice(
      `Added ${chosen.length} ingredient${chosen.length === 1 ? '' : 's'} to your Shopping List.`
    );
  };

  const handleAddManualShoppingItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualItemName.trim()) return;
    const qty = Number(manualItemQty) || 1;
    const normName = manualItemName.trim().toLowerCase();
    const normUnit = normalizeUnitForMerge(manualItemUnit);

    const nextList = state.shoppingList.map((i) => ({ ...i }));
    const existing = nextList.find(
      (item) =>
        item.name.trim().toLowerCase() === normName &&
        normalizeUnitForMerge(item.unit) === normUnit
    );
    if (existing) {
      existing.quantity = Number((existing.quantity + qty).toFixed(2));
    } else {
      nextList.push({
        id: `sl_${Date.now()}`,
        name: manualItemName.trim(),
        quantity: qty,
        unit: manualItemUnit.trim() || 'whole',
        checked: false,
        sourceRecipeTitles: ['Added manually'],
      });
    }
    onSaveState({ ...state, shoppingList: nextList });
    setManualItemName('');
    setManualItemQty('1');
  };

  const handleCreateCustomCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (!allCategories.includes(trimmed)) {
      onSaveState({
        ...state,
        customCategories: [...state.customCategories, trimmed],
      });
    }
    setSelectedCategory(trimmed);
    setNewCategoryName('');
    setShowNewCatInput(false);
  };

  const pickRandomRecipe = () => {
    if (visibleRecipes.length === 0) return;
    if (visibleRecipes.length === 1) {
      setRandomRecipeId(visibleRecipes[0].id);
      return;
    }
    const candidates = visibleRecipes.filter((r) => r.id !== randomSuggestion?.id);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    setRandomRecipeId(chosen.id);
  };

  const renderRecipeCard = (recipe: RecipeBookEntry) => {
    const sess = state.cookingSessions[recipe.id];
    const hasProgress =
      sess &&
      (sess.checkedIngredientIds.length > 0 || sess.checkedStepIds.length > 0);
    return (
      <article
        key={recipe.id}
        onClick={() => openRecipeSpread(recipe)}
        className="group rounded-2xl bg-[#FFFDF8] border border-[#633F34]/20 shadow-sm hover:shadow-md hover:border-[#A4524C]/55 transition-all overflow-hidden flex flex-col cursor-pointer"
      >
        {/* Photo or Vintage Botanical Cover Fallback */}
        <div className="relative h-48 overflow-hidden border-b border-[#633F34]/15 bg-[#EEDCC5]">
          {recipe.mainPhotoSrc ? (
            <img
              src={recipe.mainPhotoSrc}
              alt={recipe.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full paper-botanical flex flex-col items-center justify-center p-5 text-center">
              <UtensilsCrossed className="w-8 h-8 text-[#A4524C] opacity-80 mb-2" />
              <span className="font-handwritten text-2xl text-[#5B0435] line-clamp-2">
                {recipe.title}
              </span>
            </div>
          )}

          {hasProgress && (
            <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#5B0435]/92 text-[#EDA062] text-[10px] font-semibold tracking-wide shadow">
              Cooking in progress ({sess.checkedStepIds.length}/{recipe.steps.length} steps)
            </div>
          )}

          {recipe.notebook.isAbsoluteFavourite && (
            <div
              className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#5B0435]/90 text-[#EDA062] flex items-center justify-center shadow"
              title="My Absolute Favourite"
            >
              <Heart className="w-4 h-4 fill-[#EDA062]" />
            </div>
          )}
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#A4524C] font-medium">
              <span className="truncate">
                {recipe.category}
                {recipe.isFamilyRecipe ? ' · Family Recipe' : ''}
              </span>
              {recipe.privacy === 'private' && (
                <span className="inline-flex items-center gap-1 text-[#5B0435] shrink-0">
                  <Lock className="w-3 h-3" /> Private
                </span>
              )}
            </div>

            <h3 className="font-serif-display text-xl font-semibold text-[#5B0435] leading-snug">
              {recipe.title}
            </h3>

            <p className="text-xs text-[#633F34]/90 line-clamp-2 leading-relaxed">
              {recipe.description}
            </p>
          </div>

          <div className="pt-3 border-t border-[#633F34]/12 flex items-center justify-between text-[11px] text-[#633F34]">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#A4524C]" />
              <span>{recipe.prepTimeMinutes + recipe.cookTimeMinutes} mins</span>
              <span>·</span>
              <span>{recipe.portions} portions</span>
            </span>

            {recipe.notebook.rating && recipe.notebook.rating > 0 ? (
              <span className="inline-flex items-center gap-0.5 text-[#633F34]">
                <Star className="w-3.5 h-3.5 fill-[#EDA062] text-[#A4524C]" />
                <span className="tabular-nums font-semibold">{recipe.notebook.rating}/5</span>
              </span>
            ) : (
              <span className="text-[#5B0435] font-semibold">Open Recipe</span>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div
      className={
        embeddedInReadingRoom
          ? 'space-y-6'
          : 'flex-1 min-h-screen reading-room-wall px-4 sm:px-8 lg:px-12 py-8 pb-24 md:pb-12 max-w-7xl mx-auto w-full space-y-6'
      }
    >
      {/* Active Kitchen Cooking Mode Overlay */}
      {cookingRecipe && (
        <RecipeCookingModeModal
          recipe={cookingRecipe}
          session={state.cookingSessions[cookingRecipe.id]}
          onSaveSession={handleSaveCookingSession}
          onResetSession={handleResetCookingSession}
          onMarkCookedToday={handleMarkCookedToday}
          onClose={() => setCookingRecipeId(null)}
        />
      )}

      {/* Linen-Bound Cookbook Cover Header */}
      <header className="rounded-2xl border border-[#633F34]/25 overflow-hidden shadow-[0_18px_36px_-14px_rgba(61,33,27,0.28)] bg-[#FBF4EC]">
        <div className="bg-gradient-to-r from-[#5B0435] via-[#49032B] to-[#5B0435] text-[#FBF4EC] px-6 sm:px-8 py-6 border-b-2 border-[#EDA062]/55 relative">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#EDA062] font-semibold">
                {ownerName}’s Kitchen Folio · Heirloom Edition
              </p>
              <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold tracking-tight">
                The Everpages Recipe Book
              </h1>
              <p className="font-handwritten text-xl sm:text-2xl text-[#F3E2CE]">
                Flour-dusted notes, family secrets passed down, and a kitchen-ready cooking companion.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setGuestPreview((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors min-h-[42px] ${
                  guestPreview
                    ? 'bg-[#EDA062] text-[#3B171D] border-[#EDA062]'
                    : 'bg-black/20 text-[#F3E2CE] border-[#EDA062]/35 hover:border-[#EDA062]'
                }`}
              >
                {guestPreview ? <Eye className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
                <span>{guestPreview ? 'Guest View' : 'Private Kitchen'}</span>
              </button>

              {!guestPreview && (
                <button
                  type="button"
                  onClick={handleOpenEditorCreate}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EDA062] hover:bg-[#e5924f] text-[#3B171D] text-xs font-semibold cursor-pointer shadow-sm min-h-[42px]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Recipe</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Cookbook Navigation Ribbon */}
        <div className="px-5 sm:px-8 py-3.5 bg-[#F3E2CE]/65 border-b border-[#633F34]/15 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'cookbook', label: 'All Chapters', Icon: BookOpen },
                { id: 'discover', label: 'What Shall I Cook Today?', Icon: Sparkles },
                { id: 'family', label: 'Recipes From My Family', Icon: BookHeart },
                {
                  id: 'shopping',
                  label: `Shopping List (${state.shoppingList.filter((i) => !i.checked).length})`,
                  Icon: ShoppingBasket,
                },
              ] as Array<{ id: CookbookTab; label: string; Icon: React.ComponentType<{ className?: string }> }>
            ).map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors min-h-[40px] ${
                    active
                      ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435] shadow-xs'
                      : 'bg-white/85 text-[#633F34] border-[#633F34]/18 hover:border-[#A4524C]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#EDA062]' : 'text-[#A4524C]'}`} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {(activeTab === 'cookbook' || activeTab === 'family') && (
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#A4524C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes, ingredients..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#5B0435] min-h-[40px]"
              />
            </div>
          )}
        </div>
      </header>

      {/* TAB 1: COOKBOOK CHAPTERS & CATEGORY GRID */}
      {activeTab === 'cookbook' && (
        <div className="space-y-6">
          {/* Categories Scroll / Wrap Strip + Custom Category Creator */}
          <div className="stationery-card rounded-2xl border border-[#633F34]/20 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#A4524C] font-semibold">
                Cookbook Chapters ({allCategories.length})
              </span>
              {!guestPreview && (
                <button
                  type="button"
                  onClick={() => setShowNewCatInput((v) => !v)}
                  className="text-xs font-semibold text-[#5B0435] hover:underline cursor-pointer inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>Custom Category</span>
                </button>
              )}
            </div>

            {showNewCatInput && (
              <form
                onSubmit={handleCreateCustomCategory}
                className="flex flex-wrap items-center gap-2 pt-1 pb-2"
              >
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="e.g. Autumn Soups, Weekend Sourdough..."
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-white border border-[#633F34]/25 text-xs text-[#5B0435]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer"
                >
                  Add Chapter
                </button>
              </form>
            )}

            <div className="flex flex-wrap gap-1.5">
              {['All', ...allCategories].map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors min-h-[36px] ${
                      active
                        ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                        : 'bg-white text-[#633F34] border-[#633F34]/18 hover:border-[#A4524C]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Vintage Category Chapter Divider Card */}
          {selectedCategory !== 'All' && (
            <div className="rounded-2xl border border-[#633F34]/22 overflow-hidden bg-[#FFFDF8] grid grid-cols-1 md:grid-cols-12 items-stretch shadow-xs">
              {activeCategoryMeta?.photoSrc && (
                <div className="md:col-span-4 h-40 md:h-auto overflow-hidden">
                  <img
                    src={activeCategoryMeta.photoSrc}
                    alt={selectedCategory}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div
                className={`${
                  activeCategoryMeta?.photoSrc ? 'md:col-span-8' : 'md:col-span-12'
                } p-6 flex flex-col justify-center paper-parchment`}
              >
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#A4524C] font-semibold">
                  Chapter · {filteredRecipes.length}{' '}
                  {filteredRecipes.length === 1 ? 'Recipe' : 'Recipes'}
                </p>
                <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#5B0435] mt-1">
                  {selectedCategory}
                </h2>
                <p className="font-handwritten text-xl text-[#633F34] mt-1">
                  {activeCategoryMeta?.tagline ?? 'A curated personal chapter of dishes worth remembering.'}
                </p>
              </div>
            </div>
          )}

          {/* Recipe Grid */}
          {filteredRecipes.length === 0 ? (
            <div className="stationery-card rounded-2xl border border-[#633F34]/20 p-12 text-center space-y-3">
              <ChefHat className="w-10 h-10 text-[#A4524C] mx-auto opacity-75" />
              <h3 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                No recipes in this chapter yet
              </h3>
              <p className="text-xs text-[#633F34]/80 max-w-md mx-auto">
                Add a favourite dish, handwritten kitchen note, or special family recipe to fill these cream parchment pages.
              </p>
              {!guestPreview && (
                <button
                  type="button"
                  onClick={handleOpenEditorCreate}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#EDA062]" />
                  <span>Write First Recipe</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredRecipes.map(renderRecipeCard)}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WHAT SHALL I COOK TODAY? */}
      {activeTab === 'discover' && (
        <div className="space-y-7">
          {/* Random Dish Spotlight */}
          <section className="stationery-card rounded-2xl border border-[#633F34]/22 p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#A4524C] font-semibold">
                  Pulled Straight From Your Own Cookbook
                </p>
                <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#5B0435]">
                  What Shall I Cook Today?
                </h2>
              </div>
              <button
                type="button"
                onClick={pickRandomRecipe}
                disabled={visibleRecipes.length === 0}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-semibold cursor-pointer shadow-sm min-h-[44px]"
              >
                <Shuffle className="w-4 h-4 text-[#EDA062]" />
                <span>Pick a Random Recipe</span>
              </button>
            </div>

            {randomSuggestion ? (
              <div className="rounded-2xl bg-[#FFFDF8] border border-[#633F34]/20 overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
                {randomSuggestion.mainPhotoSrc && (
                  <div className="md:col-span-5 h-56 md:h-auto overflow-hidden">
                    <img
                      src={randomSuggestion.mainPhotoSrc}
                      alt={randomSuggestion.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div
                  className={`${
                    randomSuggestion.mainPhotoSrc ? 'md:col-span-7' : 'md:col-span-12'
                  } p-6 flex flex-col justify-between gap-4`}
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-[#A4524C]">
                      {randomSuggestion.category} ·{' '}
                      {randomSuggestion.prepTimeMinutes + randomSuggestion.cookTimeMinutes} mins
                    </span>
                    <h3 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                      {randomSuggestion.title}
                    </h3>
                    <p className="text-sm text-[#633F34] leading-relaxed">
                      {randomSuggestion.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openRecipeSpread(randomSuggestion)}
                      className="px-4 py-2.5 rounded-xl bg-[#EEDCC5] text-[#5B0435] text-xs font-semibold cursor-pointer min-h-[44px]"
                    >
                      Open Recipe Spread
                    </button>
                    <button
                      type="button"
                      onClick={() => setCookingRecipeId(randomSuggestion.id)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer min-h-[44px]"
                    >
                      <Flame className="w-4 h-4 text-[#EDA062]" />
                      <span>LET’S COOK</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#633F34]/80">
                Save at least one recipe to let Everpages suggest dinner from your collection.
              </p>
            )}
          </section>

          {/* Favourite, Recent, and Long-Uncooked Rows */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[
              { title: 'Favourite Recipes', items: favouriteRecipes.slice(0, 4) },
              { title: 'Recently Added', items: recentRecipes.slice(0, 4) },
              { title: 'Not Cooked in a Long Time', items: neglectedRecipes.slice(0, 4) },
            ].map((group) => (
              <section
                key={group.title}
                className="stationery-card rounded-2xl border border-[#633F34]/20 p-5 space-y-3"
              >
                <h3 className="font-serif-display text-lg font-semibold text-[#5B0435] pb-2 border-b border-[#633F34]/12">
                  {group.title}
                </h3>
                {group.items.length === 0 ? (
                  <p className="text-xs text-[#633F34]/75">No saved recipes match yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {group.items.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => openRecipeSpread(r)}
                        className="w-full text-left p-3 rounded-xl bg-white border border-[#633F34]/15 hover:border-[#A4524C] flex items-center gap-3 cursor-pointer transition-colors"
                      >
                        {r.mainPhotoSrc ? (
                          <img
                            src={r.mainPhotoSrc}
                            alt={r.title}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-lg object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-[#EEDCC5] flex items-center justify-center shrink-0">
                            <UtensilsCrossed className="w-4 h-4 text-[#A4524C]" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-serif-display text-sm font-semibold text-[#5B0435] truncate">
                            {r.title}
                          </p>
                          <p className="text-[11px] text-[#A4524C] truncate">
                            {r.lastCookedISO ? `Last cooked ${r.lastCookedISO}` : r.category}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: RECIPES FROM MY FAMILY ARCHIVE */}
      {activeTab === 'family' && (
        <div className="space-y-6">
          <div className="rounded-2xl paper-parchment border border-[#633F34]/22 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#A4524C] font-semibold">
                Passed Down With Love &amp; Memory
              </p>
              <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#5B0435]">
                RECIPES FROM MY FAMILY
              </h2>
              <p className="text-xs sm:text-sm text-[#633F34] mt-1 max-w-2xl">
                Handwritten cards, treasured stories, and family dishes kept private by default unless you choose to share them.
              </p>
            </div>
            {!guestPreview && (
              <button
                type="button"
                onClick={handleOpenEditorCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer shrink-0 min-h-[42px]"
              >
                <Plus className="w-4 h-4 text-[#EDA062]" />
                <span>Add Family Recipe</span>
              </button>
            )}
          </div>

          {filteredRecipes.length === 0 ? (
            <div className="stationery-card rounded-2xl border border-[#633F34]/20 p-10 text-center space-y-2">
              <p className="font-serif-display text-xl text-[#5B0435]">
                {guestPreview
                  ? 'Private family recipes are tucked safely away in Guest Preview.'
                  : 'No family recipes saved here yet.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredRecipes.map(renderRecipeCard)}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: INTELLIGENT SHOPPING LIST */}
      {activeTab === 'shopping' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 stationery-card rounded-2xl border border-[#633F34]/22 p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#633F34]/15">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#A4524C] font-semibold">
                  Market &amp; Pantry Checklist
                </p>
                <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                  Shopping List
                </h2>
              </div>

              {state.shoppingList.some((i) => i.checked) && (
                <button
                  type="button"
                  onClick={() =>
                    onSaveState({
                      ...state,
                      shoppingList: state.shoppingList.filter((i) => !i.checked),
                    })
                  }
                  className="px-3.5 py-2 rounded-xl bg-[#F3E2CE] text-[#5B0435] text-xs font-semibold cursor-pointer"
                >
                  Clear Checked Items
                </button>
              )}
            </div>

            {/* Add Manual Item */}
            <form
              onSubmit={handleAddManualShoppingItem}
              className="grid grid-cols-12 gap-2 items-center bg-white/80 p-3 rounded-xl border border-[#633F34]/15"
            >
              <input
                type="text"
                value={manualItemName}
                onChange={(e) => setManualItemName(e.target.value)}
                placeholder="Add pantry item manually..."
                className="col-span-12 sm:col-span-6 px-3 py-2 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs text-[#5B0435]"
              />
              <input
                type="number"
                step="0.25"
                min="0"
                value={manualItemQty}
                onChange={(e) => setManualItemQty(e.target.value)}
                aria-label="Quantity"
                className="col-span-4 sm:col-span-2 px-2.5 py-2 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs text-[#5B0435] tabular-nums"
              />
              <input
                type="text"
                value={manualItemUnit}
                onChange={(e) => setManualItemUnit(e.target.value)}
                placeholder="unit"
                className="col-span-4 sm:col-span-2 px-2.5 py-2 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs text-[#5B0435]"
              />
              <button
                type="submit"
                className="col-span-4 sm:col-span-2 py-2 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer min-h-[38px]"
              >
                Add
              </button>
            </form>

            {state.shoppingList.length === 0 ? (
              <p className="text-sm text-[#633F34]/75 py-8 text-center">
                Your shopping list is empty. Open any recipe or pick one on the right to add ingredients automatically.
              </p>
            ) : (
              <div className="space-y-2">
                {state.shoppingList.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3 flex items-center justify-between gap-3 transition-colors ${
                      item.checked
                        ? 'bg-[#EEDCC5]/65 border-[#EDA062]/60 opacity-75'
                        : 'bg-white border-[#633F34]/18'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onSaveState({
                          ...state,
                          shoppingList: state.shoppingList.map((s) =>
                            s.id === item.id ? { ...s, checked: !s.checked } : s
                          ),
                        })
                      }
                      className="flex-1 flex items-center gap-3 text-left cursor-pointer min-h-[42px]"
                    >
                      <span
                        className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 ${
                          item.checked
                            ? 'bg-[#5B0435] border-[#5B0435] text-[#EDA062]'
                            : 'border-[#633F34]/40 bg-[#FBF4EC]'
                        }`}
                      >
                        {item.checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            item.checked ? 'line-through text-[#633F34]' : 'text-[#5B0435]'
                          }`}
                        >
                          <strong className="tabular-nums">
                            {formatRecipeQuantity(item.quantity)} {item.unit}
                          </strong>{' '}
                          {item.name}
                        </p>
                        {item.sourceRecipeTitles.length > 0 && (
                          <p className="text-[11px] text-[#A4524C]">
                            From: {item.sourceRecipeTitles.join(' · ')}
                          </p>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSaveState({
                          ...state,
                          shoppingList: state.shoppingList.filter((s) => s.id !== item.id),
                        })
                      }
                      className="p-2 rounded-lg hover:bg-[#F3E2CE] text-[#A4524C] cursor-pointer"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Quick-Add From Saved Recipes */}
          <aside className="lg:col-span-4 stationery-card rounded-2xl border border-[#633F34]/22 p-5 space-y-3">
            <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
              Add All From a Recipe
            </h3>
            <p className="text-xs text-[#633F34]/80">
              Identical ingredients with matching units combine automatically; incompatible units stay safely separate.
            </p>
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {visibleRecipes.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3 rounded-xl bg-white border border-[#633F34]/15 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-xs text-[#5B0435] truncate">{rec.title}</p>
                    <p className="text-[10px] text-[#A4524C]">
                      {rec.ingredients.length} ingredients ({rec.portions} portions)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addIngredientsToShoppingList(rec, false)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-[11px] font-semibold shrink-0 cursor-pointer"
                  >
                    + Add All
                  </button>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* OPEN COOKBOOK SPREAD MODAL (Detail, Gallery, Portion Calculator, Notebook & LET'S COOK CTA) */}
      {openedRecipe && (
        <div
          onClick={() => setOpenedRecipeId(null)}
          className="fixed inset-0 z-40 bg-[#230916]/65 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#633F34]/30 shadow-2xl bg-[#FBF4EC] paper-fiber-overlay"
          >
            {/* Top Toolbar */}
            <div className="bg-[#5B0435] text-[#FBF4EC] px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10 border-b border-[#EDA062]/30">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#EDA062] font-semibold">
                  {openedRecipe.category} · Added {openedRecipe.dateAddedISO}
                  {openedRecipe.sourceOrAuthor ? ` · ${openedRecipe.sourceOrAuthor}` : ''}
                </p>
                <h2 className="font-serif-display text-xl sm:text-2xl font-semibold truncate">
                  {openedRecipe.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCookingRecipeId(openedRecipe.id)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EDA062] hover:bg-[#e5924f] text-[#3B171D] text-xs font-bold cursor-pointer shadow-sm min-h-[42px]"
                >
                  <Flame className="w-4 h-4" />
                  <span>
                    {state.cookingSessions[openedRecipe.id]?.checkedStepIds.length
                      ? 'LET’S COOK (Resume)'
                      : 'LET’S COOK'}
                  </span>
                </button>

                {!guestPreview && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleOpenEditorEdit(openedRecipe)}
                      className="p-2 rounded-lg hover:bg-white/10 text-[#F3E2CE] cursor-pointer"
                      title="Edit recipe"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateRecipe(openedRecipe)}
                      className="p-2 rounded-lg hover:bg-white/10 text-[#F3E2CE] cursor-pointer"
                      title="Duplicate recipe"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRecipe(openedRecipe.id)}
                      className="p-2 rounded-lg hover:bg-white/10 text-[#EDA062] cursor-pointer"
                      title="Delete recipe"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setOpenedRecipeId(null)}
                  className="p-2 rounded-lg hover:bg-white/10 text-[#FBF4EC] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {shoppingNotice && (
              <div className="bg-[#EEDCC5] border-b border-[#A4524C]/25 px-6 py-2.5 flex items-center justify-between text-xs text-[#5B0435]">
                <span>{shoppingNotice}</span>
                <button
                  type="button"
                  onClick={() => {
                    setOpenedRecipeId(null);
                    setActiveTab('shopping');
                  }}
                  className="underline font-semibold cursor-pointer"
                >
                  View Shopping List
                </button>
              </div>
            )}

            {/* Two-Page Physical Cookbook Spread */}
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#633F34]/18">
              {/* LEFT PAGE: Photography Gallery, Metadata, Portion Calculator & Ingredients */}
              <div className="lg:col-span-5 p-6 sm:p-8 space-y-6 bg-[#FFFDF8]">
                {openedRecipe.mainPhotoSrc ? (
                  <div className="rounded-xl overflow-hidden border border-[#633F34]/18 shadow-sm">
                    <img
                      src={openedRecipe.mainPhotoSrc}
                      alt={openedRecipe.title}
                      referrerPolicy="no-referrer"
                      className="w-full aspect-[4/3] object-cover"
                    />
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#633F34]/18 paper-botanical p-8 text-center">
                    <UtensilsCrossed className="w-8 h-8 text-[#A4524C] mx-auto mb-2 opacity-80" />
                    <p className="font-handwritten text-2xl text-[#5B0435]">
                      A kitchen favourite waiting for a finished photograph
                    </p>
                  </div>
                )}

                {/* Multi-Photo Gallery & Main Cover Chooser */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold">
                    <span>Recipe Photographs ({openedRecipe.galleryPhotos.length})</span>
                    {!guestPreview && (
                      <label className="text-[#5B0435] hover:underline cursor-pointer inline-flex items-center gap-1">
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>Add Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleAddGalleryPhotoToRecipe(openedRecipe, e)}
                        />
                      </label>
                    )}
                  </div>
                  {openedRecipe.galleryPhotos.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {openedRecipe.galleryPhotos.map((src, i) => {
                        const isMain = src === openedRecipe.mainPhotoSrc;
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() =>
                              onSaveState({
                                ...state,
                                recipes: state.recipes.map((r) =>
                                  r.id === openedRecipe.id ? { ...r, mainPhotoSrc: src } : r
                                ),
                              })
                            }
                            className={`relative w-16 h-16 rounded-lg overflow-hidden border-2 cursor-pointer ${
                              isMain ? 'border-[#5B0435]' : 'border-[#633F34]/20 opacity-80 hover:opacity-100'
                            }`}
                            title="Click to make main cover photograph"
                          >
                            <img src={src} alt={`Stage ${i + 1}`} className="w-full h-full object-cover" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Specs Strip */}
                <div className="grid grid-cols-3 gap-2 text-center bg-[#F3E2CE]/60 rounded-xl p-3 border border-[#633F34]/15">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#A4524C] font-semibold">Prep</p>
                    <p className="text-sm font-semibold text-[#5B0435] tabular-nums">
                      {openedRecipe.prepTimeMinutes}m
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#A4524C] font-semibold">Cook</p>
                    <p className="text-sm font-semibold text-[#5B0435] tabular-nums">
                      {openedRecipe.cookTimeMinutes}m
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#A4524C] font-semibold">Level</p>
                    <p className="text-xs font-semibold text-[#5B0435] mt-0.5">
                      {openedRecipe.difficulty}
                    </p>
                  </div>
                </div>

                {/* Portion Calculator + Ingredients */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#633F34]/15">
                    <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                      Ingredients
                    </h3>
                    <div className="flex items-center gap-1.5 bg-[#EEDCC5] px-2.5 py-1 rounded-lg">
                      <button
                        type="button"
                        onClick={() =>
                          setSpreadPortions((p) =>
                            Math.max(1, (p ?? openedRecipe.portions) - 1)
                          )
                        }
                        className="w-7 h-7 rounded bg-white text-[#5B0435] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-semibold text-[#5B0435] px-1.5 tabular-nums">
                        {spreadPortions ?? openedRecipe.portions} portions
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSpreadPortions((p) => (p ?? openedRecipe.portions) + 1)
                        }
                        className="w-7 h-7 rounded bg-white text-[#5B0435] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {(() => {
                    const activeP = spreadPortions ?? openedRecipe.portions;
                    const scale = activeP / Math.max(1, openedRecipe.portions || 1);
                    return (
                      <div className="space-y-1.5">
                        {openedRecipe.ingredients.map((ing) => {
                          const checkedForShop = Boolean(selectedShopIngIds[ing.id]);
                          return (
                            <label
                              key={ing.id}
                              className="flex items-center gap-2.5 py-1.5 border-b border-dashed border-[#633F34]/15 text-sm text-[#633F34] cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checkedForShop}
                                onChange={(e) =>
                                  setSelectedShopIngIds((prev) => ({
                                    ...prev,
                                    [ing.id]: e.target.checked,
                                  }))
                                }
                                className="rounded border-[#633F34]"
                              />
                              <span>
                                <strong className="text-[#5B0435] tabular-nums">
                                  {formatRecipeQuantity(ing.quantity * scale)} {ing.unit}
                                </strong>{' '}
                                {ing.name}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    );
                  })()}

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => addIngredientsToShoppingList(openedRecipe, true)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F3E2CE] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-xs font-semibold cursor-pointer"
                    >
                      <ShoppingBasket className="w-3.5 h-3.5 text-[#A4524C]" />
                      <span>Add Selected to List</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => addIngredientsToShoppingList(openedRecipe, false)}
                      className="px-3 py-2 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer"
                    >
                      Add All
                    </button>
                  </div>
                </div>
              </div>

              {/* RIGHT PAGE: Method, Family Provenance & Personal Recipe Notebook */}
              <div className="lg:col-span-7 p-6 sm:p-8 space-y-6 paper-cream">
                <p className="text-sm sm:text-base text-[#633F34] leading-relaxed">
                  {openedRecipe.description}
                </p>

                {/* Family Provenance Heirloom Card */}
                {openedRecipe.isFamilyRecipe && openedRecipe.familyProvenance && (
                  <section className="rounded-2xl paper-parchment border border-[#A4524C]/30 p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] uppercase tracking-[0.14em] text-[#A4524C] font-semibold flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5" />
                        <span>
                          Shared by {openedRecipe.familyProvenance.sharedBy}
                          {openedRecipe.familyProvenance.relationship
                            ? ` · ${openedRecipe.familyProvenance.relationship}`
                            : ''}
                        </span>
                      </span>
                    </div>
                    {openedRecipe.familyProvenance.familyStory && (
                      <p className="text-sm text-[#5B0435] leading-relaxed">
                        {openedRecipe.familyProvenance.familyStory}
                      </p>
                    )}
                    {openedRecipe.familyProvenance.traditions && (
                      <p className="font-handwritten text-xl text-[#633F34]">
                        Tradition: {openedRecipe.familyProvenance.traditions}
                      </p>
                    )}
                    {openedRecipe.familyProvenance.handwrittenScanSrc && (
                      <button
                        type="button"
                        onClick={() =>
                          setScanLightboxSrc(openedRecipe.familyProvenance!.handwrittenScanSrc!)
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B0435] underline cursor-pointer"
                      >
                        View Handwritten Recipe Scan
                      </button>
                    )}
                  </section>
                )}

                {/* Original Numbered Method Preview */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                      Cooking Instructions
                    </h3>
                    <button
                      type="button"
                      onClick={() => setCookingRecipeId(openedRecipe.id)}
                      className="text-xs font-semibold text-[#5B0435] underline cursor-pointer"
                    >
                      Open Interactive Cooking Mode →
                    </button>
                  </div>
                  <ol className="space-y-3">
                    {openedRecipe.steps.map((step) => (
                      <li
                        key={step.id}
                        className="p-3.5 rounded-xl bg-white/85 border border-[#633F34]/15 space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[#A4524C]">
                          <span>STEP {step.stepNumber}</span>
                          {step.timerMinutes && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {step.timerMinutes} min timer
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-[#3D211B] leading-relaxed">{step.instruction}</p>
                      </li>
                    ))}
                  </ol>
                </section>

                {/* Personal Recipe Notebook (Strictly Separate from Original Instructions) */}
                <section className="rounded-2xl bg-[#FFFDF8] border border-[#E0AE7F] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#633F34]/15">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-[#A4524C] font-semibold">
                        Kept Separate From Original Recipe
                      </p>
                      <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                        My Personal Recipe Notebook
                      </h3>
                    </div>

                    {/* 1-5 Star Rating */}
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const active = (openedRecipe.notebook.rating ?? 0) >= star;
                        return (
                          <button
                            key={star}
                            type="button"
                            disabled={guestPreview}
                            onClick={() => handleUpdateNotebook(openedRecipe.id, { rating: star })}
                            className="p-0.5 cursor-pointer"
                            aria-label={`Rate ${star} stars`}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                active
                                  ? 'fill-[#EDA062] text-[#A4524C]'
                                  : 'text-[#633F34]/35'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Special Ribbon Toggles */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={guestPreview}
                      onClick={() =>
                        handleUpdateNotebook(openedRecipe.id, {
                          isAbsoluteFavourite: !openedRecipe.notebook.isAbsoluteFavourite,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        openedRecipe.notebook.isAbsoluteFavourite
                          ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                          : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/20'
                      }`}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          openedRecipe.notebook.isAbsoluteFavourite ? 'fill-[#EDA062] text-[#EDA062]' : ''
                        }`}
                      />
                      <span>MY ABSOLUTE FAVOURITE</span>
                    </button>

                    <button
                      type="button"
                      disabled={guestPreview}
                      onClick={() =>
                        handleUpdateNotebook(openedRecipe.id, {
                          definitelyMakeAgain: !openedRecipe.notebook.definitelyMakeAgain,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        openedRecipe.notebook.definitelyMakeAgain
                          ? 'bg-[#EDA062] text-[#3B171D] border-[#EDA062]'
                          : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/20'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>DEFINITELY MAKE AGAIN</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {[
                      { key: 'whatIChanged' as const, label: 'What I changed' },
                      { key: 'workedWell' as const, label: 'What worked particularly well' },
                      { key: 'doDifferently' as const, label: 'What I would do differently' },
                      { key: 'madeForWhom' as const, label: 'Who I made it for' },
                      { key: 'everyoneEnjoyed' as const, label: 'Did everyone enjoy it?' },
                      { key: 'memories' as const, label: 'Special memories connected to it' },
                    ].map(({ key, label }) => (
                      <div key={key}>
                        <label className="block text-[10px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                          {label}
                        </label>
                        <textarea
                          rows={2}
                          readOnly={guestPreview}
                          value={openedRecipe.notebook[key]}
                          onChange={(e) =>
                            handleUpdateNotebook(openedRecipe.id, {
                              [key]: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/18 text-xs text-[#5B0435]"
                        />
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Handwritten Scan Lightbox */}
      {scanLightboxSrc && (
        <div
          onClick={() => setScanLightboxSrc(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div className="max-w-2xl w-full bg-white p-3 rounded-xl relative">
            <button
              type="button"
              onClick={() => setScanLightboxSrc(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-[#5B0435] text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={scanLightboxSrc}
              alt="Handwritten family recipe scan"
              className="w-full max-h-[80vh] object-contain rounded"
            />
          </div>
        </div>
      )}

      {/* ADD / EDIT RECIPE MODAL */}
      {editorOpen && (
        <div
          onClick={() => setEditorOpen(false)}
          className="fixed inset-0 z-50 bg-[#230916]/68 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-5"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveRecipeForm}
            className="w-full max-w-3xl max-h-[92vh] overflow-y-auto stationery-card rounded-2xl border border-[#633F34]/25 shadow-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#633F34]/15">
              <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                {editingId ? 'Edit Recipe' : 'Write a New Recipe'}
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
                  Recipe Title *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-sm text-[#5B0435]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Category
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
                >
                  {allCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                Short Description
              </label>
              <textarea
                rows={2}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#633F34]"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Portions
                </label>
                <input
                  type="number"
                  min={1}
                  value={formPortions}
                  onChange={(e) => setFormPortions(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Prep (mins)
                </label>
                <input
                  type="number"
                  min={0}
                  value={formPrepMins}
                  onChange={(e) => setFormPrepMins(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Cook (mins)
                </label>
                <input
                  type="number"
                  min={0}
                  value={formCookMins}
                  onChange={(e) => setFormCookMins(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Difficulty
                </label>
                <select
                  value={formDifficulty}
                  onChange={(e) => setFormDifficulty(e.target.value as RecipeDifficulty)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="A Labour of Love">A Labour of Love</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Source / Original Author
                </label>
                <input
                  type="text"
                  value={formSource}
                  onChange={(e) => setFormSource(e.target.value)}
                  placeholder="Optional..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  placeholder="autumn, comfort..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                  Privacy
                </label>
                <select
                  value={formPrivacy}
                  onChange={(e) => setFormPrivacy(e.target.value as PrivacyLevel)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs"
                >
                  <option value="shared">Shared (Family &amp; Friends)</option>
                  <option value="private">Private (Only Me)</option>
                  <option value="public">Public</option>
                </select>
              </div>
            </div>

            {/* Photos Upload */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold">
                  Recipe Photographs
                </span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEDCC5] text-[#5B0435] text-xs font-semibold cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>Upload Dish Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const dataUrl = await readAndOptimizeImageFile(file, 960);
                        setFormGallery((prev) => [...prev, dataUrl]);
                        if (!formMainPhoto) setFormMainPhoto(dataUrl);
                      } catch {
                        // ignore invalid file
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <AestheticPhotoPicker
                selected={formGallery}
                onSelect={(src) => {
                  setFormGallery((prev) =>
                    prev.includes(src) ? prev.filter((p) => p !== src) : [...prev, src]
                  );
                  if (!formMainPhoto) setFormMainPhoto(src);
                }}
                buttonLabel="Choose Aesthetic Picture"
                gridCols={4}
                maxHeightClass="max-h-44"
              />

              {formGallery.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formGallery.map((src, i) => (
                    <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#633F34]/25">
                      <img src={src} alt="Recipe upload" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => {
                          const next = formGallery.filter((_, idx) => idx !== i);
                          setFormGallery(next);
                          if (formMainPhoto === src) setFormMainPhoto(next[0]);
                        }}
                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#5B0435] text-white text-[10px] flex items-center justify-center cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Dynamic Ingredients Builder */}
            <div className="space-y-2 pt-2 border-t border-[#633F34]/15">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold">
                  Ingredients
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setFormIngredients((prev) => [
                      ...prev,
                      { id: `ing_${Date.now()}_${prev.length}`, name: '', quantity: 1, unit: 'cup' },
                    ])
                  }
                  className="text-xs font-semibold text-[#5B0435] cursor-pointer"
                >
                  + Add Ingredient
                </button>
              </div>
              <div className="space-y-2">
                {formIngredients.map((ing, idx) => (
                  <div key={ing.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      value={ing.quantity}
                      onChange={(e) =>
                        setFormIngredients((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, quantity: Number(e.target.value) } : x
                          )
                        )
                      }
                      className="col-span-3 sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                    />
                    <input
                      type="text"
                      value={ing.unit}
                      onChange={(e) =>
                        setFormIngredients((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, unit: e.target.value } : x))
                        )
                      }
                      placeholder="g / cup"
                      className="col-span-3 sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                    />
                    <input
                      type="text"
                      value={ing.name}
                      onChange={(e) =>
                        setFormIngredients((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                        )
                      }
                      placeholder="Ingredient name..."
                      className="col-span-5 sm:col-span-7 px-2.5 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFormIngredients((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="col-span-1 text-[#A4524C] cursor-pointer flex justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Dynamic Cooking Steps Builder */}
            <div className="space-y-2 pt-2 border-t border-[#633F34]/15">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold">
                  Step-by-Step Instructions
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setFormSteps((prev) => [
                      ...prev,
                      {
                        id: `stp_${Date.now()}_${prev.length}`,
                        stepNumber: prev.length + 1,
                        instruction: '',
                      },
                    ])
                  }
                  className="text-xs font-semibold text-[#5B0435] cursor-pointer"
                >
                  + Add Step
                </button>
              </div>
              <div className="space-y-2">
                {formSteps.map((step, idx) => (
                  <div key={step.id} className="grid grid-cols-12 gap-2 items-start">
                    <span className="col-span-1 pt-2 text-xs font-semibold text-[#A4524C]">
                      {idx + 1}.
                    </span>
                    <textarea
                      rows={2}
                      value={step.instruction}
                      onChange={(e) =>
                        setFormSteps((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, instruction: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Describe this step..."
                      className="col-span-8 px-2.5 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                    />
                    <input
                      type="number"
                      min="0"
                      value={step.timerMinutes ?? ''}
                      onChange={(e) =>
                        setFormSteps((prev) =>
                          prev.map((x, i) =>
                            i === idx
                              ? {
                                  ...x,
                                  timerMinutes: e.target.value ? Number(e.target.value) : undefined,
                                }
                              : x
                          )
                        )
                      }
                      placeholder="Min"
                      title="Optional step timer in minutes"
                      className="col-span-2 px-2 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setFormSteps((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-1 pt-2 text-[#A4524C] cursor-pointer flex justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Family Heirloom Provenance Section */}
            <div className="pt-2 border-t border-[#633F34]/15 space-y-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#5B0435] cursor-pointer">
                <input
                  type="checkbox"
                  checked={formIsFamily}
                  onChange={(e) => setFormIsFamily(e.target.checked)}
                  className="rounded border-[#633F34]"
                />
                <BookHeart className="w-4 h-4 text-[#A4524C]" />
                <span>Include in RECIPES FROM MY FAMILY Archive</span>
              </label>

              {formIsFamily && (
                <div className="p-4 rounded-xl bg-[#F3E2CE]/60 border border-[#633F34]/20 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={formFamilyBy}
                      onChange={(e) => setFormFamilyBy(e.target.value)}
                      placeholder="Shared by (e.g. Grandma Rose)"
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                    />
                    <input
                      type="text"
                      value={formFamilyRel}
                      onChange={(e) => setFormFamilyRel(e.target.value)}
                      placeholder="Relationship (e.g. Aunt, Father)"
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={formFamilyStory}
                    onChange={(e) => setFormFamilyStory(e.target.value)}
                    placeholder="Family story behind this dish..."
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      value={formFamilyTradition}
                      onChange={(e) => setFormFamilyTradition(e.target.value)}
                      placeholder="Special family tradition..."
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs font-semibold text-[#5B0435] cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5 text-[#A4524C]" />
                      <span>{formFamilyScan ? 'Scan Attached' : 'Upload Handwritten Scan'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            setFormFamilyScan(await readAndOptimizeImageFile(file, 1100));
                          } catch {
                            // ignore
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  <AestheticPhotoPicker
                    selected={formFamilyScan}
                    onSelect={(src) => setFormFamilyScan(src)}
                    onClear={() => setFormFamilyScan(undefined)}
                    buttonLabel="Pick Aesthetic Picture"
                    gridCols={4}
                    maxHeightClass="max-h-40"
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
                {editingId ? 'Save Recipe' : 'Save to Cookbook'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

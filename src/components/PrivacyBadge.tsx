import React from 'react';
import { Globe, Lock, Users, UserPlus } from 'lucide-react';
import { PrivacyLevel, ScrapbookBook, ScrapbookPage } from '../types/scrapbook';

export const PRIVACY_META: Record<
  PrivacyLevel,
  { label: string; description: string; colorClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  private: {
    label: 'Private',
    description: 'Only you can see this. Excluded from shared previews and public exports.',
    colorClass: 'text-[#633F34]',
    Icon: Lock,
  },
  shared: {
    label: 'Shared',
    description: 'Selected people can view non-private pages.',
    colorClass: 'text-[#A4524C]',
    Icon: Users,
  },
  collaborative: {
    label: 'Collaborative',
    description: 'Selected people can suggest memories for your approval.',
    colorClass: 'text-[#5B0435]',
    Icon: UserPlus,
  },
  public: {
    label: 'Public link',
    description: 'Accessible via a deliberately generated shareable link (private pages remain hidden).',
    colorClass: 'text-[#9B5E28]',
    Icon: Globe,
  },
};

export function PrivacyIndicator({
  privacy,
  compact = false,
}: {
  privacy: PrivacyLevel;
  compact?: boolean;
}) {
  const meta = PRIVACY_META[privacy];
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.colorClass} whitespace-nowrap`}
      title={meta.description}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {!compact && <span>{meta.label}</span>}
    </span>
  );
}

/**
 * Hard privacy boundary: Private pages NEVER appear in public links, shared previews,
 * or exports intended for other people.
 */
export function getVisiblePagesForAudience(
  book: ScrapbookBook,
  audience: 'owner' | 'shared-or-public'
): ScrapbookPage[] {
  if (audience === 'owner') return book.pages;
  if (book.privacy === 'private') return [];
  return book.pages.filter((page) => page.privacy !== 'private');
}

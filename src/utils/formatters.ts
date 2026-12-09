import { EmailThread } from '../types/inbox';

export function formatRelativeTimeUk(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return 'Щойно';
  if (diffMin < 60) return `${diffMin} хв тому`;
  if (diffHours < 24) return `${diffHours} год тому`;
  if (diffDays === 1) return 'Вчора';
  if (diffDays < 30) return `${diffDays} дн. тому`;

  return date.toLocaleDateString('uk-UA', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatDateTimeUk(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isOlderThanDays(isoDate: string, days: number): boolean {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  return diffMs > days * 24 * 60 * 60 * 1000;
}

export function sortThreadsForQueue(threads: EmailThread[]): EmailThread[] {
  return [...threads].sort((a, b) => {
    const aCompleted = a.status === 'completed' ? 1 : 0;
    const bCompleted = b.status === 'completed' ? 1 : 0;
    if (aCompleted !== bCompleted) return aCompleted - bCompleted;

    // Urgent threads always pinned at top of non-completed list
    const aUrgent = a.category === 'urgent' ? 1 : 0;
    const bUrgent = b.category === 'urgent' ? 1 : 0;
    if (aUrgent !== bUrgent) return bUrgent - aUrgent;

    // Higher priority first
    if (b.priority !== a.priority) return b.priority - a.priority;

    // Newer activity first
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

import {
  FileWarning,
  Filter,
  MailOpen,
  Pin,
  Search,
  UserX,
} from 'lucide-react';
import {
  CATEGORIES,
  EmailThread,
  OwnershipFilter,
  SidebarFilter,
  STATUS_LABELS,
  STATUS_STYLES,
  TeamMember,
  ThreadStatus,
} from '../types/inbox';
import { formatRelativeTimeUk } from '../utils/formatters';

interface ThreadQueueProps {
  threads: EmailThread[];
  totalInCategory: number;
  selectedThreadId: string | null;
  activeFilter: SidebarFilter;
  ownershipFilter: OwnershipFilter;
  statusFilter: ThreadStatus | 'all';
  searchQuery: string;
  team: TeamMember[];
  onSelectThread: (threadId: string) => void;
  onChangeOwnership: (filter: OwnershipFilter) => void;
  onChangeStatusFilter: (status: ThreadStatus | 'all') => void;
  onChangeSearch: (query: string) => void;
  onOpenSimulator: () => void;
}

export function ThreadQueue({
  threads,
  totalInCategory,
  selectedThreadId,
  activeFilter,
  ownershipFilter,
  statusFilter,
  searchQuery,
  team,
  onSelectThread,
  onChangeOwnership,
  onChangeStatusFilter,
  onChangeSearch,
  onOpenSimulator,
}: ThreadQueueProps) {
  const headerTitle =
    activeFilter === 'important' ? 'Усі важливі' : CATEGORIES[activeFilter].label;

  const getAssignee = (assigneeId: string | null): TeamMember | undefined =>
    assigneeId ? team.find((m) => m.id === assigneeId) : undefined;

  return (
    <section className="w-[390px] xl:w-[420px] shrink-0 bg-slate-50/60 border-r border-slate-200 flex flex-col h-full">
      {/* Queue Header + Search + Filters */}
      <div className="p-4 bg-white border-b border-slate-200 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {activeFilter !== 'important' && (
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${CATEGORIES[activeFilter].dotColor}`}
              />
            )}
            <h1 className="font-display font-semibold text-base text-slate-900 truncate">
              {headerTitle}
            </h1>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500 shrink-0">
            {threads.length} / {totalInCategory}
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Пошук за темою, клієнтом, об'єктом..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 transition-colors"
          />
        </div>

        {/* Ownership segmented control & status dropdown */}
        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 bg-slate-100 rounded-lg flex-1">
            {(
              [
                { id: 'all', label: 'Усі' },
                { id: 'mine', label: 'Мої' },
                { id: 'unassigned', label: 'Нічиї' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeOwnership(tab.id)}
                className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  ownershipFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={statusFilter}
              onChange={(e) =>
                onChangeStatusFilter(e.target.value as ThreadStatus | 'all')
              }
              aria-label="Фільтр за статусом"
              className="pl-7 pr-6 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="all">Усі статуси</option>
              <option value="new">Новий</option>
              <option value="in_progress">В роботі</option>
              <option value="waiting">Очікуємо відповідь</option>
              <option value="completed">Завершено</option>
            </select>
          </div>
        </div>
      </div>

      {/* Thread List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {threads.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-center mt-4">
            <MailOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-800">
              Немає ланцюжків за цими фільтрами
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Спробуйте змінити фільтр або протестуйте новий лист у симуляторі.
            </p>
            <button
              type="button"
              onClick={onOpenSimulator}
              className="mt-4 px-3.5 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Відкрити симулятор Gmail
            </button>
          </div>
        ) : (
          threads.map((thread) => {
            const cat = CATEGORIES[thread.category];
            const assignee = getAssignee(thread.assigneeId);
            const isSelected = thread.threadId === selectedThreadId;
            const isPinnedUrgent =
              activeFilter === 'important' &&
              thread.category === 'urgent' &&
              thread.status !== 'completed';

            return (
              <button
                key={thread.threadId}
                type="button"
                onClick={() => onSelectThread(thread.threadId)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer block ${
                  isSelected
                    ? 'bg-white border-blue-500 ring-1 ring-blue-500/20'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Row 1: Category color indicator, priority score, pinned/time */}
                <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${cat.dotColor}`} />
                    <span className={`font-medium truncate ${cat.textColor}`}>
                      {cat.shortLabel}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-700 shrink-0">
                      Пріоритет {thread.priority}/10
                    </span>
                    {isPinnedUrgent && (
                      <Pin
                        className="w-3 h-3 text-red-600 shrink-0"
                        aria-label="Закріплено зверху"
                      />
                    )}
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-slate-400 shrink-0">
                    {formatRelativeTimeUk(thread.updatedAt)}
                  </span>
                </div>

                {/* Row 2: Subject */}
                <div
                  className={`text-sm leading-snug mb-1 line-clamp-2 ${
                    thread.isUnread || thread.status === 'new'
                      ? 'font-semibold text-slate-900'
                      : 'font-medium text-slate-800'
                  }`}
                >
                  {thread.subject}
                </div>

                {/* Row 3: Client name & email */}
                <div className="text-xs text-slate-500 truncate mb-1.5">
                  {thread.clientName} · {thread.clientEmail}
                </div>

                {/* Row 4: 1-line AI summary */}
                <div className="text-xs text-slate-600 line-clamp-1 mb-2.5">
                  {thread.aiSummary}
                </div>

                {/* Row 5: Status, Assignee or Нічий, Rule 1 file review indicator */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded border font-medium whitespace-nowrap ${
                        STATUS_STYLES[thread.status]
                      }`}
                    >
                      {STATUS_LABELS[thread.status]}
                    </span>

                    {thread.requiresFileReview && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-amber-200 bg-amber-50 text-amber-800 font-medium whitespace-nowrap">
                        <FileWarning className="w-3 h-3 shrink-0" />
                        <span>Потрібен перегляд файлів</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {assignee ? (
                      <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium whitespace-nowrap">
                        <span
                          className={`w-4 h-4 rounded text-[9px] font-bold flex items-center justify-center ${assignee.avatarColor}`}
                        >
                          {assignee.initials}
                        </span>
                        <span>{assignee.name}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-500 font-medium whitespace-nowrap">
                        <UserX className="w-3.5 h-3.5 text-slate-400" />
                        <span>Нічий</span>
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}

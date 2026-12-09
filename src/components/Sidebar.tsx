import {
  Building2,
  Inbox,
  Lock,
  Settings,
  Users,
  Zap,
} from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_ORDER,
  CategoryId,
  EmailThread,
  SidebarFilter,
  TeamMember,
} from '../types/inbox';

interface SidebarProps {
  threads: EmailThread[];
  activeFilter: SidebarFilter;
  activeView: 'inbox' | 'admin';
  currentUser: TeamMember;
  team: TeamMember[];
  mailbox: string;
  onSelectFilter: (filter: SidebarFilter) => void;
  onOpenAdmin: () => void;
  onOpenSimulator: () => void;
  onSwitchUser: (userId: string) => void;
}

export function Sidebar({
  threads,
  activeFilter,
  activeView,
  currentUser,
  team,
  mailbox,
  onSelectFilter,
  onOpenAdmin,
  onOpenSimulator,
  onSwitchUser,
}: SidebarProps) {
  const getCategoryNewCount = (categoryId: CategoryId): number => {
    return threads.filter(
      (t) => t.category === categoryId && (t.status === 'new' || t.isUnread)
    ).length;
  };

  const importantNewCount = threads.filter(
    (t) => t.category !== 'spam' && (t.status === 'new' || t.isUnread)
  ).length;

  const mainCategories = CATEGORY_ORDER.filter((id) => id !== 'spam');

  return (
    <aside className="w-[264px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full select-none">
      {/* Brand header */}
      <div className="px-4 py-4 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-sm text-slate-900 truncate">
              БудМонтаж AI
            </div>
            <div className="text-[11px] font-mono text-slate-500 truncate">
              {mailbox}
            </div>
          </div>
        </div>
      </div>

      {/* Primary Simulator CTA */}
      <div className="p-3 border-b border-slate-100">
        <button
          type="button"
          onClick={onOpenSimulator}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Zap className="w-4 h-4 shrink-0" />
          <span>⚡ Симулятор Gmail</span>
        </button>
      </div>

      {/* Category Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        <button
          type="button"
          onClick={() => onSelectFilter('important')}
          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeView === 'inbox' && activeFilter === 'important'
              ? 'bg-slate-900 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Inbox className="w-4 h-4 shrink-0" />
            <span className="truncate">Усі важливі</span>
          </span>
          {importantNewCount > 0 && (
            <span
              className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded ${
                activeView === 'inbox' && activeFilter === 'important'
                  ? 'bg-slate-700 text-white'
                  : 'bg-slate-200/80 text-slate-700'
              }`}
            >
              {importantNewCount}
            </span>
          )}
        </button>

        <div className="pt-3 pb-1 px-2.5 text-[11px] font-medium text-slate-400">
          Категорії листів
        </div>

        {mainCategories.map((catId) => {
          const meta = CATEGORIES[catId];
          const count = getCategoryNewCount(catId);
          const totalInCat = threads.filter((t) => t.category === catId).length;
          const isActive = activeView === 'inbox' && activeFilter === catId;

          return (
            <button
              key={catId}
              type="button"
              onClick={() => onSelectFilter(catId)}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-100 text-slate-900 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dotColor}`} />
                <span className="truncate">{meta.label}</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums shrink-0 flex items-center gap-1">
                {count > 0 ? (
                  <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold">
                    {count}
                  </span>
                ) : (
                  <span className="text-slate-400">{totalInCat}</span>
                )}
              </span>
            </button>
          );
        })}

        {/* Spam separated */}
        <div className="my-2 border-t border-slate-100 pt-2">
          {(() => {
            const spamMeta = CATEGORIES.spam;
            const spamCount = threads.filter((t) => t.category === 'spam').length;
            const isSpamActive = activeView === 'inbox' && activeFilter === 'spam';
            return (
              <button
                type="button"
                onClick={() => onSelectFilter('spam')}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isSpamActive
                    ? 'bg-slate-100 text-slate-900 font-semibold'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${spamMeta.dotColor}`} />
                  <span className="truncate">{spamMeta.label}</span>
                </span>
                <span className="font-mono text-[11px] tabular-nums text-slate-400 shrink-0">
                  {spamCount}
                </span>
              </button>
            );
          })()}
        </div>

        {/* Admin Settings Navigation */}
        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onOpenAdmin}
            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeView === 'admin'
                ? 'bg-slate-900 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Settings className="w-4 h-4 shrink-0" />
              <span className="truncate">Налаштування (Адмін)</span>
            </span>
            {currentUser.role !== 'admin' && (
              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
          </button>
        </div>
      </nav>

      {/* Quick Team User Switcher */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/70">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 mb-2">
          <Users className="w-3.5 h-3.5" />
          <span>Поточний користувач</span>
        </div>
        <div className="space-y-1">
          {team.map((member) => {
            const isSelected = member.id === currentUser.id;
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => onSwitchUser(member.id)}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white border border-slate-200 text-slate-900 font-semibold shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center shrink-0 ${member.avatarColor}`}
                  >
                    {member.initials}
                  </span>
                  <span className="truncate">{member.name}</span>
                </span>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {member.role === 'admin' ? 'Адмін' : 'Менеджер'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

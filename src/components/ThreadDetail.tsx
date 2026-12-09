import { useState } from 'react';
import {
  ArrowUpRight,
  Eye,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileWarning,
  Forward,
  Inbox,
  Layers,
  Loader2,
  MessageSquarePlus,
  Minimize2,
  Paperclip,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  Attachment,
  CATEGORIES,
  EmailThread,
  STATUS_LABELS,
  TeamMember,
  ThreadStatus,
} from '../types/inbox';
import { formatDateTimeUk } from '../utils/formatters';

interface ThreadDetailProps {
  thread: EmailThread | null;
  currentUser: TeamMember;
  team: TeamMember[];
  isRegeneratingDraft: boolean;
  onTakeInWork: (threadId: string) => void;
  onReassign: (threadId: string, userId: string | null) => void;
  onChangeStatus: (threadId: string, status: ThreadStatus) => void;
  onAddNote: (threadId: string, text: string) => void;
  onUpdateDraft: (threadId: string, draft: string) => void;
  onRegenerateDraft: (
    threadId: string,
    mode: 'shorter' | 'formal' | 'regenerate'
  ) => void;
  onSendDraft: (threadId: string) => void;
  onPreviewAttachment: (attachment: Attachment) => void;
}

export function ThreadDetail({
  thread,
  currentUser,
  team,
  isRegeneratingDraft,
  onTakeInWork,
  onReassign,
  onChangeStatus,
  onAddNote,
  onUpdateDraft,
  onRegenerateDraft,
  onSendDraft,
  onPreviewAttachment,
}: ThreadDetailProps) {
  const [noteInput, setNoteInput] = useState('');

  if (!thread) {
    return (
      <main className="flex-1 bg-white flex items-center justify-center p-8">
        <div className="text-center max-w-sm">
          <Inbox className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="font-display font-semibold text-base text-slate-900">
            Оберіть ланцюжок зі списку
          </h2>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            Натисніть на будь-який лист у черзі зліва, щоб переглянути історію листування, вкладення, внутрішні нотатки та згенеровану ШІ-чернетку.
          </p>
        </div>
      </main>
    );
  }

  const cat = CATEGORIES[thread.category];
  const assignee = thread.assigneeId
    ? team.find((m) => m.id === thread.assigneeId)
    : undefined;

  // Simulated presence: show when another colleague is viewing
  const viewingUser = (() => {
    if (thread.viewingByUserId && thread.viewingByUserId !== currentUser.id) {
      return team.find((m) => m.id === thread.viewingByUserId);
    }
    // If current user is Oleg, simulate Olena viewing THR-2037 so presence badge can always be seen
    if (currentUser.id === 'oleg' && thread.threadId === 'THR-2037') {
      return team.find((m) => m.id === 'olena');
    }
    return undefined;
  })();

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed) return;
    onAddNote(thread.threadId, trimmed);
    setNoteInput('');
  };

  const getAttachmentIcon = (filename: string, mimeType: string) => {
    const lower = filename.toLowerCase();
    if (lower.endsWith('.dwg') || lower.endsWith('.dxf')) {
      return <Layers className="w-4 h-4 text-cyan-700" />;
    }
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      return <FileSpreadsheet className="w-4 h-4 text-emerald-700" />;
    }
    if (
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg') ||
      lower.endsWith('.png') ||
      mimeType.startsWith('image/')
    ) {
      return <FileImage className="w-4 h-4 text-blue-700" />;
    }
    return <FileText className="w-4 h-4 text-rose-700" />;
  };

  return (
    <main className="flex-1 bg-white flex flex-col h-full min-w-0">
      {/* Top Team Collaboration Bar */}
      <div className="px-6 py-3 border-b border-slate-200 bg-white flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          {!assignee ? (
            <button
              type="button"
              onClick={() => onTakeInWork(thread.threadId)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Взяти в роботу</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
              <span
                className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center shrink-0 ${assignee.avatarColor}`}
              >
                {assignee.initials}
              </span>
              <span className="text-xs font-medium text-slate-800 whitespace-nowrap">
                {assignee.name}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                |
              </span>
              <select
                value={assignee.id}
                onChange={(e) =>
                  onReassign(
                    thread.threadId,
                    e.target.value === '__unassigned__' ? null : e.target.value
                  )
                }
                aria-label="Перепризначити відповідального"
                className="text-xs text-slate-600 bg-transparent focus:outline-none cursor-pointer"
              >
                {team.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.role === 'admin' ? 'Адмін' : 'Менеджер'})
                  </option>
                ))}
                <option value="__unassigned__">Зняти призначення (Нічий)</option>
              </select>
            </div>
          )}

          {/* Status Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-500 whitespace-nowrap">Статус:</span>
            <select
              value={thread.status}
              onChange={(e) =>
                onChangeStatus(thread.threadId, e.target.value as ThreadStatus)
              }
              aria-label="Статус ланцюжка"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {(Object.keys(STATUS_LABELS) as ThreadStatus[]).map((statusKey) => (
                <option key={statusKey} value={statusKey}>
                  {STATUS_LABELS[statusKey]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Presence indicator */}
        {viewingUser && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200 text-xs font-medium text-blue-800 whitespace-nowrap">
            <span>👀 {viewingUser.name} зараз переглядає цю картку</span>
          </div>
        )}
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
        {/* Thread Header */}
        <header className="space-y-2 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${cat.dotColor}`} />
            <span className={`font-semibold ${cat.textColor}`}>{cat.label}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono text-slate-500 tabular-nums">
              {thread.threadId}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono font-medium tabular-nums text-slate-700">
              Пріоритет {thread.priority}/10
            </span>
          </div>

          <h2 className="font-display font-bold text-lg text-slate-900 leading-snug">
            {thread.subject}
          </h2>

          <div className="text-xs text-slate-600 flex items-center gap-2 flex-wrap">
            <span className="font-medium text-slate-900">{thread.clientName}</span>
            <span className="font-mono text-slate-500">&lt;{thread.clientEmail}&gt;</span>
          </div>

          {/* Rule notifications if triggered */}
          {(thread.requiresFileReview || thread.lastRuleBadge) && (
            <div className="pt-2 flex flex-wrap gap-2">
              {thread.requiresFileReview && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <FileWarning className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span>
                    <strong>Потрібен перегляд файлів:</strong> короткий лист із вкладеною документацією — чернетка підтверджує отримання файлів.
                  </span>
                </div>
              )}
              {thread.lastRuleBadge && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                  <span>{thread.lastRuleBadge}</span>
                </div>
              )}
            </div>
          )}
        </header>

        {/* Message History */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-xs uppercase tracking-wider text-slate-400">
              Історія листування ({thread.messages.length})
            </h3>
          </div>

          <div className="space-y-3">
            {thread.messages.map((msg) => {
              const isInbound = msg.direction === 'inbound';
              const isForwarded = msg.direction === 'forwarded';

              return (
                <article
                  key={msg.id}
                  className={`rounded-xl border p-4 ${
                    isInbound
                      ? 'bg-white border-slate-200'
                      : isForwarded
                        ? 'bg-amber-50/40 border-amber-200'
                        : 'bg-blue-50/45 border-blue-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
                    <div className="flex items-center gap-2 text-xs min-w-0">
                      {isInbound ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                          <Inbox className="w-3.5 h-3.5 text-slate-500" />
                          <span>Вхідний</span>
                        </span>
                      ) : isForwarded ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-900">
                          <Forward className="w-3.5 h-3.5 text-amber-700" />
                          <span>Переслано третій особі</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-blue-900">
                          <ArrowUpRight className="w-3.5 h-3.5 text-blue-700" />
                          <span>Вихідна відповідь</span>
                        </span>
                      )}

                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-medium text-slate-800 truncate">
                        {msg.fromName}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 truncate">
                        &lt;{msg.fromEmail}&gt;
                      </span>

                      {isForwarded && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">
                            →
                          </span>
                          <span className="font-mono text-[11px] font-medium text-amber-900">
                            Кому: {msg.toEmail}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                      {msg.channel === 'gmail_app' && (
                        <span className="font-sans px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                          Gmail App (телефон)
                        </span>
                      )}
                      <span>{formatDateTimeUk(msg.timestamp)}</span>
                    </div>
                  </div>

                  <div className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    {msg.body}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Attachments Block */}
        {thread.attachments.length > 0 && (
          <section className="space-y-2.5">
            <h3 className="font-display font-semibold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Paperclip className="w-3.5 h-3.5" />
              <span>Вкладені файли ({thread.attachments.length})</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {thread.attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                      {getAttachmentIcon(att.filename, att.mimeType)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 truncate">
                        {att.filename}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-500">
                        {att.size}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPreviewAttachment(att)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-xs font-medium text-slate-700 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Переглянути</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Internal Team Notes (Yellow block, internal only) */}
        <section className="rounded-xl bg-amber-50/80 border border-amber-200/90 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-semibold text-xs text-amber-950">
              Внутрішні нотатки команди (не видно клієнту)
            </h3>
            <span className="font-mono text-[11px] tabular-nums text-amber-800">
              {thread.notes.length} нот.
            </span>
          </div>

          {thread.notes.length > 0 && (
            <div className="space-y-2">
              {thread.notes.map((note) => (
                <div
                  key={note.id}
                  className="bg-white/85 border border-amber-200/70 rounded-lg px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold text-slate-900">
                      {note.authorName}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500">
                      {formatDateTimeUk(note.timestamp)}
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">{note.text}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleNoteSubmit} className="flex gap-2">
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder={`Додати внутрішню нотатку як ${currentUser.name}...`}
              className="flex-1 px-3 py-2 text-xs bg-white border border-amber-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={!noteInput.trim()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-900 hover:bg-amber-950 disabled:opacity-40 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>Додати</span>
            </button>
          </form>
        </section>

        {/* AI Draft Editor (Manual Send Only) */}
        <section className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <h3 className="font-display font-semibold text-sm text-slate-900">
                ШІ-чернетка відповіді клієнту
              </h3>
              <span className="text-[11px] text-slate-500">
                (відправка лише вручну)
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={isRegeneratingDraft}
                onClick={() => onRegenerateDraft(thread.threadId, 'shorter')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 disabled:opacity-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Зробити коротше</span>
              </button>
              <button
                type="button"
                disabled={isRegeneratingDraft}
                onClick={() => onRegenerateDraft(thread.threadId, 'formal')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 disabled:opacity-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Офіційніше</span>
              </button>
              <button
                type="button"
                disabled={isRegeneratingDraft}
                onClick={() => onRegenerateDraft(thread.threadId, 'regenerate')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 disabled:opacity-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isRegeneratingDraft ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Перегенерувати</span>
              </button>
            </div>
          </div>

          <textarea
            rows={7}
            value={thread.aiDraft}
            onChange={(e) => onUpdateDraft(thread.threadId, e.target.value)}
            placeholder="Напишіть відповідь або натисніть «Перегенерувати» для створення тексту через Gemini API..."
            className="w-full p-3.5 text-sm leading-relaxed bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 resize-y"
          />

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="text-[11px] text-slate-500">
              Якщо у тексті є запитання («?»), статус автоматично зміниться на «Очікуємо відповідь».
            </span>
            <button
              type="button"
              disabled={!thread.aiDraft.trim() || isRegeneratingDraft}
              onClick={() => onSendDraft(thread.threadId)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Відправити клієнту</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

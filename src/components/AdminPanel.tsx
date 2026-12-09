import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  Lock,
  Mail,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  GmailIntegrationState,
  KnowledgeBase,
  TeamMember,
  UserRole,
} from '../types/inbox';
import { formatDateTimeUk } from '../utils/formatters';

interface AdminPanelProps {
  currentUser: TeamMember;
  knowledgeBase: KnowledgeBase;
  team: TeamMember[];
  gmailState: GmailIntegrationState;
  onSaveKnowledgeBase: (kb: KnowledgeBase) => void;
  onAddTeamMember: (member: { name: string; email: string; role: UserRole }) => void;
  onSyncGmailNow: () => void;
  onToggleOAuth: () => void;
  onResetDemoData: () => void;
  onBackToInbox: () => void;
}

export function AdminPanel({
  currentUser,
  knowledgeBase,
  team,
  gmailState,
  onSaveKnowledgeBase,
  onAddTeamMember,
  onSyncGmailNow,
  onToggleOAuth,
  onResetDemoData,
  onBackToInbox,
}: AdminPanelProps) {
  const [kbDraft, setKbDraft] = useState<KnowledgeBase>(knowledgeBase);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('manager');

  useEffect(() => {
    setKbDraft(knowledgeBase);
  }, [knowledgeBase]);

  if (currentUser.role !== 'admin') {
    return (
      <main className="flex-1 bg-slate-50 flex items-center justify-center p-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-lg text-slate-900">
              Доступ обмежено для ролі «Менеджер»
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Налаштування Бази знань ШІ, управління командою та інтеграцією Gmail доступні лише адміністратору. Перемкніть користувача на <strong>Олександр (Адмін)</strong> у лівому сайдбарі.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToInbox}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Повернутися до листів</span>
          </button>
        </div>
      </main>
    );
  }

  const handleSaveKb = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveKnowledgeBase(kbDraft);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    onAddTeamMember({
      name: newName.trim(),
      email: newEmail.trim(),
      role: newRole,
    });
    setNewName('');
    setNewEmail('');
    setNewRole('manager');
  };

  return (
    <main className="flex-1 bg-slate-50 overflow-y-auto">
      <div className="max-w-5xl mx-auto p-6 lg:p-8 space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 flex-wrap">
          <div>
            <h1 className="font-display font-bold text-xl text-slate-900">
              Налаштування адміністратора
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Керування базою знань Gemini API, доступом команди та підключенням спільної скриньки.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToInbox}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Назад до черги листів</span>
          </button>
        </div>

        {/* Section 1: Knowledge Base */}
        <form
          onSubmit={handleSaveKb}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-base text-slate-900">
                  1. База знань ШІ
                </h2>
                <p className="text-xs text-slate-500">
                  Усі поля нижче напряму передаються в системний промпт Gemini API під час класифікації листів і генерації чернеток.
                </p>
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Зберегти базу знань</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Опис компанії та послуг
              </label>
              <textarea
                rows={3}
                value={kbDraft.companyDescription}
                onChange={(e) =>
                  setKbDraft({ ...kbDraft, companyDescription: e.target.value })
                }
                className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Графік роботи та умови виїзду замірника
              </label>
              <textarea
                rows={2}
                value={kbDraft.workingHoursAndVisit}
                onChange={(e) =>
                  setKbDraft({ ...kbDraft, workingHoursAndVisit: e.target.value })
                }
                className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Дані, які потрібні для прорахунку
              </label>
              <textarea
                rows={2}
                value={kbDraft.estimationRequirements}
                onChange={(e) =>
                  setKbDraft({ ...kbDraft, estimationRequirements: e.target.value })
                }
                className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Жорсткі правила та тон спілкування
              </label>
              <textarea
                rows={3}
                value={kbDraft.strictRulesAndTone}
                onChange={(e) =>
                  setKbDraft({ ...kbDraft, strictRulesAndTone: e.target.value })
                }
                className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
              />
            </div>
          </div>
        </form>

        {/* Section 2: Team */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-semibold text-base text-slate-900">
                2. Команда та ролі
              </h2>
              <p className="text-xs text-slate-500">
                Менеджери для призначення ланцюжків та доступу до спільної пошти.
              </p>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Співробітник</th>
                  <th className="py-2.5 px-4 font-medium">Email</th>
                  <th className="py-2.5 px-4 font-medium text-right">Роль</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {team.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-6 h-6 rounded text-[10px] font-bold flex items-center justify-center shrink-0 ${member.avatarColor}`}
                        >
                          {member.initials}
                        </span>
                        <span className="font-medium text-slate-900">
                          {member.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">
                      {member.email}
                    </td>
                    <td className="py-2.5 px-4 text-right font-medium text-slate-700">
                      {member.role === 'admin' ? 'Адмін' : 'Менеджер'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form
            onSubmit={handleAddMember}
            className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Імʼя (напр. Андрій)"
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Email (andriy@budmontazh.ua)"
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as UserRole)}
              aria-label="Роль нового учасника"
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
            >
              <option value="manager">Менеджер</option>
              <option value="admin">Адмін</option>
            </select>
            <button
              type="submit"
              disabled={!newName.trim() || !newEmail.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Додати учасника</span>
            </button>
          </form>
        </section>

        {/* Section 3: Gmail Integration Status */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-base text-slate-900">
                  3. Статус Gmail-інтеграції
                </h2>
                <p className="text-xs text-slate-500">
                  Підключення спільної поштової скриньки через Google Workspace OAuth 2.0 та Cloud Pub/Sub (імітація для прототипу).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onSyncGmailNow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Перевірити синхронізацію</span>
              </button>
              <button
                type="button"
                onClick={onToggleOAuth}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                {gmailState.connected ? 'Призупинити OAuth' : 'Підключити OAuth'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1">
              <div className="text-slate-500">Спільна скринька</div>
              <div className="font-mono font-semibold text-slate-900">
                {gmailState.mailbox}
              </div>
              <div className="inline-flex items-center gap-1.5 pt-1 text-emerald-700 font-medium">
                {gmailState.connected ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>OAuth 2.0 підключено</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                    <span className="text-amber-700">Синхронізація призупинена</span>
                  </>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1">
              <div className="text-slate-500">Канал подій (Pub/Sub Watch)</div>
              <div className="font-mono text-[11px] text-slate-800 break-all">
                {gmailState.pubsubTopic}
              </div>
              <div className="text-slate-600 pt-1">
                Режим: Push Webhook (historyId sync)
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1">
              <div className="text-slate-500">Остання синхронізація</div>
              <div className="font-mono font-semibold tabular-nums text-slate-900">
                {formatDateTimeUk(gmailState.lastSyncAt)}
              </div>
              <div className="text-slate-600 pt-1">
                Черга правил надійності: Активна
              </div>
            </div>
          </div>

          {/* Demo Reset */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4 flex-wrap">
            <span className="text-xs text-slate-500">
              Стан ланцюжків, нотаток і бази знань автоматично зберігається у браузері (localStorage).
            </span>
            <button
              type="button"
              onClick={onResetDemoData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50/60 hover:bg-red-100/70 text-red-700 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Скинути до стартових 8 листів</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

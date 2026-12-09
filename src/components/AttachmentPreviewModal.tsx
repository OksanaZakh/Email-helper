import { FileImage, FileSpreadsheet, FileText, Layers, X } from 'lucide-react';
import { Attachment } from '../types/inbox';

interface AttachmentPreviewModalProps {
  attachment: Attachment | null;
  onClose: () => void;
}

export function AttachmentPreviewModal({
  attachment,
  onClose,
}: AttachmentPreviewModalProps) {
  if (!attachment) return null;

  const lower = attachment.filename.toLowerCase();
  const isDwg = lower.endsWith('.dwg') || lower.endsWith('.dxf');
  const isXlsx = lower.endsWith('.xlsx') || lower.endsWith('.xls');
  const isImage =
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.png') ||
    attachment.mimeType.startsWith('image/');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              {isDwg ? (
                <Layers className="w-4 h-4" />
              ) : isXlsx ? (
                <FileSpreadsheet className="w-4 h-4" />
              ) : isImage ? (
                <FileImage className="w-4 h-4" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-semibold text-sm text-slate-900 truncate">
                {attachment.filename}
              </h3>
              <p className="text-xs font-mono text-slate-500 truncate">
                {attachment.mimeType} · {attachment.size}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити попередній перегляд"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Metadata */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 grid grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-slate-500 block">Формат файлу</span>
            <span className="font-mono font-medium text-slate-900">
              {attachment.filename.split('.').pop()?.toUpperCase() || 'FILE'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Розмір</span>
            <span className="font-mono font-medium tabular-nums text-slate-900">
              {attachment.size}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Джерело</span>
            <span className="font-medium text-slate-900">Вкладення Gmail</span>
          </div>
        </div>

        {/* Preview Canvas */}
        <div className="p-5">
          {attachment.previewSummary && (
            <p className="text-xs text-slate-600 mb-3 bg-blue-50/60 border border-blue-100 rounded-lg px-3 py-2">
              {attachment.previewSummary}
            </p>
          )}

          {isDwg ? (
            <div className="bg-slate-900 rounded-xl p-5 text-slate-300 border border-slate-800">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-3">
                <span>CAD-КРЕСЛЕННЯ · МАСШТАБ 1:100</span>
                <span>ШАР: ЕЛ-СИЛОВІ МЕРЕЖІ</span>
              </div>
              <svg
                viewBox="0 0 480 200"
                className="w-full h-44 stroke-cyan-400/80 fill-none"
                strokeWidth="1.2"
              >
                <rect x="20" y="20" width="440" height="160" strokeDasharray="4 2" />
                <line x1="160" y1="20" x2="160" y2="180" />
                <line x1="320" y1="20" x2="320" y2="180" />
                <line x1="20" y1="100" x2="460" y2="100" strokeDasharray="6 4" className="stroke-amber-400/70" />
                <circle cx="90" cy="60" r="8" className="stroke-emerald-400" />
                <circle cx="240" cy="60" r="8" className="stroke-emerald-400" />
                <circle cx="390" cy="60" r="8" className="stroke-emerald-400" />
                <rect x="25" y="88" width="14" height="24" className="fill-cyan-500/20 stroke-cyan-300" />
                <text x="50" y="165" className="fill-slate-400 stroke-none text-[10px] font-mono">
                  ЩР-1 (380В) — ВВГнг-LS 5х16
                </text>
              </svg>
            </div>
          ) : isXlsx ? (
            <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
              <div className="bg-emerald-50 border-b border-emerald-200 px-3 py-2 font-medium text-emerald-900">
                Попередній перегляд таблиці (перші рядки специфікації)
              </div>
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 font-medium">№</th>
                    <th className="py-2 px-3 font-medium">Найменування позиції</th>
                    <th className="py-2 px-3 font-medium text-right">Од.</th>
                    <th className="py-2 px-3 font-medium text-right">К-сть</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px] tabular-nums text-slate-700">
                  <tr>
                    <td className="py-2 px-3">1</td>
                    <td className="py-2 px-3 font-sans">Кабель силовий ВВГнг-П 3х2.5</td>
                    <td className="py-2 px-3 text-right font-sans">м</td>
                    <td className="py-2 px-3 text-right">1 200</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3">2</td>
                    <td className="py-2 px-3 font-sans">Лоток перфорований 100х50 мм</td>
                    <td className="py-2 px-3 text-right font-sans">м.п.</td>
                    <td className="py-2 px-3 text-right">340</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3">3</td>
                    <td className="py-2 px-3 font-sans">Світильник промисловий LED 150Вт</td>
                    <td className="py-2 px-3 text-right font-sans">шт.</td>
                    <td className="py-2 px-3 text-right">48</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : isImage ? (
            <div className="bg-slate-100 border border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center text-center">
              <FileImage className="w-10 h-10 text-slate-400 mb-2" />
              <div className="text-xs font-medium text-slate-800">
                Фотографія з обʼєкта ({attachment.filename})
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Роздільна здатність: 4032 × 3024 px · EXIF-мітка перевірена
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2.5 text-xs text-slate-700">
              <div className="font-display font-semibold text-slate-900">
                Попередній перегляд документа PDF / DOCX
              </div>
              <div className="h-2.5 w-3/4 bg-slate-200 rounded" />
              <div className="h-2.5 w-full bg-slate-200 rounded" />
              <div className="h-2.5 w-5/6 bg-slate-200 rounded" />
              <div className="h-2.5 w-2/3 bg-slate-200 rounded" />
              <p className="text-[11px] text-slate-500 pt-2">
                У прототипі відображаються метадані файлу. У продакшн-версії файл завантажується напряму з Gmail API / Supabase Storage.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Закрити
          </button>
        </div>
      </div>
    </div>
  );
}

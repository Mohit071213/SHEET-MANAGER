import React, { useState } from 'react';
import { BookmarkPlus, Plus, X } from 'lucide-react';
import {
  CallStatus,
  CategoryOption,
  DEFAULT_RECORD_VALUES,
  PERMITTED_CATEGORIES,
  PERMITTED_REMARKS,
  PERMITTED_SUBCATEGORIES,
  RemarkOption,
  ShortcutRule,
  SubcategoryOption,
} from '../types/callsheet';

interface QuickAddShortcutModalProps {
  initialTrigger?: string;
  initialStatus?: CallStatus;
  initialCategory?: CategoryOption;
  initialSubcategory?: SubcategoryOption;
  initialRemark?: RemarkOption;
  onClose: () => void;
  onSave: (rule: ShortcutRule) => void;
}

export const QuickAddShortcutModal: React.FC<QuickAddShortcutModalProps> = ({
  initialTrigger = '',
  initialStatus = 'Resolved',
  initialCategory = DEFAULT_RECORD_VALUES.category,
  initialSubcategory = DEFAULT_RECORD_VALUES.subcategory,
  initialRemark = 'general query',
  onClose,
  onSave,
}) => {
  const [trigger, setTrigger] = useState(initialTrigger);
  const [matchType, setMatchType] = useState<ShortcutRule['matchType']>('contains');
  const [status, setStatus] = useState<CallStatus>(initialStatus);
  const [category, setCategory] = useState<CategoryOption>(initialCategory);
  const [subcategory, setSubcategory] = useState<SubcategoryOption>(initialSubcategory);
  const [remark, setRemark] = useState<RemarkOption>(initialRemark);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTrigger = trigger.trim();
    if (!cleanTrigger) {
      setError('Enter a shortcut trigger word or phrase (e.g. "cb tomorrow" or "plink").');
      return;
    }
    if (matchType === 'regex') {
      try {
        new RegExp(cleanTrigger, 'i');
      } catch {
        setError('Invalid regex pattern.');
        return;
      }
    }

    onSave({
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      trigger: cleanTrigger,
      matchType,
      status,
      category,
      subcategory,
      remark,
      enabled: true,
      isCustom: true,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-shortcut-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <BookmarkPlus className="h-4 w-4 text-[#107C41]" />
            <h2
              id="quick-shortcut-modal-title"
              className="text-sm font-bold text-slate-900"
            >
              Add Custom Shortcut
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add shortcut modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Shortcut Trigger / Abbreviation
              </label>
              <input
                type="text"
                autoFocus
                value={trigger}
                onChange={(e) => setTrigger(e.target.value)}
                placeholder='e.g. "plink", "cb tomorrow", "rnr"'
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 focus:border-[#107C41] focus:outline-none focus:ring-2 focus:ring-[#107C41]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Match Mode
              </label>
              <select
                value={matchType}
                onChange={(e) =>
                  setMatchType(e.target.value as ShortcutRule['matchType'])
                }
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
              >
                <option value="contains">Contains Phrase</option>
                <option value="exact">Exact Match</option>
                <option value="regex">Regex Pattern</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CallStatus)}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
              >
                <option value="Resolved">Resolved</option>
                <option value="Unresolved">Unresolved</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Category (Exact 3)
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryOption)}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
              >
                {PERMITTED_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Subcategory (Exact 6)
              </label>
              <select
                value={subcategory}
                onChange={(e) =>
                  setSubcategory(e.target.value as SubcategoryOption)
                }
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
              >
                {PERMITTED_SUBCATEGORIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Exact Master Remark (45 Options)
              </label>
              <select
                value={remark}
                onChange={(e) => setRemark(e.target.value as RemarkOption)}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
              >
                {PERMITTED_REMARKS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#107C41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5E31]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Save Shortcut</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

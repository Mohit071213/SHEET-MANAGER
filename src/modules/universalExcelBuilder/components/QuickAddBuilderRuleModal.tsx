import React, { useMemo, useState } from 'react';
import { BookmarkPlus, Plus, Trash2, X } from 'lucide-react';
import {
  BuilderShortcutAssignment,
  BuilderShortcutMatchMode,
  BuilderShortcutRule,
  BuilderWorkbook,
} from '../types';

export type SaveBuilderRulePayload = Omit<
  BuilderShortcutRule,
  'id' | 'createdAt' | 'updatedAt' | 'usageCount'
> & { id?: string; usageCount?: number };

interface QuickAddBuilderRuleModalProps {
  workbook: BuilderWorkbook;
  initialName?: string;
  initialTrigger?: string;
  initialAssignments?: BuilderShortcutAssignment[];
  onClose: () => void;
  onSaveRule: (rule: SaveBuilderRulePayload) => Promise<void>;
}

export const QuickAddBuilderRuleModal: React.FC<
  QuickAddBuilderRuleModalProps
> = ({
  workbook,
  initialName = '',
  initialTrigger = '',
  initialAssignments,
  onClose,
  onSaveRule,
}) => {
  const orderedCols = useMemo(
    () => [...workbook.columns].sort((a, b) => a.order - b.order),
    [workbook.columns]
  );

  const [name, setName] = useState(initialName);
  const [triggerText, setTriggerText] = useState(initialTrigger);
  const [matchMode, setMatchMode] =
    useState<BuilderShortcutMatchMode>('contains');
  const [priority, setPriority] = useState(50);
  const [assignments, setAssignments] = useState<BuilderShortcutAssignment[]>(
    () => {
      if (initialAssignments && initialAssignments.length > 0) {
        return initialAssignments.map((a) => ({ ...a }));
      }
      return orderedCols[0] ? [{ columnId: orderedCols[0].id, value: '' }] : [];
    }
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanTrigger = triggerText.trim();
    if (!cleanName || !cleanTrigger) {
      setError('Rule label and trigger keyword/pattern are required.');
      return;
    }
    const validAssignments = assignments.filter(
      (a) => a.columnId && a.value.trim() !== ''
    );
    if (validAssignments.length === 0) {
      setError('Add at least one target column and assigned value.');
      return;
    }
    if (matchMode === 'regex') {
      try {
        new RegExp(cleanTrigger, 'i');
      } catch {
        setError('Invalid Regular Expression pattern.');
        return;
      }
    }

    setError(null);
    setIsSaving(true);
    try {
      await onSaveRule({
        workbookId: workbook.id,
        ownerId: workbook.ownerId,
        name: cleanName,
        triggerText: cleanTrigger,
        matchMode,
        assignments: validAssignments,
        priority: Math.min(1000, Math.max(0, Number(priority) || 0)),
        enabled: true,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save shortcut rule.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-builder-shortcut-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <BookmarkPlus className="h-4 w-4 text-[#107C41]" />
            <h2
              id="quick-builder-shortcut-title"
              className="text-sm font-bold text-slate-900"
            >
              Add Shortcut Rule
            </h2>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Close add shortcut modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-4 overflow-y-auto p-5"
        >
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800"
            >
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Shortcut Label
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Paid Invoice Auto-Tag"
              className="w-full min-h-[40px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-[#107C41] focus:outline-none focus:ring-2 focus:ring-[#107C41]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Trigger Keyword / Pattern
              </label>
              <input
                type="text"
                value={triggerText}
                onChange={(e) => setTriggerText(e.target.value)}
                placeholder="e.g. paid, urgent, vip"
                className="w-full min-h-[40px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono text-slate-900 focus:border-[#107C41] focus:outline-none focus:ring-2 focus:ring-[#107C41]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Priority
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                className="w-full min-h-[40px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Match Mode
            </label>
            <select
              value={matchMode}
              onChange={(e) =>
                setMatchMode(e.target.value as BuilderShortcutMatchMode)
              }
              className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800"
            >
              <option value="contains">Contains (case-insensitive)</option>
              <option value="exact">Exact Line Match</option>
              <option value="startsWith">Starts With</option>
              <option value="regex">Regex Pattern</option>
            </select>
          </div>

          <div className="border-t border-slate-200 pt-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Target Column Assignments
              </span>
              {orderedCols.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setAssignments((prev) => [
                      ...prev,
                      { columnId: orderedCols[0].id, value: '' },
                    ])
                  }
                  className="text-xs font-semibold text-[#107C41] hover:underline"
                >
                  + Add Field
                </button>
              )}
            </div>

            {assignments.map((assign, idx) => {
              const targetCol =
                orderedCols.find((c) => c.id === assign.columnId) ??
                orderedCols[0];
              if (!targetCol) return null;

              return (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    value={assign.columnId}
                    onChange={(e) =>
                      setAssignments((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, columnId: e.target.value, value: '' }
                            : item
                        )
                      )
                    }
                    aria-label="Target column"
                    className="w-1/2 min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                  >
                    {orderedCols.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.label}
                      </option>
                    ))}
                  </select>

                  {targetCol.type === 'dropdown' &&
                  targetCol.dropdownOptions.length > 0 ? (
                    <select
                      value={assign.value}
                      onChange={(e) =>
                        setAssignments((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, value: e.target.value } : item
                          )
                        )
                      }
                      aria-label="Assign dropdown value"
                      className="w-1/2 min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                    >
                      <option value="">-- Choose --</option>
                      {targetCol.dropdownOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : targetCol.type === 'boolean' ? (
                    <select
                      value={assign.value}
                      onChange={(e) =>
                        setAssignments((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, value: e.target.value } : item
                          )
                        )
                      }
                      aria-label="Assign boolean value"
                      className="w-1/2 min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                    >
                      <option value="">-- Choose --</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={assign.value}
                      onChange={(e) =>
                        setAssignments((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, value: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Value to assign"
                      className="w-1/2 min-h-[38px] rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                    />
                  )}

                  {assignments.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setAssignments((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="Remove assignment"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#107C41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5E31] disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Shortcut'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

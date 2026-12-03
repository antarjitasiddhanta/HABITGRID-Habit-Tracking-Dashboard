import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import { Category } from '../types/habit';

const PALETTE_SWATCHES = [
  '#16A34A', '#EA580C', '#2563EB', '#4F46E5',
  '#9333EA', '#0D9488', '#D97706', '#DC2626',
  '#DB2777', '#0284C7',
];

export const CategoryManager: React.FC = () => {
  const { data, addCategory, updateCategory, deleteCategory } = useHabits();
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(PALETTE_SWATCHES[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');

  // Reassignment modal state for categories in use
  const [deletingCat, setDeletingCat] = useState<Category | null>(null);
  const [reassignId, setReassignId] = useState<string>('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addCategory(newName.trim(), newColor);
    setNewName('');
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditColor(cat.color);
  };

  const saveEdit = (id: string) => {
    if (!editName.trim()) return;
    updateCategory(id, { name: editName.trim(), color: editColor });
    setEditingId(null);
  };

  const requestDelete = (cat: Category) => {
    if (data.categories.length <= 1) return;
    const assignedHabits = data.habits.filter((h) => h.categoryId === cat.id);
    if (assignedHabits.length === 0) {
      deleteCategory(cat.id);
      return;
    }
    const fallback = data.categories.find((c) => c.id !== cat.id);
    setDeletingCat(cat);
    setReassignId(fallback?.id || '');
  };

  const confirmDeleteWithReassign = () => {
    if (!deletingCat || !reassignId) return;
    deleteCategory(deletingCat.id, reassignId);
    setDeletingCat(null);
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Categories
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Organize habits with custom labels and color indicators.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {data.categories.length} categories
        </span>
      </div>

      {/* Add Category Form */}
      <form onSubmit={handleAdd} className="mt-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name..."
          maxLength={32}
          className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
        />
        <div className="flex items-center gap-1.5 flex-wrap">
          {PALETTE_SWATCHES.slice(0, 7).map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setNewColor(swatch)}
              aria-label={`Select color ${swatch}`}
              className={`w-6 h-6 rounded-md transition-transform ${
                newColor === swatch
                  ? 'ring-2 ring-offset-2 ring-indigo-600 dark:ring-offset-slate-900 scale-110'
                  : ''
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
        </div>
        <button
          type="submit"
          disabled={!newName.trim()}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </form>

      {/* Category List */}
      <ul className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
        {data.categories.map((cat) => {
          const habitCount = data.habits.filter((h) => h.categoryId === cat.id).length;
          const isEditing = editingId === cat.id;

          return (
            <li key={cat.id} className="py-3 flex items-center justify-between gap-3">
              {isEditing ? (
                <div className="flex flex-1 flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 min-w-[140px] px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                  <div className="flex items-center gap-1">
                    {PALETTE_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => setEditColor(swatch)}
                        aria-label={`Pick ${swatch}`}
                        className={`w-5 h-5 rounded-sm ${
                          editColor === swatch ? 'ring-2 ring-indigo-600' : ''
                        }`}
                        style={{ backgroundColor: swatch }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => saveEdit(cat.id)}
                      aria-label="Save category"
                      className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel edit"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3 h-3 rounded-xs shrink-0"
                      style={{ backgroundColor: cat.color }}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {cat.name}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                      · {habitCount} habit{habitCount === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      aria-label={`Edit ${cat.name}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => requestDelete(cat)}
                      disabled={data.categories.length <= 1}
                      aria-label={`Delete ${cat.name}`}
                      title={
                        data.categories.length <= 1
                          ? 'At least one category is required'
                          : `Delete ${cat.name}`
                      }
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>

      {/* Safe Reassignment Dialog */}
      {deletingCat && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-4">
            <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Reassign Habits Before Deleting
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              "{deletingCat.name}" is currently assigned to{' '}
              {data.habits.filter((h) => h.categoryId === deletingCat.id).length} habit(s).
              Choose a category to move them to before deleting.
            </p>
            <select
              value={reassignId}
              onChange={(e) => setReassignId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              {data.categories
                .filter((c) => c.id !== deletingCat.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingCat(null)}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteWithReassign}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white"
              >
                Reassign & Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

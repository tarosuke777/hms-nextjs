'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  createTimeCategory,
  deleteTimeCategory,
  getTimeCategory,
  updateTimeCategory,
  type TimeCategoryData,
  type TimeCategoryGroupCode,
} from './actions';

const blank = { name: '', groupCode: 'advance' as TimeCategoryGroupCode };
const inputClass = 'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';

export const groupCodeOptions = [
  { value: 'advance', label: '前進・資産形成系' },
  { value: 'condition', label: 'コンディショニング系' },
  { value: 'leisure', label: '娯楽・受動インプット系' },
] as const;

export const groupCodeLabel = (value: string) =>
  groupCodeOptions.find((item) => item.value === value)?.label ?? value;

export default function TimeCategoryManagement({
  initialCategories,
}: {
  initialCategories: TimeCategoryData[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<TimeCategoryData | null>(null);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const fill = (category: TimeCategoryData) =>
    setForm({ name: category.name, groupCode: category.groupCode });

  const choose = async (category: TimeCategoryData) => {
    setError('');
    const result = await getTimeCategory(category.id);
    if ('error' in result) setError(result.error);
    else {
      setSelected(result.value);
      fill(result.value);
      setEditing(false);
      setCreating(false);
    }
  };

  const startCreate = () => {
    setSelected(null);
    setForm(blank);
    setCreating(true);
    setEditing(true);
    setError('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError('');
    const input = { name: form.name, groupCode: form.groupCode };
    try {
      const result = creating
        ? await createTimeCategory(input)
        : selected
          ? await updateTimeCategory(selected.id, { ...input, version: selected.version })
          : null;
      if (result && 'error' in result) setError(result.error);
      else if (result && 'value' in result) {
        setSelected(result.value);
        fill(result.value);
        setCreating(false);
        setEditing(false);
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '時間カテゴリの保存に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    if (!selected || !window.confirm(`「${selected.name}」を削除しますか？`)) return;
    setPending(true);
    setError('');
    try {
      const result = await deleteTimeCategory(selected.id);
      if ('error' in result) setError(result.error);
      else {
        setSelected(null);
        setEditing(false);
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '時間カテゴリの削除に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">カテゴリマスタ一覧</h2>
            <p className="mt-1 text-sm text-slate-500">{initialCategories.length} 件</p>
          </div>
          <button
            type="button"
            onClick={startCreate}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            カテゴリを登録
          </button>
        </div>
        {initialCategories.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2">カテゴリ名</th>
                  <th className="px-3 py-2">区分</th>
                </tr>
              </thead>
              <tbody>
                {initialCategories.map((category) => (
                  <tr key={category.id} className="border-b border-slate-100">
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => void choose(category)}
                        className="font-medium text-blue-700 hover:underline"
                      >
                        {category.name}
                      </button>
                    </td>
                    <td className="px-3 py-3">{groupCodeLabel(category.groupCode)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            カテゴリマスタはありません。
          </p>
        )}
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">
          {creating ? 'カテゴリの登録' : selected ? selected.name : 'カテゴリの詳細'}
        </h2>
        {error && (
          <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {editing ? (
          <form onSubmit={submit} className="space-y-3">
            <label className="block text-sm font-medium">
              カテゴリ名
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium">
              区分
              <select
                required
                value={form.groupCode}
                onChange={(e) =>
                  setForm({ ...form, groupCode: e.target.value as TimeCategoryGroupCode })
                }
                className={inputClass}
              >
                {groupCodeOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex gap-2">
              <button
                disabled={pending}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {pending ? '保存中...' : '保存'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setCreating(false);
                  setError('');
                }}
                className="rounded-lg border px-4 py-2 text-sm"
              >
                キャンセル
              </button>
            </div>
          </form>
        ) : selected ? (
          <>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-slate-500">区分</dt>
                <dd className="mt-1">{groupCodeLabel(selected.groupCode)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">更新日時</dt>
                <dd className="mt-1">{new Date(selected.updatedAt).toLocaleString('ja-JP')}</dd>
              </div>
            </dl>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  fill(selected);
                  setEditing(true);
                }}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
              >
                編集
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => void remove()}
                className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700"
              >
                削除
              </button>
            </div>
          </>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            一覧からカテゴリを選択してください。
          </p>
        )}
      </section>
    </div>
  );
}

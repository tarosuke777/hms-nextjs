'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  createAssetItem,
  deleteAssetItem,
  getAssetItem,
  updateAssetItem,
  type AssetItemCategory,
  type AssetItemData,
} from './actions';

const blank = { name: '', category: 'SAVING' as AssetItemCategory, note: '' };
const inputClass = 'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';

export const assetCategoryOptions = [
  { value: 'SAVING', label: '貯蓄' },
  { value: 'INVESTMENT', label: '投資' },
] as const;

export const assetCategoryLabel = (value: string) =>
  assetCategoryOptions.find((item) => item.value === value)?.label ?? value;

export default function AssetItemManagement({
  initialItems,
}: {
  initialItems: AssetItemData[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<AssetItemData | null>(null);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const fill = (item: AssetItemData) =>
    setForm({ name: item.name, category: item.category, note: item.note ?? '' });

  const choose = async (item: AssetItemData) => {
    setError('');
    const result = await getAssetItem(item.id);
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
    const input = { name: form.name, category: form.category, note: form.note };
    try {
      const result = creating
        ? await createAssetItem(input)
        : selected
          ? await updateAssetItem(selected.id, { ...input, version: selected.version })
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
      setError(e instanceof Error ? e.message : '資産項目の保存に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    if (!selected || !window.confirm(`「${selected.name}」を削除しますか？`)) return;
    setPending(true);
    setError('');
    try {
      const result = await deleteAssetItem(selected.id);
      if ('error' in result) setError(result.error);
      else {
        setSelected(null);
        setEditing(false);
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '資産項目の削除に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">資産項目マスタ一覧</h2>
            <p className="mt-1 text-sm text-slate-500">{initialItems.length} 件</p>
          </div>
          <button
            type="button"
            onClick={startCreate}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            資産項目を登録
          </button>
        </div>
        {initialItems.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2">資産項目名</th>
                  <th className="px-3 py-2">区分</th>
                  <th className="px-3 py-2">備考</th>
                </tr>
              </thead>
              <tbody>
                {initialItems.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => void choose(item)}
                        className="font-medium text-blue-700 hover:underline"
                      >
                        {item.name}
                      </button>
                    </td>
                    <td className="px-3 py-3">{assetCategoryLabel(item.category)}</td>
                    <td className="px-3 py-3 text-slate-600">{item.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            資産項目マスタはありません。
          </p>
        )}
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">
          {creating ? '資産項目の登録' : selected ? selected.name : '資産項目の詳細'}
        </h2>
        {error && (
          <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {editing ? (
          <form onSubmit={submit} className="space-y-3">
            <label className="block text-sm font-medium">
              資産項目名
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
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as AssetItemCategory })
                }
                className={inputClass}
              >
                {assetCategoryOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              備考
              <textarea
                rows={3}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className={inputClass}
              />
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
                <dd className="mt-1">{assetCategoryLabel(selected.category)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">備考</dt>
                <dd className="mt-1 whitespace-pre-wrap">{selected.note || '—'}</dd>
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
            一覧から資産項目を選択してください。
          </p>
        )}
      </section>
    </div>
  );
}

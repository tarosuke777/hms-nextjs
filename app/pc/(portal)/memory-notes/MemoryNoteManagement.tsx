'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  createMemoryNote,
  deleteMemoryNote,
  getMemoryNote,
  updateMemoryNote,
  type MemoryNoteData,
  type MemoryNoteKind,
} from './actions';

type MemoryNoteForm = {
  kind: MemoryNoteKind;
  title: string;
  cue: string;
  body: string;
};

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

const kindOptions: { value: MemoryNoteKind; label: string }[] = [
  { value: 'RECALL', label: '想起' },
  { value: 'IMAGINE', label: '想像' },
];

const kindFilterItems: {
  value: MemoryNoteKind | 'ALL';
  label: string;
  href: string;
}[] = [
  { value: 'ALL', label: 'すべて', href: '/pc/memory-notes' },
  { value: 'RECALL', label: '想起', href: '/pc/memory-notes?kind=RECALL' },
  { value: 'IMAGINE', label: '想像', href: '/pc/memory-notes?kind=IMAGINE' },
];

function kindLabel(kind: MemoryNoteKind) {
  return kind === 'RECALL' ? '想起' : '想像';
}

function kindBadgeClass(kind: MemoryNoteKind) {
  return kind === 'RECALL'
    ? 'bg-sky-50 text-sky-700 ring-sky-200'
    : 'bg-amber-50 text-amber-700 ring-amber-200';
}

function emptyForm(defaultKind: MemoryNoteKind = 'RECALL'): MemoryNoteForm {
  return {
    kind: defaultKind,
    title: '',
    cue: '',
    body: '',
  };
}

function formFromNote(note: MemoryNoteData): MemoryNoteForm {
  return {
    kind: note.kind,
    title: note.title,
    cue: note.cue ?? '',
    body: note.body,
  };
}

function display(value: string | null) {
  return value === null || value === '' ? '—' : value;
}

export default function MemoryNoteManagement({
  initialNotes,
  initialKind,
}: {
  initialNotes: MemoryNoteData[];
  initialKind: MemoryNoteKind | 'ALL';
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<MemoryNoteData | null>(null);
  const [form, setForm] = useState<MemoryNoteForm>(() => emptyForm());
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const startCreate = () => {
    setSelected(null);
    setCreating(true);
    setEditing(false);
    setForm(emptyForm(initialKind === 'IMAGINE' ? 'IMAGINE' : 'RECALL'));
    setError('');
  };

  const selectNote = async (note: MemoryNoteData) => {
    setSelected(null);
    setCreating(false);
    setEditing(false);
    setError('');
    setDetailLoading(true);
    try {
      const result = await getMemoryNote(note.id);
      if ('error' in result) {
        setError(result.error);
      } else {
        setSelected(result.memoryNote);
        setForm(formFromNote(result.memoryNote));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '詳細の取得に失敗しました。');
    } finally {
      setDetailLoading(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');
    const input = {
      kind: form.kind,
      title: form.title,
      cue: form.cue,
      body: form.body,
    };
    try {
      const result = creating
        ? await createMemoryNote(input)
        : selected
          ? await updateMemoryNote(selected.id, { ...input, version: selected.version })
          : null;
      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelected(result.memoryNote);
      setForm(formFromNote(result.memoryNote));
      setCreating(false);
      setEditing(false);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '保存に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    if (!selected || !window.confirm(`「${selected.title}」を削除しますか？`)) return;
    setPending(true);
    setError('');
    try {
      const result = await deleteMemoryNote(selected.id);
      if ('error' in result) {
        setError(result.error);
      } else {
        setSelected(null);
        router.refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '削除に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  const isDetailOpen =
    creating || editing || selected !== null || detailLoading || Boolean(error);

  return (
    <div
      className={`grid grid-cols-1 gap-6 transition-[grid-template-columns] duration-300 ease-in-out ${
        isDetailOpen
          ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]'
          : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'
      }`}
    >
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">メモリノート一覧</h2>
            <p className="mt-1 text-sm text-slate-500">{initialNotes.length} 件</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <nav
              aria-label="種別フィルタ"
              className="flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-sm"
            >
              {kindFilterItems.map((item) => {
                const active = initialKind === item.value;
                return (
                  <Link
                    key={item.value}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`rounded-md px-3 py-1 font-medium transition ${
                      active
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <button
              type="button"
              disabled={detailLoading}
              onClick={startCreate}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              登録
            </button>
          </div>
        </div>

        {initialNotes.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">種別</th>
                  <th className="px-3 py-2 font-medium">タイトル</th>
                  <th className="px-3 py-2 font-medium">きっかけ</th>
                  <th className="px-3 py-2 font-medium">最終更新日時</th>
                  <th className="px-3 py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialNotes.map((note) => (
                  <tr key={note.id}>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${kindBadgeClass(note.kind)}`}
                      >
                        {kindLabel(note.kind)}
                      </span>
                    </td>
                    <td className="max-w-56 break-words px-3 py-3 font-medium text-slate-900">
                      {note.title}
                    </td>
                    <td className="max-w-56 whitespace-pre-wrap break-words px-3 py-3 text-slate-600">
                      {display(note.cue)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {new Date(note.updatedAt).toLocaleString('ja-JP')}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <button
                        type="button"
                        disabled={detailLoading}
                        onClick={() => void selectNote(note)}
                        className="font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50"
                      >
                        詳細
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            メモリノートはまだ登録されていません。
          </p>
        )}
      </section>

      <div
        inert={!isDetailOpen}
        className={`sticky top-4 min-w-0 self-start overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${
          isDetailOpen
            ? 'translate-x-0 opacity-100'
            : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'
        }`}
      >
        <section className="min-w-[20rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">
              {creating ? 'メモリノートの登録' : editing ? 'メモリノートの更新' : '詳細'}
            </h2>
            <div className="flex gap-2">
              {selected && !editing && !creating && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setForm(formFromNote(selected));
                      setEditing(true);
                      setError('');
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    編集
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => void remove()}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    削除
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelected(null);
                  setCreating(false);
                  setEditing(false);
                  setError('');
                }}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                閉じる
              </button>
            </div>
          </div>

          {creating || editing ? (
            <form onSubmit={submit} className="space-y-4">
              {error && (
                <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}
              <label className="block text-sm font-medium text-slate-700">
                種別
                <select
                  required
                  value={form.kind}
                  onChange={(event) =>
                    setForm({ ...form, kind: event.target.value as MemoryNoteKind })
                  }
                  className={inputClass}
                >
                  {kindOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                タイトル
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                きっかけ
                <input
                  type="text"
                  value={form.cue}
                  onChange={(event) => setForm({ ...form, cue: event.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                本文
                <textarea
                  rows={8}
                  required
                  value={form.body}
                  onChange={(event) => setForm({ ...form, body: event.target.value })}
                  className={inputClass}
                />
              </label>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={pending}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {pending ? '保存中...' : '保存'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreating(false);
                    setEditing(false);
                    setError('');
                  }}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  キャンセル
                </button>
              </div>
            </form>
          ) : selected ? (
            <dl className="space-y-4 text-sm">
              {error && (
                <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
                  {error}
                </p>
              )}
              <div>
                <dt className="text-slate-500">種別</dt>
                <dd className="mt-1">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${kindBadgeClass(selected.kind)}`}
                  >
                    {kindLabel(selected.kind)}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">タイトル</dt>
                <dd className="mt-1 font-medium text-slate-900">{selected.title}</dd>
              </div>
              <div>
                <dt className="text-slate-500">きっかけ</dt>
                <dd className="mt-1 whitespace-pre-wrap break-words">
                  {display(selected.cue)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">本文</dt>
                <dd className="mt-1 whitespace-pre-wrap break-words">
                  {display(selected.body)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">最終更新日時</dt>
                <dd className="mt-1">
                  {new Date(selected.updatedAt).toLocaleString('ja-JP')}
                </dd>
              </div>
            </dl>
          ) : (
            <>
              {error && (
                <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}
              <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                {detailLoading
                  ? '詳細を読み込み中...'
                  : '一覧からメモリノートを選択してください。'}
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

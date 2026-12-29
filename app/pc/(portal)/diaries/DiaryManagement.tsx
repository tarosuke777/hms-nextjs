'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createDiary, deleteDiary, getDiary, updateDiary } from './actions';

export interface DiaryData {
  diaryId: number;
  diaryDate: string;
  todoPlan: string | null;
  todoActual: string | null;
  funPlan: number | null;
  funActual: number | null;
  commentPlan: string | null;
  commentActual: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

type DiaryForm = {
  diaryDate: string;
  todoPlan: string;
  todoActual: string;
  funPlan: string;
  funActual: string;
  commentPlan: string;
  commentActual: string;
};

const inputClass = 'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

function localDateString() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formFromDiary(diary: DiaryData): DiaryForm {
  return {
    diaryDate: diary.diaryDate.slice(0, 10),
    todoPlan: diary.todoPlan ?? '',
    todoActual: diary.todoActual ?? '',
    funPlan: diary.funPlan === null ? '' : String(diary.funPlan),
    funActual: diary.funActual === null ? '' : String(diary.funActual),
    commentPlan: diary.commentPlan ?? '',
    commentActual: diary.commentActual ?? '',
  };
}

function display(value: string | number | null) {
  return value === null || value === '' ? '—' : String(value);
}

export default function DiaryManagement({ initialDiaries }: { initialDiaries: DiaryData[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<DiaryData | null>(null);
  const [form, setForm] = useState<DiaryForm>({ diaryDate: '', todoPlan: '', todoActual: '', funPlan: '', funActual: '', commentPlan: '', commentActual: '' });
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const startCreate = () => {
    setSelected(null);
    setCreating(true);
    setEditing(false);
    setForm({ diaryDate: localDateString(), todoPlan: '', todoActual: '', funPlan: '', funActual: '', commentPlan: '', commentActual: '' });
    setError('');
  };

  const selectDiary = async (diary: DiaryData) => {
    setSelected(null);
    setCreating(false);
    setEditing(false);
    setError('');
    setDetailLoading(true);
    try {
      const result = await getDiary(diary.diaryId);
      if ('error' in result) setError(result.error);
      else {
        setSelected(result.diary);
        setForm(formFromDiary(result.diary));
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
      diaryDate: form.diaryDate,
      todoPlan: form.todoPlan,
      todoActual: form.todoActual,
      ...(form.funPlan === '' ? {} : { funPlan: Number(form.funPlan) }),
      ...(form.funActual === '' ? {} : { funActual: Number(form.funActual) }),
      commentPlan: form.commentPlan,
      commentActual: form.commentActual,
    };
    try {
      const result = creating ? await createDiary(input) : selected ? await updateDiary(selected.diaryId, { ...input, version: selected.version }) : null;
      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelected(result.diary);
      setForm(formFromDiary(result.diary));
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
    if (!selected || !window.confirm(`${selected.diaryDate} の日報を削除しますか？`)) return;
    setPending(true);
    setError('');
    try {
      const result = await deleteDiary(selected.diaryId);
      if ('error' in result) setError(result.error);
      else {
        setSelected(null);
        router.refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '削除に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  const textField = (key: 'todoPlan' | 'todoActual' | 'commentPlan' | 'commentActual', label: string) => (
    <label className="block text-sm font-medium text-slate-700">{label}
      <textarea rows={3} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} className={inputClass} />
    </label>
  );

  const isDetailOpen = creating || editing || selected !== null || detailLoading || Boolean(error);

  return (
    <div className={`grid gap-6 transition-[grid-template-columns] duration-300 ease-in-out grid-cols-1 ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div><h2 className="text-lg font-semibold">日報一覧</h2><p className="mt-1 text-sm text-slate-500">{initialDiaries.length} 件</p></div>
          <button type="button" disabled={detailLoading} onClick={startCreate} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">登録</button>
        </div>
        {initialDiaries.length ? <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500"><tr><th className="px-3 py-2 font-medium">日付</th><th className="px-3 py-2 font-medium">予定</th><th className="px-3 py-2 font-medium">実績</th><th className="px-3 py-2 font-medium">操作</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{initialDiaries.map((diary) => <tr key={diary.diaryId}>
              <td className="whitespace-nowrap px-3 py-3 text-slate-600">{diary.diaryDate}</td>
              <td className="max-w-56 whitespace-pre-wrap break-words px-3 py-3 text-slate-600">{display(diary.todoPlan)}</td>
              <td className="max-w-56 whitespace-pre-wrap break-words px-3 py-3 text-slate-600">{display(diary.todoActual)}</td>
              <td className="px-3 py-3"><button type="button" disabled={detailLoading} onClick={() => selectDiary(diary)} className="font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50">詳細</button></td>
            </tr>)}</tbody>
          </table>
        </div> : <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">日報はまだ登録されていません。</p>}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[20rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{creating ? '日報の登録' : editing ? '日報の更新' : '詳細'}</h2>
          {selected && !editing && !creating && <div className="flex gap-2">
            <button type="button" onClick={() => { setForm(formFromDiary(selected)); setEditing(true); setError(''); }} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">編集</button>
            <button type="button" disabled={pending} onClick={remove} className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">削除</button>
          </div>}

            <button type="button" onClick={() => { setSelected(null); setCreating(false); setEditing(false); setError(''); } } className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">閉じる</button></div>
        {creating || editing ? <form onSubmit={submit} className="space-y-4">
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <label className="block text-sm font-medium text-slate-700">日付<input type="date" required value={form.diaryDate} onChange={(event) => setForm({ ...form, diaryDate: event.target.value })} className={inputClass} /></label>
          {textField('todoPlan', '予定')}{textField('todoActual', '実績')}
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-slate-700">楽しみ（予定）<input type="number" step="1" value={form.funPlan} onChange={(event) => setForm({ ...form, funPlan: event.target.value })} className={inputClass} /></label>
            <label className="block text-sm font-medium text-slate-700">楽しみ（実績）<input type="number" step="1" value={form.funActual} onChange={(event) => setForm({ ...form, funActual: event.target.value })} className={inputClass} /></label>
          </div>
          {textField('commentPlan', 'コメント（予定）')}{textField('commentActual', 'コメント（実績）')}
          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={pending} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{pending ? '保存中...' : '保存'}</button>
            <button type="button" onClick={() => { setCreating(false); setEditing(false); setError(''); }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">キャンセル</button>
          </div>
        </form> : selected ? <dl className="space-y-4 text-sm">
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
          <div><dt className="text-slate-500">日付</dt><dd className="mt-1">{selected.diaryDate}</dd></div>
          <div><dt className="text-slate-500">予定</dt><dd className="mt-1 whitespace-pre-wrap">{display(selected.todoPlan)}</dd></div>
          <div><dt className="text-slate-500">実績</dt><dd className="mt-1 whitespace-pre-wrap">{display(selected.todoActual)}</dd></div>
          <div><dt className="text-slate-500">楽しみ（予定 / 実績）</dt><dd className="mt-1">{display(selected.funPlan)} / {display(selected.funActual)}</dd></div>
          <div><dt className="text-slate-500">コメント（予定）</dt><dd className="mt-1 whitespace-pre-wrap">{display(selected.commentPlan)}</dd></div>
          <div><dt className="text-slate-500">コメント（実績）</dt><dd className="mt-1 whitespace-pre-wrap">{display(selected.commentActual)}</dd></div>
          <div><dt className="text-slate-500">最終更新日時</dt><dd className="mt-1">{new Date(selected.updatedAt).toLocaleString('ja-JP')}</dd></div>
        </dl> : <>
          {error && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">{detailLoading ? '詳細を読み込み中...' : '一覧から日報を選択してください。'}</p>
        </>}
      </section>
      </div>
    </div>
  );
}

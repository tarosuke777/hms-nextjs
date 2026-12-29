'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createCodingLog, deleteCodingLog, getCodingLog, updateCodingLog } from './actions';

export interface CodingLogData {
  id: number;
  problemUrl: string;
  solvedDate: string;
  memo: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

const inputClass = 'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

function localDateString() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function CodingLogManagement({ initialLogs }: { initialLogs: CodingLogData[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<CodingLogData | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [problemUrl, setProblemUrl] = useState('');
  const [solvedDate, setSolvedDate] = useState('');
  const [memo, setMemo] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const setForm = (log: CodingLogData) => {
    setProblemUrl(log.problemUrl);
    setSolvedDate(log.solvedDate.slice(0, 10));
    setMemo(log.memo ?? '');
  };

  const startCreate = () => {
    setSelected(null);
    setCreating(true);
    setEditing(false);
    setProblemUrl('');
    setSolvedDate(localDateString());
    setMemo('');
    setError('');
  };

  const selectLog = async (log: CodingLogData) => {
    setSelected(null);
    setCreating(false);
    setEditing(false);
    setError('');
    setDetailLoading(true);
    try {
      const result = await getCodingLog(log.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelected(result.codingLog);
      setForm(result.codingLog);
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
    try {
      const input = { problemUrl, solvedDate, memo };
      const result = creating
        ? await createCodingLog(input)
        : selected
          ? await updateCodingLog(selected.id, { ...input, version: selected.version })
          : null;
      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelected(result.codingLog);
      setForm(result.codingLog);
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
    if (!selected || !window.confirm(`${selected.solvedDate} の Coding Log を削除しますか？`)) return;
    setPending(true);
    setError('');
    try {
      const result = await deleteCodingLog(selected.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelected(null);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '削除に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  const isDetailOpen = creating || editing || selected !== null || detailLoading || Boolean(error);

  return (
    <div className={`grid gap-6 transition-[grid-template-columns] duration-300 ease-in-out grid-cols-1 ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">コーディング履歴一覧</h2>
            <p className="mt-1 text-sm text-slate-500">{initialLogs.length} 件</p>
          </div>
          <button type="button" disabled={detailLoading} onClick={startCreate} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">登録</button>
        </div>
        {initialLogs.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500"><tr><th className="px-3 py-2 font-medium">解決日</th><th className="px-3 py-2 font-medium">問題 URL</th><th className="px-3 py-2 font-medium">メモ</th><th className="px-3 py-2 font-medium">操作</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {initialLogs.map((log) => <tr key={log.id}>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-600">{log.solvedDate}</td>
                  <td className="max-w-72 px-3 py-3"><a href={log.problemUrl} target="_blank" rel="noreferrer" className="break-all font-medium text-blue-600 hover:underline">{log.problemUrl}</a></td>
                  <td className="max-w-64 whitespace-pre-wrap break-words px-3 py-3 text-slate-600">{log.memo || '—'}</td>
                  <td className="px-3 py-3"><button type="button" disabled={detailLoading} onClick={() => selectLog(log)} className="font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50">詳細</button></td>
                </tr>)}
              </tbody>
            </table>
          </div>
        ) : <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">コーディング履歴はまだ登録されていません。</p>}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[20rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{creating ? 'コーディング履歴の登録' : editing ? 'コーディング履歴の更新' : '詳細'}</h2>
          {selected && !editing && !creating && <div className="flex gap-2">
            <button type="button" onClick={() => { setForm(selected); setEditing(true); setError(''); }} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">編集</button>
            <button type="button" disabled={pending} onClick={remove} className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">削除</button>
          </div>}

            <button type="button" onClick={() => { setSelected(null); setCreating(false); setEditing(false); setError(''); } } className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">閉じる</button></div>
        {creating || editing ? <form onSubmit={submit} className="space-y-4">
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <label className="block text-sm font-medium text-slate-700">問題 URL<input type="url" required maxLength={2048} value={problemUrl} onChange={(event) => setProblemUrl(event.target.value)} className={inputClass} /></label>
          <label className="block text-sm font-medium text-slate-700">解決日<input type="date" required value={solvedDate} onChange={(event) => setSolvedDate(event.target.value)} className={inputClass} /></label>
          <label className="block text-sm font-medium text-slate-700">メモ<textarea rows={5} maxLength={2000} value={memo} onChange={(event) => setMemo(event.target.value)} className={inputClass} /></label>
          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={pending} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{pending ? '保存中...' : '保存'}</button>
            <button type="button" onClick={() => { setCreating(false); setEditing(false); setError(''); }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">キャンセル</button>
          </div>
        </form> : selected ? <dl className="space-y-4 text-sm">
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
          <div><dt className="text-slate-500">問題 URL</dt><dd className="mt-1 break-all"><a href={selected.problemUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">{selected.problemUrl}</a></dd></div>
          <div><dt className="text-slate-500">解決日</dt><dd className="mt-1">{selected.solvedDate}</dd></div>
          <div><dt className="text-slate-500">メモ</dt><dd className="mt-1 whitespace-pre-wrap break-words">{selected.memo || '—'}</dd></div>
          <div><dt className="text-slate-500">最終更新日時</dt><dd className="mt-1">{new Date(selected.updatedAt).toLocaleString('ja-JP')}</dd></div>
        </dl> : <>
          {error && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">{detailLoading ? '詳細を読み込み中...' : '一覧からコーディング履歴を選択してください。'}</p>
        </>}
      </section>
      </div>
    </div>
  );
}

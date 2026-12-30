'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createMealLog, deleteMealLog, getMealLog, updateMealLog, type FoodData, type MealLogData } from './actions';

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const blank = () => ({ eatenDate: today(), eatenAt: '', mealType: '', foodId: '', isEstimated: false, note: '' });
const inputClass = 'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';
const mealTypes = [
  { value: 'breakfast', label: '朝食' },
  { value: 'lunch', label: '昼食' },
  { value: 'dinner', label: '夕食' },
  { value: 'snack', label: '間食' },
] as const;
const mealTypeLabel = (value: string | null) => mealTypes.find((item) => item.value === value)?.label ?? value ?? '—';

export default function MealLogManagement({ initialLogs, foods }: { initialLogs: MealLogData[]; foods: FoodData[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<MealLogData | null>(null);
  const [form, setForm] = useState(blank());
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const foodNames = new Map(foods.map((food) => [food.id, food.name]));
  const fill = (log: MealLogData) => setForm({ eatenDate: log.eatenDate.slice(0,10), eatenAt: log.eatenAt ? log.eatenAt.slice(0,16) : '', mealType: log.mealType ?? '', foodId: String(log.foodId), isEstimated: log.isEstimated, note: log.note ?? '' });
  const choose = async (log: MealLogData) => { setError(''); const result = await getMealLog(log.id); if ('error' in result) setError(result.error); else { setSelected(result.value); fill(result.value); setCreating(false); setEditing(false); } };
  const startCreate = () => { setSelected(null); setForm({ ...blank(), foodId: foods[0] ? String(foods[0].id) : '' }); setCreating(true); setEditing(true); setError(''); };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setPending(true); setError('');
    const input = { ...form, foodId: Number(form.foodId), ...(form.eatenAt ? { eatenAt: new Date(form.eatenAt).toISOString() } : {}) };
    try {
      const result = creating ? await createMealLog(input) : selected ? await updateMealLog(selected.id, { ...input, version: selected.version }) : null;
      if (result && 'error' in result) setError(result.error);
      else if (result && 'value' in result) { setSelected(result.value); fill(result.value); setCreating(false); setEditing(false); router.refresh(); }
    } catch (e) { setError(e instanceof Error ? e.message : '食事履歴の保存に失敗しました。'); }
    finally { setPending(false); }
  };
  const remove = async () => {
    if (!selected || !window.confirm(`${selected.eatenDate} の食事履歴を削除しますか？`)) return;
    setPending(true); setError('');
    try { const result = await deleteMealLog(selected.id); if ('error' in result) setError(result.error); else { setSelected(null); setEditing(false); router.refresh(); } }
    catch (e) { setError(e instanceof Error ? e.message : '食事履歴の削除に失敗しました。'); }
    finally { setPending(false); }
  };
  return <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-semibold">食事履歴一覧</h2><p className="mt-1 text-sm text-slate-500">{initialLogs.length} 件</p></div><button type="button" disabled={!foods.length} onClick={startCreate} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">記録を登録</button></div>
      {initialLogs.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b text-xs text-slate-500"><tr><th className="px-3 py-2">日付</th><th className="px-3 py-2">食事</th><th className="px-3 py-2">食品</th><th className="px-3 py-2">推定</th></tr></thead><tbody>{[...initialLogs].sort((a,b) => b.eatenDate.localeCompare(a.eatenDate)).map((log) => <tr key={log.id} className="border-b border-slate-100"><td className="px-3 py-3"><button type="button" onClick={() => void choose(log)} className="font-medium text-blue-700 hover:underline">{log.eatenDate}</button></td><td className="px-3 py-3">{mealTypeLabel(log.mealType)}</td><td className="px-3 py-3">{foodNames.get(log.foodId) ?? `不明 (#${log.foodId})`}</td><td className="px-3 py-3">{log.isEstimated ? 'はい' : 'いいえ'}</td></tr>)}</tbody></table></div> : <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">食事履歴はありません。</p>}</section>
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-semibold">{creating ? '食事記録の登録' : selected ? `${selected.eatenDate} の記録` : '食事履歴の詳細'}</h2>{error && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {editing ? <form onSubmit={submit} className="space-y-3"><label className="block text-sm font-medium">食事日<input required type="date" value={form.eatenDate} onChange={e=>setForm({...form,eatenDate:e.target.value})} className={inputClass}/></label><label className="block text-sm font-medium">食品<select required value={form.foodId} onChange={e=>setForm({...form,foodId:e.target.value})} className={inputClass}><option value="">選択してください</option>{foods.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label><label className="block text-sm font-medium">食事区分<select value={form.mealType} onChange={e=>setForm({...form,mealType:e.target.value})} className={inputClass}><option value="">選択してください</option>{mealTypes.map((item)=><option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label className="block text-sm font-medium">食事時刻<input type="datetime-local" value={form.eatenAt} onChange={e=>setForm({...form,eatenAt:e.target.value})} className={inputClass}/></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isEstimated} onChange={e=>setForm({...form,isEstimated:e.target.checked})}/>栄養値を推定</label><label className="block text-sm font-medium">メモ<textarea rows={3} value={form.note} onChange={e=>setForm({...form,note:e.target.value})} className={inputClass}/></label><div className="flex gap-2"><button disabled={pending} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{pending?'保存中...':'保存'}</button><button type="button" onClick={()=>{setEditing(false);setCreating(false);setError('');}} className="rounded-lg border px-4 py-2 text-sm">キャンセル</button></div></form> : selected ? <><dl className="space-y-3 text-sm"><div><dt className="text-slate-500">食品</dt><dd className="mt-1">{foodNames.get(selected.foodId) ?? `不明 (#${selected.foodId})`}</dd></div><div><dt className="text-slate-500">食事区分 / 時刻</dt><dd className="mt-1">{mealTypeLabel(selected.mealType)} / {selected.eatenAt ? new Date(selected.eatenAt).toLocaleString('ja-JP') : '—'}</dd></div><div><dt className="text-slate-500">推定</dt><dd className="mt-1">{selected.isEstimated?'はい':'いいえ'}</dd></div><div><dt className="text-slate-500">メモ</dt><dd className="mt-1 whitespace-pre-wrap">{selected.note || '—'}</dd></div></dl><div className="mt-5 flex gap-2"><button type="button" onClick={()=>{fill(selected);setEditing(true);}} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">編集</button><button type="button" disabled={pending} onClick={()=>void remove()} className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700">削除</button></div></> : <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">一覧から食事履歴を選択してください。</p>}</section>
  </div>;
}

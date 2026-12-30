'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createFood, deleteFood, getFood, updateFood, type FoodData } from './actions';

const blank = { name: '', caloriesKcal: '', proteinG: '', fatG: '', carbsG: '' };
const inputClass = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';

export default function FoodManagement({ initialFoods }: { initialFoods: FoodData[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<FoodData | null>(null);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const fill = (food: FoodData) => setForm({ name: food.name, caloriesKcal: String(food.caloriesKcal), proteinG: String(food.proteinG), fatG: String(food.fatG), carbsG: String(food.carbsG) });
  const choose = async (food: FoodData) => { setError(''); const result = await getFood(food.id); if ('error' in result) setError(result.error); else { setSelected(result.value); fill(result.value); setEditing(false); setCreating(false); } };
  const startCreate = () => { setSelected(null); setForm(blank); setCreating(true); setEditing(true); setError(''); };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setPending(true); setError('');
    const input = { name: form.name, caloriesKcal: Number(form.caloriesKcal), proteinG: Number(form.proteinG), fatG: Number(form.fatG), carbsG: Number(form.carbsG) };
    try {
      const result = creating ? await createFood(input) : selected ? await updateFood(selected.id, { ...input, version: selected.version }) : null;
      if (result && 'error' in result) setError(result.error);
      else if (result && 'value' in result) { setSelected(result.value); fill(result.value); setCreating(false); setEditing(false); router.refresh(); }
    } catch (e) { setError(e instanceof Error ? e.message : '食品の保存に失敗しました。'); }
    finally { setPending(false); }
  };
  const remove = async () => {
    if (!selected || !window.confirm(`「${selected.name}」を削除しますか？`)) return;
    setPending(true); setError('');
    try { const result = await deleteFood(selected.id); if ('error' in result) setError(result.error); else { setSelected(null); setEditing(false); router.refresh(); } }
    catch (e) { setError(e instanceof Error ? e.message : '食品の削除に失敗しました。'); }
    finally { setPending(false); }
  };
  return <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-semibold">食品マスタ一覧</h2><p className="mt-1 text-sm text-slate-500">{initialFoods.length} 件</p></div><button type="button" onClick={startCreate} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">食品を登録</button></div>
      {initialFoods.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b text-xs text-slate-500"><tr><th className="px-3 py-2">食品名</th><th className="px-3 py-2">kcal</th><th className="px-3 py-2">P / F / C (g)</th></tr></thead><tbody>{initialFoods.map((food) => <tr key={food.id} className="border-b border-slate-100"><td className="px-3 py-3"><button type="button" onClick={() => void choose(food)} className="font-medium text-blue-700 hover:underline">{food.name}</button></td><td className="px-3 py-3">{food.caloriesKcal}</td><td className="px-3 py-3">{food.proteinG} / {food.fatG} / {food.carbsG}</td></tr>)}</tbody></table></div> : <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">食品マスタはありません。</p>}</section>
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-semibold">{creating ? '食品の登録' : selected ? selected.name : '食品の詳細'}</h2>{error && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {editing ? <form onSubmit={submit} className="space-y-3">{([['name','食品名','text'],['caloriesKcal','カロリー (kcal)','number'],['proteinG','たんぱく質 (g)','number'],['fatG','脂質 (g)','number'],['carbsG','炭水化物 (g)','number']] as const).map(([key,label,type]) => <label key={key} className="block text-sm font-medium">{label}<input required type={type} min={type === 'number' ? '0' : undefined} step={type === 'number' ? 'any' : undefined} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={`${inputClass} mt-1`} /></label>)}<div className="flex gap-2"><button disabled={pending} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{pending ? '保存中...' : '保存'}</button><button type="button" onClick={() => { setEditing(false); setCreating(false); setError(''); }} className="rounded-lg border px-4 py-2 text-sm">キャンセル</button></div></form> : selected ? <><dl className="space-y-3 text-sm">{[['カロリー',`${selected.caloriesKcal} kcal`],['たんぱく質',`${selected.proteinG} g`],['脂質',`${selected.fatG} g`],['炭水化物',`${selected.carbsG} g`],['更新日時',new Date(selected.updatedAt).toLocaleString('ja-JP')]].map(([k,v]) => <div key={k}><dt className="text-slate-500">{k}</dt><dd className="mt-1">{v}</dd></div>)}</dl><div className="mt-5 flex gap-2"><button type="button" onClick={() => { fill(selected); setEditing(true); }} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">編集</button><button type="button" disabled={pending} onClick={() => void remove()} className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700">削除</button></div></> : <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">一覧から食品を選択してください。</p>}</section>
  </div>;
}

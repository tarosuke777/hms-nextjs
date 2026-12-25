'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  createBusiness,
  deleteBusiness,
  deleteBusinessCanvas,
  getBusiness,
  getBusinessCanvas,
  saveBusinessCanvas,
  updateBusiness,
} from './actions';

export interface BusinessData {
  id: number;
  name: string;
  genre: string;
  status: string;
  overview: string;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

export interface CanvasData {
  id: number;
  businessId: number;
  customerSegments: string | null;
  valueProposition: string | null;
  channels: string | null;
  customerRelationships: string | null;
  revenueStreams: string | null;
  keyResources: string | null;
  keyActivities: string | null;
  keyPartners: string | null;
  costStructure: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

type BusinessForm = Pick<BusinessData, 'name' | 'genre' | 'status' | 'overview'>;
type CanvasForm = Pick<CanvasData, 'customerSegments' | 'valueProposition' | 'channels' | 'customerRelationships' | 'revenueStreams' | 'keyResources' | 'keyActivities' | 'keyPartners' | 'costStructure'>;

const inputClass = 'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';
const businessGenres = [
  { value: 'SYSTEM_DEV', label: '受託・開発支援' },
  { value: 'MOBILE_APP', label: 'スマホアプリ' },
  { value: 'TECH_MEDIA', label: '技術メディア・アフィリエイト' },
  { value: 'DEV_TOOL', label: '開発・業務効率化ツール' },
  { value: 'SAAS_SERVICE', label: 'SaaS・Webサービス' },
  { value: 'IT_CONSULTING', label: 'ITコンサル・技術支援' },
  { value: 'OTHER', label: 'その他' },
] as const;
const businessStatuses = [
  { value: 'IDEA', label: 'アイデア' },
  { value: 'VALIDATION', label: '検証中' },
  { value: 'OPERATING', label: '運用中' },
  { value: 'WITHDRAWN', label: '撤退' },
] as const;

function businessGenreLabel(value: string) {
  return businessGenres.find((genre) => genre.value === value)?.label ?? value;
}

function businessStatusLabel(value: string) {
  return businessStatuses.find((status) => status.value === value)?.label ?? value;
}

const emptyBusiness: BusinessForm = { name: '', genre: '', status: '', overview: '' };
const emptyCanvas: CanvasForm = {
  customerSegments: '', valueProposition: '', channels: '', customerRelationships: '',
  revenueStreams: '', keyResources: '', keyActivities: '', keyPartners: '', costStructure: '',
};

const canvasFields: Array<{ key: keyof CanvasForm; number: string; label: string; hint: string; layout: string }> = [
  { key: 'keyPartners', number: '8', label: 'パートナー', hint: '仕入先・協業先・外部人材と、連携する理由を書きます。', layout: 'xl:col-start-1 xl:row-span-2' },
  { key: 'keyActivities', number: '7', label: '主要活動', hint: '価値を届けるために欠かせない活動を書きます。', layout: 'xl:col-start-2 xl:row-start-1' },
  { key: 'keyResources', number: '6', label: '経営資源', hint: '必要な人・資金・設備・知識や情報を書きます。', layout: 'xl:col-start-2 xl:row-start-2' },
  { key: 'valueProposition', number: '2', label: '価値提案', hint: '顧客のニーズや課題に、どんな価値で応えるかを書きます。', layout: 'xl:col-start-3 xl:row-span-2' },
  { key: 'customerRelationships', number: '4', label: '顧客との関係', hint: '顧客との接点や支援方法、継続利用の仕組みを書きます。', layout: 'xl:col-start-4 xl:row-start-1' },
  { key: 'channels', number: '3', label: 'チャネル', hint: '認知・評価・購入・提供・購入後の接点を書きます。', layout: 'xl:col-start-4 xl:row-start-2' },
  { key: 'customerSegments', number: '1', label: '顧客セグメント', hint: '対象顧客の属性、ニーズ、悩み、行動を具体化します。', layout: 'xl:col-start-5 xl:row-span-2' },
  { key: 'costStructure', number: '9', label: 'コスト構造', hint: '主な固定費・変動費と、コストが発生する活動を書きます。', layout: '' },
  { key: 'revenueStreams', number: '5', label: '収益の流れ', hint: '収益源・価格・支払い方法を書きます。', layout: '' },
];

function businessFormFrom(value: BusinessData): BusinessForm {
  return { name: value.name, genre: value.genre, status: value.status, overview: value.overview };
}

function canvasFormFrom(value: CanvasData | null): CanvasForm {
  if (!value) return { ...emptyCanvas };
  return {
    customerSegments: value.customerSegments ?? '',
    valueProposition: value.valueProposition ?? '',
    channels: value.channels ?? '',
    customerRelationships: value.customerRelationships ?? '',
    revenueStreams: value.revenueStreams ?? '',
    keyResources: value.keyResources ?? '',
    keyActivities: value.keyActivities ?? '',
    keyPartners: value.keyPartners ?? '',
    costStructure: value.costStructure ?? '',
  };
}

export default function BusinessManagement({ initialBusinesses }: { initialBusinesses: BusinessData[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<BusinessData | null>(null);
  const [canvas, setCanvas] = useState<CanvasData | null>(null);
  const [businessForm, setBusinessForm] = useState<BusinessForm>({ ...emptyBusiness });
  const [canvasForm, setCanvasForm] = useState<CanvasForm>({ ...emptyCanvas });
  const [creating, setCreating] = useState(false);
  const [editingBusiness, setEditingBusiness] = useState(false);
  const [editingCanvas, setEditingCanvas] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const startCreate = () => {
    setSelected(null);
    setCanvas(null);
    setCreating(true);
    setEditingBusiness(false);
    setEditingCanvas(false);
    setBusinessForm({ ...emptyBusiness });
    setError('');
  };

  const selectBusiness = async (item: BusinessData) => {
    setSelected(null);
    setCanvas(null);
    setCreating(false);
    setEditingBusiness(false);
    setEditingCanvas(false);
    setError('');
    setDetailLoading(true);
    try {
      const [businessResult, canvasResult] = await Promise.all([getBusiness(item.id), getBusinessCanvas(item.id)]);
      if ('error' in businessResult) {
        setError(businessResult.error);
        return;
      }
      if ('error' in canvasResult) {
        setError(canvasResult.error);
        return;
      }
      setSelected(businessResult.business);
      setBusinessForm(businessFormFrom(businessResult.business));
      setCanvas(canvasResult.canvas);
      setCanvasForm(canvasFormFrom(canvasResult.canvas));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '事業情報を取得できませんでした。');
    } finally {
      setDetailLoading(false);
    }
  };

  const submitBusiness = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const result = creating
        ? await createBusiness(businessForm)
        : selected
          ? await updateBusiness(selected.id, { ...businessForm, version: selected.version })
          : null;
      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelected(result.business);
      setBusinessForm(businessFormFrom(result.business));
      setCreating(false);
      setEditingBusiness(false);
      setCanvas(null);
      setCanvasForm({ ...emptyCanvas });
      setEditingCanvas(true);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '事業を保存できませんでした。');
    } finally {
      setPending(false);
    }
  };

  const removeBusiness = async () => {
    if (!selected || !window.confirm(`「${selected.name}」を削除しますか？`)) return;
    setPending(true);
    setError('');
    try {
      const result = await deleteBusiness(selected.id);
      if ('error' in result) setError(result.error);
      else {
        setSelected(null);
        setCanvas(null);
        router.refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '事業を削除できませんでした。');
    } finally {
      setPending(false);
    }
  };

  const submitCanvas = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    setPending(true);
    setError('');
    try {
      const result = await saveBusinessCanvas(selected.id, canvasForm, canvas?.version);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setCanvas(result.canvas);
      setCanvasForm(canvasFormFrom(result.canvas));
      setEditingCanvas(false);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'キャンバスを保存できませんでした。');
    } finally {
      setPending(false);
    }
  };

  const removeCanvas = async () => {
    if (!selected || !canvas || !window.confirm('このビジネスモデルキャンバスを削除しますか？')) return;
    setPending(true);
    setError('');
    try {
      const result = await deleteBusinessCanvas(selected.id);
      if ('error' in result) setError(result.error);
      else {
        setCanvas(null);
        setCanvasForm({ ...emptyCanvas });
        setEditingCanvas(true);
        router.refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'キャンバスを削除できませんでした。');
    } finally {
      setPending(false);
    }
  };

  const field = (key: keyof BusinessForm, label: string, required = false) => (
    <label className="block text-sm font-medium text-slate-700">{label}
      {key === 'genre' ? <select required={required} value={businessForm.genre} onChange={(event) => setBusinessForm({ ...businessForm, genre: event.target.value })} className={inputClass}>
        <option value="" disabled>ジャンルを選択してください</option>
        {businessGenres.map((genre) => <option key={genre.value} value={genre.value}>{genre.label}</option>)}
      </select> : key === 'status' ? <select required={required} value={businessForm.status} onChange={(event) => setBusinessForm({ ...businessForm, status: event.target.value })} className={inputClass}>
        <option value="" disabled>ステータスを選択してください</option>
        {businessStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
      </select> : key === 'overview' ? <textarea rows={3} required={required} value={businessForm[key]} onChange={(event) => setBusinessForm({ ...businessForm, [key]: event.target.value })} className={inputClass} /> :
        <input required={required} value={businessForm[key]} onChange={(event) => setBusinessForm({ ...businessForm, [key]: event.target.value })} className={inputClass} />}
    </label>
  );

  const renderCanvasField = (item: (typeof canvasFields)[number]) => (
    <label key={item.key} className={`flex min-h-56 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${item.layout}`}>
      <span className="flex items-center gap-2 text-base font-semibold text-slate-900">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">{item.number}</span>
        {item.label}
      </span>
      <span className="mt-2 text-xs leading-relaxed text-slate-500">{item.hint}</span>
      {editingCanvas ? <textarea aria-label={item.label} rows={5} value={canvasForm[item.key] ?? ''} onChange={(event) => setCanvasForm({ ...canvasForm, [item.key]: event.target.value })} className="mt-3 min-h-32 flex-1 resize-y rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm font-normal text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" /> :
        <span className="mt-3 flex-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{canvasForm[item.key] || <span className="text-slate-400">未入力</span>}</span>}
    </label>
  );

  return <div className="space-y-6">
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div><h2 className="text-lg font-semibold">事業一覧</h2><p className="mt-1 text-sm text-slate-500">{initialBusinesses.length} 件</p></div>
        <button type="button" disabled={detailLoading} onClick={startCreate} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">事業を登録</button>
      </div>
      {initialBusinesses.length ? <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs text-slate-500"><tr><th className="px-3 py-2 font-medium">事業名</th><th className="px-3 py-2 font-medium">ジャンル</th><th className="px-3 py-2 font-medium">ステータス</th><th className="px-3 py-2 font-medium">操作</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{initialBusinesses.map((business) => <tr key={business.id}>
            <td className="px-3 py-3 font-medium text-slate-800">{business.name}</td><td className="px-3 py-3 text-slate-600">{businessGenreLabel(business.genre)}</td><td className="px-3 py-3 text-slate-600">{businessStatusLabel(business.status)}</td>
            <td className="px-3 py-3"><button type="button" disabled={detailLoading} onClick={() => selectBusiness(business)} className="font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50">詳細・キャンバス</button></td>
          </tr>)}</tbody>
        </table>
      </div> : <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">事業はまだ登録されていません。</p>}
    </section>

    {creating || editingBusiness ? <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-5 text-lg font-semibold">{creating ? '事業の登録' : '事業情報の編集'}</h2>
      <form onSubmit={submitBusiness} className="grid gap-4 md:grid-cols-2">
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 md:col-span-2">{error}</p>}
        {field('name', '事業名', true)}{field('genre', 'ジャンル', true)}{field('status', 'ステータス', true)}{field('overview', '事業概要', true)}
        <div className="flex gap-2 md:col-span-2"><button type="submit" disabled={pending} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{pending ? '保存中...' : '保存'}</button><button type="button" onClick={() => { setCreating(false); setEditingBusiness(false); setError(''); }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">キャンセル</button></div>
      </form>
    </section> : null}

    {selected && !editingBusiness && <>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-sm text-slate-500">事業詳細</p><h2 className="text-xl font-semibold">{selected.name}</h2></div>
          <div className="flex gap-2"><button type="button" onClick={() => { setBusinessForm(businessFormFrom(selected)); setEditingBusiness(true); setEditingCanvas(false); setError(''); }} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">事業情報を編集</button><button type="button" disabled={pending} onClick={removeBusiness} className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">事業を削除</button></div>
        </div>
        <dl className="grid gap-4 text-sm md:grid-cols-3"><div><dt className="text-slate-500">ジャンル</dt><dd className="mt-1">{businessGenreLabel(selected.genre)}</dd></div><div><dt className="text-slate-500">ステータス</dt><dd className="mt-1">{businessStatusLabel(selected.status)}</dd></div><div className="md:col-span-3"><dt className="text-slate-500">事業概要</dt><dd className="mt-1 whitespace-pre-wrap">{selected.overview}</dd></div></dl>
      </section>

      <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Business Model Canvas</p><h2 className="mt-1 text-xl font-semibold">ビジネスモデルキャンバス</h2><p className="mt-1 text-sm text-slate-500">9つの要素を一枚のシートに整理します。</p></div>
          <div className="flex gap-2">{!editingCanvas && <button type="button" onClick={() => { setCanvasForm(canvasFormFrom(canvas)); setEditingCanvas(true); setError(''); }} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">{canvas ? 'キャンバスを編集' : 'キャンバスを作成'}</button>}{canvas && <button type="button" disabled={pending} onClick={removeCanvas} className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">キャンバスを削除</button>}</div>
        </div>
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <form onSubmit={submitCanvas}>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5 xl:grid-rows-[minmax(16rem,1fr)_minmax(16rem,1fr)]">
            {canvasFields.slice(0, 7).map(renderCanvasField)}
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">{canvasFields.slice(7).map(renderCanvasField)}</div>
          {editingCanvas && <div className="mt-4 flex gap-2"><button type="submit" disabled={pending} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{pending ? '保存中...' : canvas ? 'キャンバスを更新' : 'キャンバスを保存'}</button><button type="button" onClick={() => { setEditingCanvas(false); setCanvasForm(canvasFormFrom(canvas)); setError(''); }} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">キャンセル</button></div>}
        </form>
      </section>
    </>}

    {!creating && !selected && !editingBusiness && <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">{detailLoading ? '事業情報を読み込み中...' : '一覧から事業を選択すると詳細とキャンバスを表示します。'}</p>}
  </div>;
}

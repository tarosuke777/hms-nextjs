'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  createCompany,
  deleteCompany,
  getCompany,
  updateCompany,
} from './actions';

export interface CompanyData {
  id: number;
  name: string;
  note: string | null;
  jobApplicationHistory: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

interface CompanyManagementProps {
  initialCompanies: CompanyData[];
}

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

export default function CompanyManagement({
  initialCompanies,
}: CompanyManagementProps) {
  const router = useRouter();
  const [selectedCompany, setSelectedCompany] =
    useState<CompanyData | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [jobApplicationHistory, setJobApplicationHistory] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const resetForm = (company?: CompanyData) => {
    setName(company?.name ?? '');
    setNote(company?.note ?? '');
    setJobApplicationHistory(company?.jobApplicationHistory ?? '');
  };

  const startCreate = () => {
    setSelectedCompany(null);
    setIsCreating(true);
    setIsEditing(false);
    resetForm();
    setError('');
  };

  const selectCompany = async (company: CompanyData) => {
    setSelectedCompany(null);
    setIsCreating(false);
    setIsEditing(false);
    setError('');
    setDetailLoading(true);

    try {
      const result = await getCompany(company.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedCompany(result.company);
      resetForm(result.company);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : '企業詳細の取得に失敗しました。',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const startEditing = () => {
    if (!selectedCompany) return;
    resetForm(selectedCompany);
    setIsEditing(true);
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');

    try {
      const result = isCreating
        ? await createCompany({ name, note, jobApplicationHistory })
        : selectedCompany
          ? await updateCompany(selectedCompany.id, {
              name,
              note,
              jobApplicationHistory,
              version: selectedCompany.version,
            })
          : null;

      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }

      setSelectedCompany(result.company);
      resetForm(result.company);
      setIsCreating(false);
      setIsEditing(false);
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : '通信に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const handleDelete = async () => {
    if (
      !selectedCompany ||
      !window.confirm(`「${selectedCompany.name}」を削除しますか？`)
    ) {
      return;
    }

    setPending(true);
    setError('');
    try {
      const result = await deleteCompany(selectedCompany.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedCompany(null);
      resetForm();
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : '企業の削除に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const isDetailOpen = isCreating || isEditing || selectedCompany !== null || detailLoading || Boolean(error);

  return (
    <div className={`grid grid-cols-1 gap-6 transition-[grid-template-columns] duration-300 ease-in-out ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">企業一覧</h2>
            <p className="mt-1 text-sm text-slate-500">
              {initialCompanies.length} 件
            </p>
          </div>
          <button
            type="button"
            onClick={startCreate}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            登録
          </button>
        </div>

        {initialCompanies.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">ID</th>
                  <th className="px-3 py-2 font-medium">企業名</th>
                  <th className="px-3 py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialCompanies.map((company) => (
                  <tr key={company.id}>
                    <td className="px-3 py-3 text-slate-500">{company.id}</td>
                    <td className="px-3 py-3 font-medium text-slate-800">
                      {company.name}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={detailLoading}
                        onClick={() => selectCompany(company)}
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
            企業はまだ登録されていません。
          </p>
        )}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[18rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {isCreating ? '企業登録' : isEditing ? '企業更新' : '企業詳細'}
          </h2>
          {selectedCompany && !isEditing && !isCreating && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={startEditing}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                編集
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={handleDelete}
                className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                削除
              </button>
            </div>
          )}

            <button type="button" onClick={() => { setSelectedCompany(null); setIsCreating(false); setIsEditing(false); setError(''); } } className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">閉じる</button></div>

        {isCreating || isEditing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <label className="block text-sm font-medium text-slate-700">
              企業名
              <input
                required
                minLength={1}
                maxLength={255}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              メモ
              <textarea
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              応募履歴
              <textarea
                rows={5}
                value={jobApplicationHistory}
                onChange={(event) =>
                  setJobApplicationHistory(event.target.value)
                }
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
                  setIsCreating(false);
                  setIsEditing(false);
                  setError('');
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                キャンセル
              </button>
            </div>
          </form>
        ) : selectedCompany ? (
          <dl className="space-y-4 text-sm">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
                {error}
              </p>
            )}
            <div>
              <dt className="text-slate-500">企業ID</dt>
              <dd className="mt-1 font-medium">{selectedCompany.id}</dd>
            </div>
            <div>
              <dt className="text-slate-500">企業名</dt>
              <dd className="mt-1 font-medium">{selectedCompany.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">メモ</dt>
              <dd className="mt-1 whitespace-pre-wrap">
                {selectedCompany.note || '未設定'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">応募履歴</dt>
              <dd className="mt-1 whitespace-pre-wrap">
                {selectedCompany.jobApplicationHistory || '未設定'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">作成日時 / 作成者ID</dt>
              <dd className="mt-1">
                {new Date(selectedCompany.createdAt).toLocaleString('ja-JP')} /{' '}
                {selectedCompany.createdBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">最終更新日時 / 更新者ID</dt>
              <dd className="mt-1">
                {new Date(selectedCompany.updatedAt).toLocaleString('ja-JP')} /{' '}
                {selectedCompany.updatedBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">バージョン</dt>
              <dd className="mt-1">{selectedCompany.version}</dd>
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
                ? '企業詳細を読み込み中...'
                : '一覧から企業を選択してください。'}
            </p>
          </>
        )}
      </section>
      </div>
    </div>
  );
}

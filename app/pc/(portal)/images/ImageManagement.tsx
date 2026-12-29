'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createImage, deleteImage, updateImage } from './actions';

export interface ImageData {
  id: number;
  fileName: string;
  genre: string | null;
  name: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

export default function ImageManagement({
  initialImages,
  initialGenre,
}: {
  initialImages: ImageData[];
  initialGenre: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<ImageData | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const [name, setName] = useState('');
  const [genre, setGenre] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [expandedImage, setExpandedImage] = useState<ImageData | null>(null);

  useEffect(() => () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  const selectImageFile = (file: File | null) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const nextPreviewUrl = file ? URL.createObjectURL(file) : null;
    previewUrlRef.current = nextPreviewUrl;
    setPreviewUrl(nextPreviewUrl);
    setSelectedFile(file);
  };

  const startCreate = () => {
    setSelected(null);
    setIsCreating(true);
    setIsEditing(false);
    selectImageFile(null);
    setName('');
    setGenre('');
    setError('');
  };

  const startEdit = () => {
    if (!selected) return;
    setName(selected.name ?? '');
    setGenre(selected.genre ?? '');
    setIsEditing(true);
    setError('');
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      let result;
      if (isCreating) {
        if (!selectedFile) {
          setError('画像ファイルを選択してください。');
          return;
        }
        const formData = new FormData();
        formData.append('myImage', selectedFile);
        const uploadResponse = await fetch('/media/images/', {
          method: 'POST',
          body: formData,
        });
        if (!uploadResponse.ok) {
          const detail = (await uploadResponse.text()).trim();
          throw new Error(detail || `画像アップロードに失敗しました (HTTP ${uploadResponse.status})`);
        }
        const uploadedFileName = (await uploadResponse.text()).trim();
        if (!uploadedFileName) {
          throw new Error('画像アップロード先からファイル名が返りませんでした。');
        }
        result = await createImage({ fileName: uploadedFileName, name, genre });
      } else if (selected) {
        result = await updateImage(selected.id, { name, genre, version: selected.version });
      } else {
        return;
      }
      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelected(result.image);
      setIsCreating(false);
      setIsEditing(false);
      selectImageFile(null);
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : '画像の保存に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    if (!selected || !window.confirm(`「${selected.name || selected.fileName}」を削除しますか？`)) return;
    setPending(true);
    setError('');
    try {
      const result = await deleteImage(selected.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelected(null);
      setIsEditing(false);
      router.refresh();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : '画像の削除に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  const isDetailOpen =
    isCreating || isEditing || selected !== null || Boolean(error);

  return (
    <div className={`grid grid-cols-1 gap-6 transition-[grid-template-columns] duration-300 ease-in-out ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">画像一覧</h2>
            <p className="mt-1 text-sm text-slate-500">{initialImages.length} 件</p>
          </div>
          <button type="button" onClick={startCreate} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            登録
          </button>
        </div>
        <form action="/pc/images" method="get" className="mb-4 flex items-end gap-3">
          <label className="block max-w-xs flex-1 text-sm font-medium text-slate-700">
            ジャンルで絞り込み
            <select name="genre" defaultValue={initialGenre} className={inputClass}>
              <option value="">すべて</option>
              <option value="photo">写真</option>
              <option value="illust">イラスト</option>
            </select>
          </label>
          <button type="submit" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">絞り込む</button>
        </form>
        {initialImages.length ? (
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
            {initialImages.map((image) => (
              <button
                key={image.id}
                type="button"
                onClick={() => { setSelected(image); setIsCreating(false); setIsEditing(false); setError(''); }}
                className={`overflow-hidden rounded-lg border text-left transition hover:border-blue-400 ${selected?.id === image.id ? 'border-blue-500 ring-2 ring-blue-100' : 'border-slate-200'}`}
              >
                <img
                  src={`/media/images/${encodeURIComponent(image.fileName)}`}
                  alt={image.name || image.fileName}
                  loading="lazy"
                  className="h-40 w-full bg-slate-100 object-contain"
                />
                <span className="block truncate px-3 pt-2 text-sm font-medium text-slate-800">{image.name || image.fileName}</span>
                <span className="block truncate px-3 pb-2 pt-1 text-xs text-slate-500">{image.genre || 'ジャンル未設定'}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">画像はまだ登録されていません。</p>
        )}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[18rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{isCreating ? '画像登録' : isEditing ? '画像更新' : '詳細'}</h2>
          {selected && !isEditing && !isCreating && (
            <div className="flex gap-2">
              <button type="button" onClick={startEdit} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">編集</button>
              <button type="button" disabled={pending} onClick={remove} className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">削除</button>
            </div>
          )}

            <button type="button" onClick={() => { setSelected(null); setIsCreating(false); setIsEditing(false); setError(''); } } className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">閉じる</button></div>
        {(isCreating || isEditing) ? (
          <form onSubmit={save} className="space-y-4">
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            {isCreating && (
              <label className="block text-sm font-medium text-slate-700">
                画像ファイル
                <input required type="file" accept="image/*" onChange={(event) => selectImageFile(event.target.files?.[0] ?? null)} className={inputClass} />
                <span className="mt-1 block text-xs font-normal text-slate-500">選択したファイルをアップロードして登録します。</span>
              </label>
            )}
            {isCreating && selectedFile && previewUrl && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-xs font-medium text-slate-600">プレビュー</p>
                <img src={previewUrl} alt={`${selectedFile.name} のプレビュー`} className="max-h-64 w-full rounded-md object-contain" />
              </div>
            )}
            <label className="block text-sm font-medium text-slate-700">
              名前
              <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              ジャンル
              <select value={genre} onChange={(event) => setGenre(event.target.value)} className={inputClass}>
                <option value="">未設定</option>
                <option value="photo">写真</option>
                <option value="illust">イラスト</option>
              </select>
            </label>
            <div className="flex gap-2 pt-2">
              <button type="submit" disabled={pending} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{pending ? '保存中...' : '保存'}</button>
              <button type="button" onClick={() => { setIsCreating(false); setIsEditing(false); selectImageFile(null); setError(''); }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">キャンセル</button>
            </div>
          </form>
        ) : selected ? (
          <div>
            {error && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button type="button" onClick={() => setExpandedImage(selected)} aria-label="画像を拡大表示" className="mb-5 block w-full cursor-zoom-in">
              <img src={`/media/images/${encodeURIComponent(selected.fileName)}`} alt={selected.name || selected.fileName} className="max-h-72 w-full rounded-lg bg-slate-100 object-contain" />
            </button>
            <dl className="space-y-3 text-sm">
              <div><dt className="text-slate-500">画像ID</dt><dd className="mt-1 font-medium">{selected.id}</dd></div>
              <div><dt className="text-slate-500">名前</dt><dd className="mt-1 font-medium">{selected.name || '未設定'}</dd></div>
              <div><dt className="text-slate-500">ファイル名</dt><dd className="mt-1 break-all">{selected.fileName}</dd></div>
              <div><dt className="text-slate-500">ジャンル</dt><dd className="mt-1">{selected.genre === 'photo' ? '写真' : selected.genre === 'illust' ? 'イラスト' : selected.genre || '未設定'}</dd></div>
              <div><dt className="text-slate-500">バージョン</dt><dd className="mt-1">{selected.version}</dd></div>
            </dl>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">一覧から画像を選択してください。</p>
        )}
      </section>
      </div>
      {expandedImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={expandedImage.name || expandedImage.fileName}
          onClick={() => setExpandedImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6"
        >
          <button
            type="button"
            aria-label="拡大表示を閉じる"
            onClick={() => setExpandedImage(null)}
            className="absolute right-5 top-4 rounded-full bg-white/15 px-4 py-2 text-2xl text-white hover:bg-white/25"
          >
            ×
          </button>
          <img
            src={`/media/images/${encodeURIComponent(expandedImage.fileName)}`}
            alt={expandedImage.name || expandedImage.fileName}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] max-w-[90vw] object-contain"
          />
        </div>
      )}
    </div>
  );
}

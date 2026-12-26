'use client';

import { useState, useTransition } from 'react';
import { updateGameVideo } from '@/app/pc/(portal)/game-videos/actions';

interface GameVideoEditFormProps {
  id: number;
  title: string;
  name: string | null;
  version: number;
}

export default function GameVideoEditForm({
  id,
  title: initialTitle,
  name: initialName,
  version,
}: GameVideoEditFormProps) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(initialTitle);
  const [name, setName] = useState(initialName ?? '');
  const [currentVersion, setCurrentVersion] = useState(version);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    startTransition(async () => {
      const result = await updateGameVideo(id, {
        title,
        name,
        version: currentVersion,
      });
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setTitle(result.gameVideo.title);
      setName(result.gameVideo.name ?? '');
      setCurrentVersion(result.gameVideo.version);
      setEditing(false);
    });
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
      >
        編集
      </button>
    );
  }

  return (
    <form onSubmit={save} className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3">
      <label className="block text-xs font-semibold text-slate-600">
        タイトル
        <input
          required
          maxLength={255}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900"
        />
      </label>
      <label className="block text-xs font-semibold text-slate-600">
        動画名
        <input
          maxLength={255}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900"
        />
      </label>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          disabled={isPending}
          onClick={() => {
            setError('');
            setEditing(false);
          }}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
        >
          キャンセル
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
        >
          {isPending ? '保存中…' : '保存'}
        </button>
      </div>
    </form>
  );
}

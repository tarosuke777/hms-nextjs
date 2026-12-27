import Link from 'next/link';
import GameVideoEditForm from '@/components/GameVideoEditForm';

export interface GameVideo {
  id: number;
  title: string;
  name: string | null;
  fileName: string;
  createdAt: string | null;
  updatedAt: string | null;
  videoUrl: string;
  version: number;
}

export interface GameVideoPageData {
  content: GameVideo[] | null;
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

interface GameVideoCatalogProps {
  result: GameVideoPageData;
  title: string;
  name: string;
  path: string;
  titleOptions: string[];
  titleOptionsError?: string;
  nameOptions: string[];
  nameOptionsError?: string;
}

function getPageHref(
  path: string,
  page: number,
  title: string,
  name: string,
) {
  const params = new URLSearchParams({ page: String(page) });
  if (title) params.set('title', title);
  if (name) params.set('name', name);
  return `${path}?${params.toString()}`;
}

export default function GameVideoCatalog({
  result,
  title,
  name,
  path,
  titleOptions,
  titleOptionsError,
  nameOptions,
  nameOptionsError,
}: GameVideoCatalogProps) {
  const videos = result.content ?? [];

  return (
    <div className="space-y-4">
      <form
        action={path}
        method="get"
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_1fr_auto]"
      >
        <label className="block text-xs font-semibold text-slate-600">
          タイトル
          <input
            name="title"
            type="search"
            defaultValue={title}
            list="game-video-title-options"
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <datalist id="game-video-title-options">
            {titleOptions.map((option) => (
              <option key={option} value={option} />
            ))}
          </datalist>
        </label>
        <label className="block text-xs font-semibold text-slate-600">
          動画名
          <input
            name="name"
            type="search"
            defaultValue={name}
            list="game-video-name-options"
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <datalist id="game-video-name-options">
            {nameOptions.map((option) => (
              <option key={option} value={option} />
            ))}
          </datalist>
        </label>
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            検索
          </button>
          <Link
            href={path}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            クリア
          </Link>
        </div>
        {titleOptionsError && (
          <p role="alert" className="text-xs text-amber-700 md:col-span-3">
            タイトル候補を取得できませんでした。入力したタイトルで検索できます。
            （{titleOptionsError}）
          </p>
        )}
        {nameOptionsError && (
          <p role="alert" className="text-xs text-amber-700 md:col-span-3">
            動画名候補を取得できませんでした。入力した動画名で検索できます。
            （{nameOptionsError}）
          </p>
        )}
      </form>

      {videos.length > 0 ? (
        <section
          aria-label="ゲーム動画一覧"
          className="grid gap-4 md:grid-cols-2"
        >
          {videos.map((video) => (
            <article
              key={video.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="p-4 pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-blue-600">
                      {video.title}
                    </p>
                    <h2 className="mt-1 text-base font-semibold text-slate-800">
                      {video.name || video.fileName}
                    </h2>
                  </div>
                  <GameVideoEditForm
                    id={video.id}
                    title={video.title}
                    name={video.name}
                    version={video.version}
                  />
                </div>
                <p className="mt-1 break-all text-xs text-slate-500">
                  {video.fileName}
                </p>
              </div>
              <video
                controls
                playsInline
                preload="metadata"
                className="block aspect-video w-full bg-black object-contain"
                aria-label={`${video.title} ${video.name ?? video.fileName}`}
              >
                <source
                  src={`/media/videos/${encodeURIComponent(video.fileName)}`}
                  type="video/mp4"
                />
                このブラウザーは動画再生に対応していません。
              </video>
              <div className="px-4 py-3 text-xs text-slate-500">
                {video.createdAt
                  ? new Date(video.createdAt).toLocaleString('ja-JP')
                  : `動画ID: ${video.id}`}
              </div>
            </article>
          ))}
        </section>
      ) : (
        <p className="rounded-xl border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500 shadow-sm">
          条件に一致するゲーム動画がありません。
        </p>
      )}

      {result.totalPages > 1 && (
        <nav
          aria-label="ゲーム動画ページ"
          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
        >
          {result.first ? (
            <span className="px-3 py-2 text-sm text-slate-300">前へ</span>
          ) : (
            <Link
              href={getPageHref(path, result.number - 1, title, name)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
            >
              前へ
            </Link>
          )}
          <span className="text-sm text-slate-600">
            {result.number + 1} / {result.totalPages}
          </span>
          {result.last ? (
            <span className="px-3 py-2 text-sm text-slate-300">次へ</span>
          ) : (
            <Link
              href={getPageHref(path, result.number + 1, title, name)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
            >
              次へ
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}

import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import GameVideoCatalog, {
  type GameVideoPageData,
} from '@/components/GameVideoCatalog';

type SearchParams = {
  page?: string | string[];
  title?: string | string[];
  name?: string | string[];
};

function getSingleValue(value: string | string[] | undefined) {
  return typeof value === 'string' ? value : '';
}

export default async function GameVideosPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { page: rawPage, title: rawTitle, name: rawName } = await searchParams;
  const page =
    rawPage === undefined
      ? 0
      : typeof rawPage === 'string' &&
          /^(0|[1-9]\d*)$/.test(rawPage) &&
          Number.isSafeInteger(Number(rawPage))
        ? Number(rawPage)
        : null;

  if (page === null) redirect('/game-videos');

  const title = getSingleValue(rawTitle);
  const name = getSingleValue(rawName);
  const params = new URLSearchParams({
    page: String(page),
    size: '10',
  });
  if (title) params.set('title', title);
  if (name) params.set('name', name);

  const [response, titlesResponse, namesResponse] = await Promise.all([
    bffFetch(`/game-videos?${params.toString()}`),
    bffFetch('/game-videos/titles'),
    bffFetch(
      `/game-videos/names${title ? `?title=${encodeURIComponent(title)}` : ''}`,
    ),
  ]);
  if (
    response.status === 401 ||
    titlesResponse.status === 401 ||
    namesResponse.status === 401
  ) {
    redirect('/login');
  }

  if (!response.ok) {
    return (
      <div className="min-h-screen bg-slate-100 pb-20">
        <main className="mx-auto max-w-lg p-4">
          <h1 className="mb-4 text-xl font-bold text-slate-800">ゲーム動画</h1>
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            ゲーム動画を取得できませんでした (HTTP {response.status})。
          </p>
        </main>
      </div>
    );
  }

  const result = (await response.json()) as GameVideoPageData;
  const titleOptions = titlesResponse.ok
    ? (((await titlesResponse.json()) as string[] | null) ?? [])
    : [];
  const titleOptionsError = titlesResponse.ok
    ? undefined
    : `HTTP ${titlesResponse.status}`;
  const nameOptions = namesResponse.ok
    ? (((await namesResponse.json()) as string[] | null) ?? [])
    : [];
  const nameOptionsError = namesResponse.ok
    ? undefined
    : `HTTP ${namesResponse.status}`;

  return (
    <div className="min-h-screen bg-slate-100 pb-20">
      <main className="mx-auto max-w-lg space-y-4 p-4">
        <header className="pt-2">
          <h1 className="text-xl font-bold text-slate-800">ゲーム動画</h1>
          <p className="mt-1 text-xs text-slate-500">
            {result.totalElements} 件の動画
          </p>
        </header>
        <GameVideoCatalog
          result={result}
          title={title}
          name={name}
          path="/game-videos"
          titleOptions={titleOptions}
          titleOptionsError={titleOptionsError}
          nameOptions={nameOptions}
          nameOptionsError={nameOptionsError}
        />
      </main>
    </div>
  );
}

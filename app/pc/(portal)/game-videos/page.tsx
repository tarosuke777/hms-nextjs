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

export default async function PcGameVideosPage({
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

  if (page === null) redirect('/pc/game-videos');

  const title = getSingleValue(rawTitle);
  const name = getSingleValue(rawName);
  const params = new URLSearchParams({
    page: String(page),
    size: '20',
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
    redirect('/pc/login');
  }

  if (!response.ok) {
    return (
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">ゲーム動画</h1>
        <p role="alert" className="mt-3 text-red-700">
          ゲーム動画を取得できませんでした (HTTP {response.status})。
        </p>
      </section>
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
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">
          MANAGEMENT PORTAL
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">ゲーム動画</h1>
        <p className="mt-2 text-sm text-slate-500">
          {result.totalElements} 件のゲーム動画を再生できます。
        </p>
      </div>
      <GameVideoCatalog
        result={result}
        title={title}
        name={name}
        path="/pc/game-videos"
        titleOptions={titleOptions}
        titleOptionsError={titleOptionsError}
        nameOptions={nameOptions}
        nameOptionsError={nameOptionsError}
      />
    </section>
  );
}

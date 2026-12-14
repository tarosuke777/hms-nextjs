import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import { type CastData } from './CastManagement';
import { type MovieData, type MovieGenre } from './MovieManagement';
import MovieManagementTabs, { type ManagementTab } from './MovieManagementTabs';

export default async function PcMoviesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { tab } = await searchParams;
  const initialTab: ManagementTab = tab === 'casts' ? 'casts' : 'movies';
  const [moviesResponse, castsResponse, genresResponse] = await Promise.all([
    bffFetch('/movies'),
    bffFetch('/casts'),
    bffFetch('/movie-genres'),
  ]);

  if (
    moviesResponse.status === 401 ||
    castsResponse.status === 401 ||
    genresResponse.status === 401
  ) {
    redirect('/pc/login');
  }

  if (!moviesResponse.ok || !castsResponse.ok || !genresResponse.ok) {
    const failedResponse = !moviesResponse.ok
      ? moviesResponse
      : !castsResponse.ok
        ? castsResponse
        : genresResponse;
    return (
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">動画の管理</h1>
        <p role="alert" className="mt-3 text-red-700">
          動画・出演者・ジャンル一覧を取得できませんでした (HTTP{' '}
          {failedResponse.status})。
        </p>
      </section>
    );
  }

  const [movies, casts, genres] = await Promise.all([
    moviesResponse.json() as Promise<MovieData[] | null>,
    castsResponse.json() as Promise<CastData[] | null>,
    genresResponse.json() as Promise<MovieGenre[] | null>,
  ]);

  return (
    <section>
      <div className="mb-6">
        <p className="mb-2 text-sm font-medium text-blue-600">
          MANAGEMENT PORTAL
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">動画の管理</h1>
        <p className="mt-2 text-sm text-slate-500">
          動画と出演者の登録、参照、更新、削除を行います。
        </p>
      </div>
      <MovieManagementTabs
        initialTab={initialTab}
        movies={movies ?? []}
        casts={casts ?? []}
        genres={genres ?? []}
      />
    </section>
  );
}

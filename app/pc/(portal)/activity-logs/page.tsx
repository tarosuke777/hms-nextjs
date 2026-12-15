import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import ActivityLogManagement, {
  type ActivityLogData,
  type ActivityLogTargetType,
  type TargetOption,
} from './ActivityLogManagement';

export default async function PcActivityLogsPage() {
  const [
    logsResponse,
    targetTypesResponse,
    booksResponse,
    moviesResponse,
    gameVideosResponse,
  ] = await Promise.all([
    bffFetch('/activity-logs'),
    bffFetch('/activity-log-target-types'),
    bffFetch('/books'),
    bffFetch('/movies'),
    bffFetch('/game-videos/map'),
  ]);
  const responses = [
    logsResponse,
    targetTypesResponse,
    booksResponse,
    moviesResponse,
    gameVideosResponse,
  ];

  if (responses.some((response) => response.status === 401)) {
    redirect('/pc/login');
  }

  const failedResponse = responses.find((response) => !response.ok);
  if (failedResponse) {
    return (
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">活動ログ</h1>
        <p role="alert" className="mt-3 text-red-700">
          活動ログまたは対象一覧を取得できませんでした (HTTP{' '}
          {failedResponse.status})。
        </p>
      </section>
    );
  }

  const [logs, targetTypes, books, movies, gameVideos] = await Promise.all([
    logsResponse.json() as Promise<ActivityLogData[] | null>,
    targetTypesResponse.json() as Promise<ActivityLogTargetType[] | null>,
    booksResponse.json() as Promise<TargetOption[] | null>,
    moviesResponse.json() as Promise<TargetOption[] | null>,
    gameVideosResponse.json() as Promise<Record<string, string> | null>,
  ]);

  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">
          MANAGEMENT PORTAL
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">活動ログ</h1>
        <p className="mt-2 text-sm text-slate-500">
          書籍・動画・ゲーム動画の活動記録を登録、更新、削除できます。
        </p>
      </div>
      <ActivityLogManagement
        initialLogs={logs ?? []}
        targetTypes={targetTypes ?? []}
        books={books ?? []}
        movies={movies ?? []}
        gameVideos={gameVideos ?? {}}
      />
    </section>
  );
}

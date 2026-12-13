import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import { type ArtistData } from '../artists/ArtistManagement';
import { type MusicData } from './MusicManagement';
import MusicManagementTabs, { type ManagementTab } from './MusicManagementTabs';

export default async function PcMusicPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string | string[];
    artistId?: string | string[];
  }>;
}) {
  const { tab, artistId: rawArtistId } = await searchParams;
  const initialTab: ManagementTab = tab === 'artists' ? 'artists' : 'music';
  if (
    rawArtistId !== undefined &&
    (typeof rawArtistId !== 'string' ||
      !/^[1-9]\d*$/.test(rawArtistId) ||
      !Number.isSafeInteger(Number(rawArtistId)))
  ) {
    redirect('/pc/music');
  }
  const artistId = rawArtistId ? Number(rawArtistId) : undefined;
  const [musicResponse, artistsResponse] = await Promise.all([
    bffFetch(
      artistId === undefined
        ? '/music'
        : `/music?artistId=${artistId}`,
    ),
    bffFetch('/artists'),
  ]);

  if (musicResponse.status === 401 || artistsResponse.status === 401) {
    redirect('/pc/login');
  }

  if (!musicResponse.ok || !artistsResponse.ok) {
    const failedResponse = !musicResponse.ok
      ? musicResponse
      : artistsResponse;
    return (
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">音楽管理</h1>
        <p role="alert" className="mt-3 text-red-700">
          音楽またはアーティスト一覧を取得できませんでした (HTTP{' '}
          {failedResponse.status})。
        </p>
      </section>
    );
  }

  const [music, artists] = await Promise.all([
    musicResponse.json() as Promise<MusicData[] | null>,
    artistsResponse.json() as Promise<ArtistData[] | null>,
  ]);

  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">
          MANAGEMENT PORTAL
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">音楽管理</h1>
        <p className="mt-2 text-sm text-slate-500">
          アーティストと音楽の登録、参照、更新、削除を行います。
        </p>
      </div>
      <MusicManagementTabs
        initialTab={initialTab}
        initialArtists={artists ?? []}
        initialMusic={music ?? []}
        artists={artists ?? []}
        initialArtistFilter={
          artistId === undefined ? '' : String(artistId)
        }
      />
    </section>
  );
}

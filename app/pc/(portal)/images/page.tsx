import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import ImageManagement, { type ImageData } from './ImageManagement';

export default async function PcImagesPage({
  searchParams,
}: {
  searchParams: Promise<{ genre?: string | string[] }>;
}) {
  const { genre: rawGenre } = await searchParams;
  const genre = rawGenre === 'photo' || rawGenre === 'illust' ? rawGenre : '';
  const response = await bffFetch(`/images${genre ? `?genre=${genre}` : ''}`);
  if (response.status === 401) redirect('/pc/login');

  if (!response.ok) {
    return (
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">画像管理</h1>
        <p role="alert" className="mt-3 text-red-700">
          画像一覧を取得できませんでした (HTTP {response.status})。
        </p>
      </section>
    );
  }

  const images = ((await response.json()) as ImageData[] | null) ?? [];
  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">MANAGEMENT PORTAL</p>
        <h1 className="text-3xl font-semibold tracking-tight">画像管理</h1>
        <p className="mt-2 text-sm text-slate-500">
          登録済み画像のプレビュー、名前・ジャンルの編集、削除を行います。
        </p>
      </div>
      <ImageManagement initialImages={images} initialGenre={genre} />
    </section>
  );
}

import { bffFetch } from '@/lib/bff-client';
import { redirect } from 'next/navigation';
import MovieList, { MovieData } from './MovieList';

export default async function MoviesPage() {
  const res = await bffFetch('/movies');

  if (res.status === 401 || !res.ok) {
    redirect('/login');
  }

  const movies: MovieData[] = await res.json();

  return (
    <div className="min-h-screen bg-slate-100 pb-20">
      <main className="mx-auto max-w-lg p-4">
        <div className="mb-3 pt-2">
          <h1 className="text-xl font-bold text-slate-800">動画</h1>
        </div>
        <MovieList initialMovies={movies || []} />
      </main>
    </div>
  );
}
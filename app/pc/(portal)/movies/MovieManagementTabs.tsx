'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import CastManagement, { type CastData } from './CastManagement';
import MovieManagement, {
  type CastOption,
  type MovieData,
  type MovieGenre,
} from './MovieManagement';

export type ManagementTab = 'movies' | 'casts';

interface MovieManagementTabsProps {
  initialTab: ManagementTab;
  movies: MovieData[];
  casts: CastData[];
  genres: MovieGenre[];
}

export default function MovieManagementTabs({
  initialTab,
  movies,
  casts,
  genres,
}: MovieManagementTabsProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(initialTab);
  const castOptions: CastOption[] = casts.map(({ id, name }) => ({ id, name }));

  const selectTab = (tab: ManagementTab) => {
    setActiveTab(tab);
    router.replace(
      tab === 'casts' ? '/pc/movies?tab=casts' : '/pc/movies',
      { scroll: false },
    );
  };

  return (
    <div>
      <div className="mb-6 flex gap-2 border-b border-slate-200">
        <button
          type="button"
          aria-pressed={activeTab === 'movies'}
          onClick={() => selectTab('movies')}
          className={`border-b-2 px-4 py-3 text-sm font-medium ${
            activeTab === 'movies'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          動画 ({movies.length})
        </button>
        <button
          type="button"
          aria-pressed={activeTab === 'casts'}
          onClick={() => selectTab('casts')}
          className={`border-b-2 px-4 py-3 text-sm font-medium ${
            activeTab === 'casts'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          出演者 ({casts.length})
        </button>
      </div>

      {activeTab === 'movies' ? (
        <MovieManagement
          initialMovies={movies}
          casts={castOptions}
          genres={genres}
        />
      ) : (
        <CastManagement initialCasts={casts} />
      )}
    </div>
  );
}

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ArtistManagement, {
  type ArtistData,
} from '../artists/ArtistManagement';
import MusicManagement, {
  type MusicData,
  type ArtistOption,
} from './MusicManagement';

export type ManagementTab = 'artists' | 'music';

interface MusicManagementTabsProps {
  initialTab: ManagementTab;
  initialArtists: ArtistData[];
  initialMusic: MusicData[];
  artists: ArtistOption[];
  initialArtistFilter: string;
}

export default function MusicManagementTabs({
  initialTab,
  initialArtists,
  initialMusic,
  artists,
  initialArtistFilter,
}: MusicManagementTabsProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(initialTab);

  const selectTab = (tab: ManagementTab) => {
    setActiveTab(tab);
    router.replace(
      tab === 'artists' ? '/pc/music?tab=artists' : '/pc/music',
      { scroll: false },
    );
  };

  return (
    <div>
      <div className="mb-6 flex gap-2 border-b border-slate-200">
        <button
          type="button"
          aria-pressed={activeTab === 'artists'}
          onClick={() => selectTab('artists')}
          className={`border-b-2 px-4 py-3 text-sm font-medium ${
            activeTab === 'artists'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          アーティスト ({initialArtists.length})
        </button>
        <button
          type="button"
          aria-pressed={activeTab === 'music'}
          onClick={() => selectTab('music')}
          className={`border-b-2 px-4 py-3 text-sm font-medium ${
            activeTab === 'music'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          音楽 ({initialMusic.length})
        </button>
      </div>

      {activeTab === 'artists' ? (
        <ArtistManagement initialArtists={initialArtists} />
      ) : (
        <MusicManagement
          initialMusic={initialMusic}
          artists={artists}
          initialArtistFilter={initialArtistFilter}
        />
      )}
    </div>
  );
}

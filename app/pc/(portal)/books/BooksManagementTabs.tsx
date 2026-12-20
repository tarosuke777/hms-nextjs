'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthorManagement, { type AuthorData } from './AuthorManagement';
import BookManagement, { type BookData } from './BookManagement';
import BookReadingLogManagement from './BookReadingLogManagement';
import type { BookReadingLogData } from './actions';

export type ManagementTab = 'books' | 'authors' | 'reading-logs';
export interface BookFilters {
  genre: string;
  authorId: string;
  isAdult: string;
}

interface BooksManagementTabsProps {
  initialTab: ManagementTab;
  initialBooks: BookData[];
  initialAuthors: AuthorData[];
  authors: AuthorData[];
  initialReadingLogs: BookReadingLogData[];
  initialFilters: BookFilters;
}

export default function BooksManagementTabs({
  initialTab,
  initialBooks,
  initialAuthors,
  authors,
  initialReadingLogs,
  initialFilters,
}: BooksManagementTabsProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(initialTab);

  const selectTab = (tab: ManagementTab) => {
    setActiveTab(tab);
    const href =
      tab === 'authors'
        ? '/pc/books?tab=authors'
        : tab === 'reading-logs'
          ? '/pc/books?tab=reading-logs'
          : '/pc/books';
    router.replace(href, { scroll: false });
  };

  return (
    <div>
      <div className="mb-6 flex gap-2 border-b border-slate-200">
        <button
          type="button"
          aria-pressed={activeTab === 'books'}
          onClick={() => selectTab('books')}
          className={`border-b-2 px-4 py-3 text-sm font-medium ${
            activeTab === 'books'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          本 ({initialBooks.length})
        </button>
        <button
          type="button"
          aria-pressed={activeTab === 'authors'}
          onClick={() => selectTab('authors')}
          className={`border-b-2 px-4 py-3 text-sm font-medium ${
            activeTab === 'authors'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          著者 ({initialAuthors.length})
        </button>
        <button
          type="button"
          aria-pressed={activeTab === 'reading-logs'}
          onClick={() => selectTab('reading-logs')}
          className={`border-b-2 px-4 py-3 text-sm font-medium ${
            activeTab === 'reading-logs'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          読書履歴 ({initialReadingLogs.length})
        </button>
      </div>

      {activeTab === 'books' ? (
        <BookManagement
          initialBooks={initialBooks}
          authors={authors}
          initialFilters={initialFilters}
        />
      ) : activeTab === 'authors' ? (
        <AuthorManagement initialAuthors={initialAuthors} />
      ) : (
        <BookReadingLogManagement
          initialLogs={initialReadingLogs}
          books={initialBooks}
        />
      )}
    </div>
  );
}

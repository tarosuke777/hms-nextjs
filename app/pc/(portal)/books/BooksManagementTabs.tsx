'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthorManagement, { type AuthorData } from './AuthorManagement';
import BookManagement, { type BookData } from './BookManagement';

export type ManagementTab = 'books' | 'authors';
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
  initialFilters: BookFilters;
}

export default function BooksManagementTabs({
  initialTab,
  initialBooks,
  initialAuthors,
  authors,
  initialFilters,
}: BooksManagementTabsProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(initialTab);

  const selectTab = (tab: ManagementTab) => {
    setActiveTab(tab);
    router.replace(
      tab === 'authors' ? '/pc/books?tab=authors' : '/pc/books',
      { scroll: false },
    );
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
      </div>

      {activeTab === 'books' ? (
        <BookManagement
          initialBooks={initialBooks}
          authors={authors}
          initialFilters={initialFilters}
        />
      ) : (
        <AuthorManagement initialAuthors={initialAuthors} />
      )}
    </div>
  );
}

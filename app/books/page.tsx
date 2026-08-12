import { bffFetch } from '@/lib/bff-client';
import { redirect } from 'next/navigation';
import LogoutButton from '@/app/dashboard/LogoutButton';
import BookList, { BookData } from './BookList';

export default async function BooksPage() {
  const res = await bffFetch('/books');

  if (res.status === 401 || !res.ok) {
    redirect('/login');
  }

  const books: BookData[] = await res.json();

  return (
    <div className="min-h-screen bg-slate-100 pb-20">
      {/* メインコンテンツ */}
      <main className="mx-auto max-w-lg p-4">
        <BookList initialBooks={books || []} />
      </main>
    </div>
  );
}
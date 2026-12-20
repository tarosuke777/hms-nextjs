import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import type { AuthorData } from './AuthorManagement';
import type { BookData } from './BookManagement';
import type { BookReadingLogData } from './actions';
import BooksManagementTabs, { type ManagementTab } from './BooksManagementTabs';

export default async function PcBooksPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string | string[];
    genre?: string | string[];
    authorId?: string | string[];
    isAdult?: string | string[];
  }>;
}) {
  const { tab, genre: rawGenre, authorId: rawAuthorId, isAdult: rawIsAdult } =
    await searchParams;
  const initialTab: ManagementTab =
    tab === 'authors'
      ? 'authors'
      : tab === 'reading-logs'
        ? 'reading-logs'
        : 'books';
  const genre =
    typeof rawGenre === 'string' &&
    /^[1-9]\d*$/.test(rawGenre) &&
    [1, 2, 3, 4, 99].includes(Number(rawGenre))
      ? rawGenre
      : undefined;
  const authorId =
    typeof rawAuthorId === 'string' &&
    /^[1-9]\d*$/.test(rawAuthorId) &&
    Number.isSafeInteger(Number(rawAuthorId))
      ? rawAuthorId
      : undefined;
  const isAdult =
    rawIsAdult === 'true' || rawIsAdult === 'false' ? rawIsAdult : undefined;

  if (
    (rawGenre !== undefined && genre === undefined) ||
    (rawAuthorId !== undefined && authorId === undefined) ||
    (rawIsAdult !== undefined && isAdult === undefined)
  ) {
    redirect('/pc/books');
  }

  const filters = new URLSearchParams();
  if (genre) filters.set('genre', genre);
  if (authorId) filters.set('authorId', authorId);
  if (isAdult) filters.set('isAdult', isAdult);
  const filterQuery = filters.toString();
  const booksEndpoint = filterQuery ? `/books?${filterQuery}` : '/books';
  const [booksResponse, authorsResponse, readingLogsResponse] = await Promise.all([
    bffFetch(booksEndpoint),
    bffFetch('/authors'),
    initialTab === 'reading-logs'
      ? bffFetch('/book-reading-logs')
      : Promise.resolve(null),
  ]);
  const responses = [
    booksResponse,
    authorsResponse,
    ...(readingLogsResponse ? [readingLogsResponse] : []),
  ];

  if (responses.some((response) => response.status === 401)) {
    redirect('/pc/login');
  }

  const failedResponse = responses.find((response) => !response.ok);
  if (failedResponse) {
    return (
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">本・書籍管理</h1>
        <p role="alert" className="mt-3 text-red-700">
          一覧を取得できませんでした (HTTP {failedResponse.status})。
        </p>
      </section>
    );
  }

  const [books, authors, readingLogs] = await Promise.all([
    booksResponse.json() as Promise<BookData[] | null>,
    authorsResponse.json() as Promise<AuthorData[] | null>,
    readingLogsResponse
      ? (readingLogsResponse.json() as Promise<BookReadingLogData[] | null>)
      : Promise.resolve([]),
  ]);

  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">
          MANAGEMENT PORTAL
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">本・書籍管理</h1>
        <p className="mt-2 text-sm text-slate-500">
          本・著者の管理と読書履歴の記録を行います。
        </p>
      </div>
      <BooksManagementTabs
        initialTab={initialTab}
        initialBooks={books ?? []}
        initialAuthors={authors ?? []}
        authors={authors ?? []}
        initialReadingLogs={readingLogs ?? []}
        initialFilters={{
          genre: genre ?? '',
          authorId: authorId ?? '',
          isAdult: isAdult ?? '',
        }}
      />
    </section>
  );
}

import { bffFetch } from '@/lib/bff-client';
import { redirect } from 'next/navigation';
import LogoutButton from './LogoutButton';

// SpringBootから返ってくるデータ型の定義を修正
interface BookData {
  id: number;
  name: string;
  authorId: number;
  link: string;
  genre: string;
  note: string;
  version: number;
  adult: boolean;
}

export default async function DashboardPage() {
  // 1. BFF 共通 Fetch クライアントで Spring Boot API を呼び出し
  const res = await bffFetch('/books');

  // 未ログインまたはトークン期限切れ時はログイン画面へ
  if (res.status === 401 || !res.ok) {
    redirect('/login');
  }

  // APIレスポンスは配列で返ってくると想定
  const books: BookData[] = await res.json();

  return (
    <div className="min-h-screen bg-slate-100 pb-20">
      {/* スマホ用ヘッダー */}
      <header className="sticky top-0 z-10 flex items-center justify-between bg-white px-4 py-3 shadow-sm">
        <h1 className="text-lg font-bold text-slate-800">マイポータル</h1>
        <LogoutButton />
      </header>

      {/* メインコンテンツ */}
      <main className="p-4 space-y-4 max-w-lg mx-auto">
        {/* リスト表示セクション */}
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-slate-700 mb-3">書籍一覧</h2>
          
          {books && books.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {books.map((book) => (
                <div key={book.id} className="py-3">
                  <div className="text-sm font-medium text-slate-800">{book.name}</div>
                  <a 
                    href={book.link} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-xs text-blue-500 hover:underline break-all"
                  >
                    {book.link}
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-4 text-center">データがありません</p>
          )}
        </div>
      </main>

      {/* スマホ用ボトムナビゲーション */}
      <nav className="fixed bottom-0 left-0 right-0 z-10 flex justify-around border-t border-slate-200 bg-white py-2">
        <button className="flex flex-col items-center text-blue-600">
          <span className="text-xs mt-1 font-medium">ホーム</span>
        </button>
        <button className="flex flex-col items-center text-slate-400 hover:text-slate-600">
          <span className="text-xs mt-1 font-medium">設定</span>
        </button>
      </nav>
    </div>
  );
}
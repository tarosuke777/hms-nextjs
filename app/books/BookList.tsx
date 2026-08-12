"use client";

import { useState, useMemo } from "react";

export interface BookData {
  id: number;
  name: string;
  authorId: number;
  link: string;
  genre: string;
  note: string;
  version: number;
  adult: boolean;
}

interface BookListProps {
  initialBooks: BookData[];
}

export default function BookList({ initialBooks }: BookListProps) {
  const [selectedGenre, setSelectedGenre] = useState<string>("ALL");
  const [adultFilter, setAdultFilter] = useState<"ALL" | "GENERAL" | "ADULT">("ALL");

  // 登録されているユニークなジャンル一覧を抽出
  const genres = useMemo(() => {
    const list = Array.from(
      new Set(initialBooks.map((b) => b.genre).filter(Boolean))
    );
    return ["ALL", ...list];
  }, [initialBooks]);

  // フィルタリング処理
  const filteredBooks = useMemo(() => {
    return initialBooks.filter((book) => {
      // ジャンル絞り込み
      if (selectedGenre !== "ALL" && book.genre !== selectedGenre) {
        return false;
      }
      // アダルト絞り込み
      if (adultFilter === "GENERAL" && book.adult) {
        return false;
      }
      if (adultFilter === "ADULT" && !book.adult) {
        return false;
      }
      return true;
    });
  }, [initialBooks, selectedGenre, adultFilter]);

  return (
    <div className="space-y-3">
      {/* フィルタ操作エリア */}
      <div className="rounded-xl bg-white p-3 shadow-sm space-y-2.5">
        {/* アダルト切り替え（セグメントボタン） */}
        <div>
          <label className="text-[11px] font-semibold text-slate-500 mb-1 block">区分</label>
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setAdultFilter("ALL")}
              className={`flex-1 rounded-md py-1.5 font-medium transition-colors ${
                adultFilter === "ALL"
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              すべて
            </button>
            <button
              type="button"
              onClick={() => setAdultFilter("GENERAL")}
              className={`flex-1 rounded-md py-1.5 font-medium transition-colors ${
                adultFilter === "GENERAL"
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              一般のみ
            </button>
            <button
              type="button"
              onClick={() => setAdultFilter("ADULT")}
              className={`flex-1 rounded-md py-1.5 font-medium transition-colors ${
                adultFilter === "ADULT"
                  ? "bg-red-600 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              18+ のみ
            </button>
          </div>
        </div>

        {/* ジャンル選択（タグ横スクロール or プルダウン） */}
        <div>
          <label className="text-[11px] font-semibold text-slate-500 mb-1 block">ジャンル</label>
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {genres.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGenre(g)}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-xs transition-colors ${
                  selectedGenre === g
                    ? "bg-slate-800 font-semibold text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {g === "ALL" ? "全ジャンル" : g}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 書籍一覧 */}
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-700">登録書籍一覧</h2>
          <span className="text-xs text-slate-400">
            {filteredBooks.length} / {initialBooks.length}件
          </span>
        </div>

        {filteredBooks.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filteredBooks.map((book) => (
              <div
                key={book.id}
                className="flex items-center justify-between gap-2 py-3"
              >
                {/* タイトル */}
                <div className="text-sm font-medium">
                  {book.link ? (
                    <a
                      href={book.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      {book.name}
                    </a>
                  ) : (
                    <span className="text-slate-800">{book.name}</span>
                  )}
                </div>

                {/* バッジ */}
                <div className="flex shrink-0 items-center gap-1.5">
                  {book.adult && (
                    <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                      18+
                    </span>
                  )}
                  {book.genre && (
                    <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                      {book.genre}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-xs text-slate-400">
            条件に一致する本が見つかりませんでした
          </p>
        )}
      </div>
    </div>
  );
}
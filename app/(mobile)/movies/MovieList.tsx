"use client";

import { useState, useMemo } from "react";

// SpringBoot 側の MovieGenre enum 定義に対応
export const MOVIE_GENRES: Record<string, string> = {
  REAL: "実写",
  ANIME: "アニメ",
  OTHER: "その他",
};

export interface MovieData {
  id: number;
  name: string;
  castId: number;
  link: string;
  genre: string; // "REAL", "ANIME", "OTHER" 等
  note?: string;
  version?: number;
  adult: boolean;
}

interface MovieListProps {
  initialMovies?: MovieData[];
}

export default function MovieList({ initialMovies = [] }: MovieListProps) {
  const [selectedGenre, setSelectedGenre] = useState<string>("ALL");
  const [showAdultOnly, setShowAdultOnly] = useState<boolean>(false);

  const movies = Array.isArray(initialMovies) ? initialMovies : [];

  // フィルタリング処理
  const filteredMovies = useMemo(() => {
    return movies.filter((movie) => {
      // ジャンル絞り込み
      if (selectedGenre !== "ALL" && movie.genre !== selectedGenre) {
        return false;
      }
      // 18+ 絞り込み (ON の場合は adult: true のみ、OFF の場合は一般のみ)
      if (showAdultOnly && !movie.adult) {
        return false;
      }
      if (!showAdultOnly && movie.adult) {
        return false;
      }
      return true;
    });
  }, [movies, selectedGenre, showAdultOnly]);

  return (
    <div className="space-y-3">
      {/* フィルタ操作エリア */}
      <div className="space-y-3 rounded-xl bg-white p-3 shadow-sm">
        {/* 18+ ON / OFF 切り替え */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-xs font-bold text-slate-700">18+ (成人向け) コンテンツ</span>
          <button
            type="button"
            onClick={() => setShowAdultOnly((prev) => !prev)}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all ${
              showAdultOnly
                ? "bg-red-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-500 hover:bg-slate-200"
            }`}
          >
            <span>{showAdultOnly ? "ON" : "OFF"}</span>
          </button>
        </div>

        {/* ジャンル選択ボタン群 */}
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
            ジャンル
          </label>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedGenre("ALL")}
              className={`rounded-full px-3 py-1 text-xs transition-colors ${
                selectedGenre === "ALL"
                  ? "bg-slate-800 font-semibold text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              全ジャンル
            </button>
            {Object.entries(MOVIE_GENRES).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedGenre(key)}
                className={`rounded-full px-3 py-1 text-xs transition-colors ${
                  selectedGenre === key
                    ? "bg-slate-800 font-semibold text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 動画一覧 */}
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-700">登録動画一覧</h2>
          <span className="text-xs text-slate-400">
            {filteredMovies.length} / {movies.length}件
          </span>
        </div>

        {filteredMovies.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filteredMovies.map((movie) => (
              <div
                key={movie.id}
                className="flex items-center justify-between gap-2 py-3"
              >
                {/* タイトルリンク */}
                <div className="text-sm font-medium">
                  {movie.link ? (
                    <a
                      href={movie.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      {movie.name}
                    </a>
                  ) : (
                    <span className="text-slate-800">{movie.name}</span>
                  )}
                </div>

                {/* バッジ */}
                <div className="flex shrink-0 items-center gap-1.5">
                  {movie.adult && (
                    <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                      18+
                    </span>
                  )}
                  {movie.genre && (
                    <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                      {MOVIE_GENRES[movie.genre] || movie.genre}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-xs text-slate-400">
            該当する動画がありません
          </p>
        )}
      </div>
    </div>
  );
}
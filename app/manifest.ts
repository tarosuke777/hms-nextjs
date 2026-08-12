// app/manifest.ts
import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'モバイル管理ポータル',
    short_name: '管理ポータル',
    description: 'BFF経由でセキュアに連携するモバイル向け管理アプリ',
    start_url: '/',
    display: 'standalone', // ブラウザのアドレスバーを非表示にする
    background_color: '#F8FAFC',
    theme_color: '#2563EB',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icon.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
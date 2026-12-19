'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  prepareRequestOptions,
  serializeCredential,
} from '@/lib/webauthn';

export function usePasskeyLogin(redirectTo: string) {
  const router = useRouter();
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePasskeyLogin = async () => {
    setLoading(true);
    setErrorMsg('');

    try {
      if (!window.PublicKeyCredential) {
        throw new Error('このブラウザはパスキー認証に対応していません');
      }

      const optionsRes = await fetch('/api/auth/passkey/options', {
        method: 'POST',
      });
      if (!optionsRes.ok) {
        const data = await optionsRes.json().catch(() => ({}));
        throw new Error(data.error || 'パスキー認証を開始できませんでした');
      }

      const { sessionId, publicKey } = await optionsRes.json();
      const credential = await navigator.credentials.get({
        publicKey: prepareRequestOptions(publicKey),
      });

      if (!credential) {
        throw new Error('パスキー認証がキャンセルされました');
      }

      const verifyRes = await fetch('/api/auth/passkey/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          credential: serializeCredential(
            credential as PublicKeyCredential,
          ),
        }),
      });

      if (!verifyRes.ok) {
        const data = await verifyRes.json().catch(() => ({}));
        throw new Error(data.error || 'パスキー認証に失敗しました');
      }

      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '通信エラーが発生しました',
      );
    } finally {
      setLoading(false);
    }
  };

  return { errorMsg, loading, handlePasskeyLogin };
}

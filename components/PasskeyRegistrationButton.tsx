'use client';

import { useState } from 'react';
import {
  prepareCreationOptions,
  serializeCredential,
} from '@/lib/webauthn';

export default function PasskeyRegistrationButton() {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const registerPasskey = async () => {
    setLoading(true);
    setMessage('');

    try {
      if (!window.PublicKeyCredential) {
        throw new Error('このブラウザはパスキー登録に対応していません');
      }

      const optionsRes = await fetch(
        '/api/auth/passkey/registration/options',
        { method: 'POST' },
      );
      if (!optionsRes.ok) {
        const data = await optionsRes.json().catch(() => ({}));
        throw new Error(data.error || 'パスキー登録を開始できませんでした');
      }

      const { sessionId, publicKey } = await optionsRes.json();
      const credential = await navigator.credentials.create({
        publicKey: prepareCreationOptions(publicKey),
      });

      if (!credential) {
        throw new Error('パスキー登録がキャンセルされました');
      }

      const verifyRes = await fetch(
        '/api/auth/passkey/registration/verify',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            label: 'このブラウザ',
            credential: serializeCredential(
              credential as PublicKeyCredential,
            ),
          }),
        },
      );

      if (!verifyRes.ok) {
        const data = await verifyRes.json().catch(() => ({}));
        throw new Error(data.error || 'パスキー登録に失敗しました');
      }

      setMessage('パスキーを登録しました');
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : '通信エラーが発生しました',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={registerPasskey}
        disabled={loading}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        {loading ? '登録中...' : 'パスキーを登録'}
      </button>
      {message && (
        <p className="mt-2 text-xs text-slate-500" role="status">
          {message}
        </p>
      )}
    </div>
  );
}

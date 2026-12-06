'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export function useLogin(redirectTo: string) {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'ログインに失敗しました');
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

  return {
    username,
    setUsername,
    password,
    setPassword,
    errorMsg,
    loading,
    handleSubmit,
  };
}

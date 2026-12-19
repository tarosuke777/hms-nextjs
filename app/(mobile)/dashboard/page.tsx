import LogoutButton from '@/components/LogoutButton';
import PasskeyRegistrationButton from '@/components/PasskeyRegistrationButton';

export default async function DashboardPage() {
  return (
    <div className="min-h-screen bg-slate-100 pb-20">
      <main className="mx-auto max-w-lg space-y-4 p-4">

        {/* メインカード / ショートカット等のコンテンツエリア */}
        <div className="rounded-xl bg-white p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-slate-700">メニュー</h2>
          <p className="text-xs text-slate-500">
            下のボトムバーから「本」「動画」「ゲーム動画」「トレーニング」へ移動できます。
          </p>
        </div>

        {/* 画面最下部のログアウトエリア */}
        <div className="pt-8 text-center">
          <div className="mx-auto max-w-xs space-y-3">
            <PasskeyRegistrationButton />
            <LogoutButton />
          </div>
        </div>
      </main>
    </div>
  );
}
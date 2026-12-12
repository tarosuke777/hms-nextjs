import BottomNav from './_components/BottomNav';

export default function MobileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="pb-16">
      <main>{children}</main>
      <BottomNav />
    </div>
  );
}

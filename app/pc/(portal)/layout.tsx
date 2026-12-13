import PcPortalLayout from '@/app/pc/components/PcPortalLayout';

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PcPortalLayout>{children}</PcPortalLayout>;
}

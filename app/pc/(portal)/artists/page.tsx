import { redirect } from 'next/navigation';

export default function PcArtistsPage() {
  redirect('/pc/music?tab=artists');
}

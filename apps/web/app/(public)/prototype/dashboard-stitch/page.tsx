import type { Metadata } from 'next';
import StitchDashboard from './stitch-dashboard';

export const metadata: Metadata = {
  title: 'Dashboard do aluno — Prévia | Nexus Code',
  robots: { index: false, follow: false },
};

export default function StitchDashboardPrototypePage() {
  return <StitchDashboard />;
}

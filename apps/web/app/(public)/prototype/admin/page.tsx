import type { Metadata } from 'next';
import { AdminPrototype } from './prototype';

export const metadata: Metadata = {
  title: 'Administração — Protótipo | Nexus Code',
  robots: { index: false, follow: false },
};

export default function AdminPrototypePage() {
  return <AdminPrototype />;
}

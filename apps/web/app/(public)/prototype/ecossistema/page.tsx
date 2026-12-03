import type { Metadata } from 'next';
import { EcosystemShell } from './EcosystemShell';
import { isValidScreenId, type ScreenId } from './ecosystem-data';

export const metadata: Metadata = {
  title: 'Ecossistema Completo (Protótipo Stitch) — Nexus Code',
  description:
    'Protótipo interativo das 14 telas do ecossistema do aluno Nexus Code no sistema visual 60-30-10.',
};

export default async function EcosystemPrototypePage({
  searchParams,
}: {
  searchParams: Promise<{ tela?: string }>;
}) {
  const params = await searchParams;
  const initialScreen: ScreenId = isValidScreenId(params.tela) ? params.tela : 'courses';

  return <EcosystemShell initialScreen={initialScreen} />;
}

import Link from 'next/link';

export default function PublicProfilePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#070A12] px-5 text-[#F4F4F5]">
      <div className="w-full max-w-lg space-y-4 rounded-xl border border-[#22293F] bg-[#0D111C] p-6">
        <h1 className="text-2xl font-semibold">Perfil público indisponível</h1>
        <p className="text-sm text-zinc-400">O compartilhamento de perfil público ainda não está disponível. A visibilidade no Talent Match é separada e depende de consentimento.</p>
        <Link href="/profile" className="inline-flex min-h-11 items-center text-sm text-[#C4B5FD] underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5]">Ir para meu perfil</Link>
      </div>
    </main>
  );
}

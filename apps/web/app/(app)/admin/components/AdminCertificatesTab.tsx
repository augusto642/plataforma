'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { formatDateTime } from '../utils';
import { AdminFeedback, AdminPagination, AdminQueryState, adminButton, adminCard, adminField, adminRequest, useAdminAction, useAdminQuery, type AdminPage } from './admin-api';
import Logo from '../../../components/Logo';
import { MaterialIcon } from '../../../components/MaterialIcon';

interface Certificate {
  id: string; code: string; kind: string; title: string; issuedAt: string; revokedAt: string | null;
  user: { id: string; name: string };
}

export function AdminCertificatesTab() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const query = useAdminQuery<AdminPage<Certificate>>(`/certificates/admin?${new URLSearchParams({ page: String(page), search })}`);
  const action = useAdminAction();
  return <section className="space-y-5">
    <h2 className="text-xl font-bold text-white">Certificados</h2>
    <p className="text-sm text-zinc-400">Consulte emissões registradas e revogue certificados. A emissão continua exigindo conclusão real; não há emissão manual sem aprendizagem.</p>
    <label className="block text-xs text-zinc-300">Buscar por aluno, título ou código
      <input type="search" className={adminField} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
    </label>
    <AdminFeedback action={action} /><AdminQueryState query={query} />
    {!query.isError && query.data && <>
      <p className="text-xs text-zinc-400">{query.data.pagination.total} certificado(s) registrado(s)</p>
      {query.data.data.length === 0 && <p className={adminCard}>Nenhum certificado encontrado.</p>}
      {query.data.data.map((certificate) => <article key={certificate.id} className={`${adminCard} space-y-4`}>
        <div><h3 className="font-semibold">{certificate.title}</h3>
          <p className="text-sm text-zinc-300">{certificate.user.name} · {certificate.kind}</p>
          <p className="mt-1 text-xs text-zinc-400">Emitido em {formatDateTime(certificate.issuedAt)} · {certificate.revokedAt ? `Revogado em ${formatDateTime(certificate.revokedAt)}` : 'Válido'}</p>
        </div>
        <div aria-label={`Prévia do certificado: ${certificate.title}`} role="region" className="relative overflow-hidden rounded-xl border border-[#8257e5]/40 bg-[#10101c] p-1">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#8257e5]/15 via-transparent to-[#04d361]/10" />
          <div className="relative flex min-h-[220px] flex-col items-center justify-between gap-5 rounded-lg border border-[#544a72] px-4 py-5 text-center sm:px-6">
            <div className="flex w-full flex-wrap items-center justify-between gap-3"><Logo size="sm" href="" /><span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${certificate.revokedAt ? 'border-rose-500/40 bg-rose-500/10 text-rose-300' : 'border-[#04d361]/30 bg-[#04d361]/10 text-[#83eab1]'}`}>{certificate.revokedAt ? 'Revogado' : 'Registrado'}</span></div>
            <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c5b5ff]">Certificado</p><p className="mt-3 break-words text-xl font-semibold text-white">{certificate.user.name}</p><p className="mt-2 break-words text-sm font-semibold text-[#9be9bd]">{certificate.title}</p></div>
            <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-[#4c4560] pt-3 text-left text-xs text-[#b3b4c4]"><span>Emitido em {formatDateTime(certificate.issuedAt)}</span><span className="flex items-center gap-1 text-[#d3c5ff]"><MaterialIcon name="workspace_premium" className="text-[22px]" />Nexus Code</span></div>
          </div>
        </div>
        <div className="flex gap-2">
          <Link className={adminButton} href={`/verify/${encodeURIComponent(certificate.code)}`}>Verificar</Link>
          <button type="button" className={adminButton} disabled={action.busy || Boolean(certificate.revokedAt)} onClick={() => {
            if (window.confirm(`Revogar o certificado "${certificate.title}" de ${certificate.user.name}? A verificação pública deixará de validá-lo.`)) {
              void action.run(() => adminRequest(`/certificates/admin/${certificate.id}/revoke`, 'POST'), 'Certificado revogado.', query.refetch);
            }
          }}>Revogar</button>
        </div>
      </article>)}
      <AdminPagination page={page} pages={query.data.pagination.totalPages} onPage={setPage} />
    </>}
    <p className="text-xs text-zinc-400">Certificados legados ainda não sincronizados na tabela de emissões não aparecem nesta listagem.</p>
  </section>;
}

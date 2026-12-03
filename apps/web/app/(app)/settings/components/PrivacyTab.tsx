'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../context/AuthContext';
import { clearAccountData, deleteAccount, exportAccountData } from '../privacy';

export function PrivacyTab() {
  const { user, isLoading, logout, refreshSession } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<'export' | 'delete' | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  async function handleExport() {
    setBusy('export');
    setMessage(null);
    try {
      const data = await exportAccountData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      try {
        const link = document.createElement('a');
        link.href = url;
        link.download = 'meus-dados-nexus.json';
        document.body.appendChild(link);
        link.click();
        link.remove();
      } finally {
        URL.revokeObjectURL(url);
      }
      setMessage({ text: 'Download dos seus dados iniciado. Guarde o arquivo em local seguro.', error: false });
    } catch {
      setMessage({ text: 'Não foi possível exportar seus dados. Tente novamente.', error: true });
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete() {
    if (confirmation !== 'EXCLUIR' || !user) return;
    setBusy('delete');
    setMessage(null);
    try {
      await deleteAccount();
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Não foi possível excluir sua conta. Tente novamente.', error: true });
      setBusy(null);
      return;
    }
    let cleanupFailed = false;
    try {
      clearAccountData(user.id);
    } catch {
      cleanupFailed = true;
    }
    queryClient.clear();
    await logout();
    if (cleanupFailed) {
      setBusy(null);
      setMessage({ text: 'Conta excluída, mas não foi possível limpar os dados locais deste navegador. Limpe os dados do site nas configurações do navegador.', error: true });
    } else {
      router.replace('/login');
    }
  }

  return (
    <div className="space-y-6">
      <header><h2 className="text-xl font-semibold text-white">Privacidade e LGPD</h2><p className="mt-1 text-sm text-zinc-400">Exporte seus dados ou solicite a exclusão da conta.</p></header>
      {isLoading ? <p role="status" className="text-sm text-zinc-400">Consultando sua sessão…</p> : !user ? (
        <div className="text-sm text-zinc-400"><p>Não foi possível identificar sua conta.</p><button type="button" className="mt-2 text-[#C4B5FD] underline" onClick={() => void refreshSession()}>Tentar novamente</button> ou <Link href="/login" className="text-[#C4B5FD] underline">entrar</Link>.</div>
      ) : (
        <>
          <div className="rounded-xl border border-[#222B42] bg-[#111625] p-5 space-y-3">
            <h3 className="font-semibold text-white">Exportar meus dados</h3>
            <p className="text-sm text-zinc-400">Baixe seus dados em JSON, incluindo seu perfil, progresso e envios. O arquivo pode conter informações pessoais e código.</p>
            <button type="button" disabled={busy !== null} onClick={handleExport} className="min-h-11 rounded-lg bg-[#8257E5] px-4 text-sm font-semibold text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">{busy === 'export' ? 'Exportando…' : 'Baixar meus dados'}</button>
          </div>
          <div className="rounded-xl border border-rose-900/70 bg-[#111625] p-5 space-y-3">
            <h3 className="font-semibold text-white">Excluir minha conta</h3>
            <p className="text-sm text-zinc-400">Esta ação é irreversível. Os dados da conta serão removidos; a remoção no Gitea é processada em segundo plano.</p>
            <p className="text-sm text-zinc-400">As revisões desta conta e os rascunhos desta aba serão removidos deste navegador. Dados antigos sem identificação de conta e dados em outras abas ou dispositivos não podem ser identificados aqui; limpe-os nas configurações de cada navegador, se necessário.</p>
            {!confirming ? <button type="button" disabled={busy !== null} onClick={() => setConfirming(true)} className="min-h-11 rounded-lg border border-rose-400 px-4 text-sm text-rose-200 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">Solicitar exclusão</button> : (
              <div className="space-y-3">
                <label htmlFor="delete-confirmation" className="block text-sm text-zinc-200">Digite EXCLUIR para confirmar</label>
                <input id="delete-confirmation" value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="off" className="w-full max-w-xs rounded-lg border border-[#34405e] bg-[#0A0E19] px-3 py-2 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5]" />
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={handleDelete} disabled={confirmation !== 'EXCLUIR' || busy !== null} className="min-h-11 rounded-lg bg-rose-700 px-4 text-sm font-semibold text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">{busy === 'delete' ? 'Excluindo…' : 'Excluir conta definitivamente'}</button>
                  <button type="button" disabled={busy !== null} onClick={() => { setConfirming(false); setConfirmation(''); }} className="min-h-11 px-3 text-sm text-zinc-300 underline disabled:opacity-50">Cancelar</button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
      {message && <p role={message.error ? 'alert' : 'status'} className={`text-sm ${message.error ? 'text-rose-300' : 'text-emerald-300'}`}>{message.text}</p>}
    </div>
  );
}

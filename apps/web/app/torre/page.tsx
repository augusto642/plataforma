'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { apiClient } from '../lib/apiClient';
import { TowerMerchantModal, type TowerItemView, type InventoryItemView, type ActiveEffectView } from './components/TowerMerchantModal';
import {
  TowerChallengeModal,
  type TowerChallengeSubmission,
} from './components/TowerChallengeModal';
import {
  TowerPartyPanel,
  type TowerPartyView,
} from './components/TowerPartyPanel';

const Tower3DScene = dynamic(
  () => import('./components/Tower3DScene').then((mod) => mod.Tower3DScene),
  { ssr: false, loading: () => <div className="h-[400px] rounded-xl bg-[#07090E]" role="status">Carregando tabuleiro...</div> },
);

interface TowerProgress {
  floor: number;
  square: number;
  movesLeftToday: number;
  dailyMovesLimit: number;
  plan: string;
  maxFloor: number;
  pendingChallenge: {
    activityId: string | null;
    floor: number;
    toSquare: number;
    squareType: string;
    timeLimitSeconds: number;
    deadlineAt: string;
    objective?: {
      kind: 'quiz' | 'bug_hunt' | 'gap_fill';
      title: string;
      prompt: string;
      options: string[];
      codeSnippet?: string;
    };
  } | null;
}

export default function TorrePage() {
  const [progress, setProgress] = useState<TowerProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [rolling, setRolling] = useState(false);
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState(false);
  const [notice, setNotice] = useState<{ message: string; successful: boolean } | null>(null);

  // Modais
  const [isMerchantOpen, setIsMerchantOpen] = useState(false);
  const [coins, setCoins] = useState(0);
  const [shopItems, setShopItems] = useState<TowerItemView[]>([]);
  const [inventory, setInventory] = useState<InventoryItemView[]>([]);
  const [activeEffects, setActiveEffects] = useState<ActiveEffectView[]>([]);
  const [party, setParty] = useState<TowerPartyView | null>(null);
  const [merchantStatus, setMerchantStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [partyStatus, setPartyStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const merchantRequest = useRef(0);
  const partyRequest = useRef(0);

  const loadMerchant = useCallback(async () => {
    const request = ++merchantRequest.current;
    setMerchantStatus('loading');
    try {
      const res = await apiClient.get('/tower/merchant');
      if (!res.ok) throw new Error('Mercador indisponível');
      const items = await res.json();
      if (!Array.isArray(items)) throw new Error('Resposta inválida do mercador');
      if (request === merchantRequest.current) {
        setShopItems(items);
        setMerchantStatus('ready');
      }
    } catch {
      if (request === merchantRequest.current) setMerchantStatus('error');
    }
  }, []);

  const loadParty = useCallback(async () => {
    const request = ++partyRequest.current;
    setPartyStatus('loading');
    try {
      const res = await apiClient.get('/tower/party');
      if (!res.ok) throw new Error('Party indisponível');
      const partyText = await res.text();
      const partyData = partyText.trim() ? JSON.parse(partyText) : null;
      if (partyData !== null && (!Array.isArray(partyData.members) || !Array.isArray(partyData.recentAdvances))) {
        throw new Error('Resposta inválida da party');
      }
      if (request === partyRequest.current) {
        setParty(partyData);
        setPartyStatus('ready');
      }
    } catch {
      if (request === partyRequest.current) setPartyStatus('error');
    }
  }, []);

  const loadData = useCallback(async () => {
    void loadMerchant();
    void loadParty();
    try {
      const [progRes, invRes] = await Promise.all([
        apiClient.get('/tower/progress'),
        apiClient.get('/tower/inventory'),
      ]);

      if (!progRes.ok || !invRes.ok) {
        throw new Error('Falha ao sincronizar com a Torre.');
      }
      const [progData, invData] = await Promise.all([
        progRes.json(), invRes.json(),
      ]);
      if (!progData || typeof progData.floor !== 'number' || typeof progData.square !== 'number' ||
          !invData || typeof invData.coins !== 'number' || !Array.isArray(invData.inventory) ||
          !Array.isArray(invData.activeEffects)) {
        throw new Error('Resposta inválida da Torre');
      }
      setProgress(progData);
      setCoins(invData.coins);
      setInventory(invData.inventory);
      setActiveEffects(invData.activeEffects);
      setSyncError(false);
    } catch (err) {
      setSyncError(true);
    } finally {
      setLoading(false);
    }
  }, [loadMerchant, loadParty]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRollDice = async () => {
    if (!progress || progress.movesLeftToday <= 0 || progress.pendingChallenge || rolling || syncError) return;
    setRolling(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.post('/tower/roll');
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Falha ao rolar o dado');
      }
      const data = await res.json();
      setLastRoll(data.roll);
      if (data.sabotageApplied) {
        setNotice({
          message: 'A Armadilha Competitiva reduziu seu movimento em uma casa.',
          successful: false,
        });
      }
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRolling(false);
    }
  };

  const handleBuyItem = async (itemCode: string) => {
    const res = await apiClient.post('/tower/merchant/buy', { itemCode });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Falha ao comprar item');
    }
    await loadData();
  };

  const handleUseItem = async (itemCode: string, targetUserId?: string) => {
    const res = await apiClient.post('/tower/inventory/use', {
      itemCode,
      ...(targetUserId ? { targetUserId } : {}),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Falha ao ativar item');
    }
    await loadData();
  };

  const handleCreateParty = async (name: string) => {
    const res = await apiClient.post('/tower/party', { name: name || undefined });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Falha ao criar party');
    }
    await loadData();
  };

  const handleJoinParty = async (partyId: string) => {
    const res = await apiClient.post('/tower/party/join', { partyId });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Falha ao entrar na party');
    }
    await loadData();
  };

  const handleLeaveParty = async () => {
    const res = await apiClient.post('/tower/party/leave');
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Falha ao sair da party');
    }
    await loadData();
  };

  const handleAskOracle = async (): Promise<string> => {
    const res = await apiClient.post('/tower/oracle-hint');
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Falha ao consultar Oráculo');
    }
    const data = await res.json();
    await loadData();
    return data.hint;
  };

  const handleSubmitChallenge = async (submission: TowerChallengeSubmission) => {
    const isObjective = submission.kind === 'objective';
    const res = await apiClient.post(
      isObjective ? '/tower/objective-submit' : '/tower/submit',
      isObjective
        ? { choiceIndex: submission.choiceIndex }
        : { code: submission.code },
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao submeter resposta');
    }
    const result = await res.json();
    setNotice({
      message:
        [
          result.result === 'passed'
            ? 'Desafio concluído! Você avançou na Torre e recebeu as recompensas.'
            : result.result === 'timeout'
              ? 'O tempo acabou. Confira sua posição na Torre.'
              : 'Resposta incorreta. Confira sua posição na Torre.',
          result.feedback,
        ]
          .filter(Boolean)
          .join(' '),
      successful: result.result === 'passed',
    });
    await loadData();
  };

  const hasShield = activeEffects.some((eff) => eff.effectType === 'SHIELD' && eff.charges > 0);
  const extraTimeQuantity =
    inventory.find((item) => item.itemCode === 'EXTRA_TIME')?.quantity ?? 0;

  if (loading || syncError || !progress) {
    return (
      <main className="min-h-screen bg-[#07090E] p-4 text-slate-100 md:p-8">
        <div className="mx-auto max-w-6xl rounded-2xl border border-slate-800 bg-[#0C0F17] p-6">
          <h1 className="text-2xl font-bold text-white">Torre de Desafios</h1>
          {loading ? (
            <p role="status" className="mt-3 text-sm text-slate-300">Carregando seu progresso na Torre...</p>
          ) : (
            <div role="alert" className="mt-3 space-y-3 text-sm text-rose-300">
              <p>Não foi possível sincronizar a Torre. Tente novamente.</p>
              <button type="button" onClick={() => { setLoading(true); void loadData(); }} className="rounded-lg border border-rose-400 px-4 py-2 font-semibold text-white hover:bg-rose-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Tentar novamente</button>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#07090E] p-4 font-sans text-slate-100 md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-800 bg-[#0C0F17] p-6 shadow-xl md:flex-row md:items-center">
          <div>
            <Link href="/dashboard" className="text-xs font-semibold text-indigo-300 hover:text-white">← Voltar ao painel</Link>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-amber-400">Torre de Desafios</p>
            <h1 className="mt-1 text-2xl font-extrabold text-white">Andar {progress.floor} · Casa {progress.square} / 30</h1>
            <p className="mt-2 text-sm text-slate-400">Role o dado e resolva os desafios para avançar na Torre.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-slate-700 bg-[#121624] px-4 py-2.5">
              <div className="text-xs font-bold text-slate-400">Moedas</div>
              <div className="font-mono font-bold text-amber-400">{coins}</div>
            </div>
            <div className="rounded-xl border border-slate-700 bg-[#121624] px-4 py-2.5">
              <div className="text-xs font-bold text-slate-400">Jogadas hoje</div>
              <div className="font-mono font-bold text-indigo-300">{progress.movesLeftToday} / {progress.dailyMovesLimit}</div>
            </div>
            <button type="button" onClick={() => setIsMerchantOpen(true)} className="rounded-xl border border-purple-500/40 bg-purple-600/20 px-4 py-3 text-xs font-bold text-purple-200 hover:bg-purple-600/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Mercador &amp; Inventário</button>
          </div>
        </header>

        {error && (
          <div role="alert" className="flex items-center justify-between gap-4 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} aria-label="Dispensar erro" className="text-rose-300 hover:text-white">✕</button>
          </div>
        )}
        {notice && (
          <div role="status" className={`rounded-xl border p-4 text-sm ${notice.successful ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-200' : 'border-amber-500/20 bg-amber-500/10 text-amber-200'}`}>
            {notice.message}
          </div>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section aria-labelledby="tower-arena-heading" className="space-y-4 rounded-2xl border border-slate-800 bg-[#0C0F17] p-5 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">Sua jornada · Andar {progress.floor}</span>
              <span className="text-xs text-slate-400">Casa {progress.square} de 30</span>
            </div>
            <h2 id="tower-arena-heading" className="text-lg font-bold text-white">Arena da Torre</h2>
            <Tower3DScene floor={progress.floor} currentSquare={progress.square} totalSquares={30} />
            <div className="space-y-2 rounded-xl border border-slate-800 bg-[#07090E] p-4">
              <div className="flex justify-between gap-2 text-xs text-slate-300"><span>Progresso no andar</span><span>{progress.square} / 30 casas</span></div>
              <progress className="h-2 w-full accent-indigo-500" value={progress.square} max={30} aria-label="Progresso no andar" />
            </div>
          </section>

          <section aria-labelledby="tower-turn-heading" className="space-y-4 rounded-2xl border border-slate-800 bg-[#0C0F17] p-5 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="tower-turn-heading" className="text-lg font-bold text-white">Sua próxima jogada</h2>
              <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">{progress.movesLeftToday} jogadas restantes</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">Role o dado para encontrar um desafio. Uma resposta incorreta ou tempo esgotado pode causar recuo.</p>
            <div className="rounded-xl border border-slate-800 bg-[#07090E] p-4 text-sm text-slate-300" aria-live="polite">
              {progress.pendingChallenge
                ? `Desafio pendente no andar ${progress.pendingChallenge.floor}, casa ${progress.pendingChallenge.toSquare}.`
                : lastRoll !== null
                  ? `Último dado: ${lastRoll}.`
                  : progress.movesLeftToday > 0
                    ? 'Tudo pronto para sua próxima jogada.'
                    : 'Suas jogadas de hoje acabaram.'}
            </div>
            <button type="button" disabled={rolling || progress.movesLeftToday <= 0 || !!progress.pendingChallenge} onClick={handleRollDice} className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-400">
              {rolling ? 'Rolando dado...' : progress.pendingChallenge ? 'Desafio pendente' : progress.movesLeftToday > 0 ? 'Rolar dado da Torre' : 'Jogadas esgotadas hoje'}
            </button>
          </section>
        </div>

        {partyStatus === 'ready' ? (
          <TowerPartyPanel party={party} onCreate={handleCreateParty} onJoin={handleJoinParty} onLeave={handleLeaveParty} onRefresh={loadParty} />
        ) : (
          <section aria-labelledby="tower-party-status" className="rounded-2xl border border-slate-800 bg-[#0C0F17] p-5">
            <h2 id="tower-party-status" className="font-bold text-white">Party assíncrona</h2>
            {partyStatus === 'loading' ? (
              <p role="status" className="mt-3 text-sm text-slate-300">Carregando party...</p>
            ) : (
              <div role="alert" className="mt-3 space-y-3 text-sm text-rose-300">
                <p>Não foi possível carregar sua party.</p>
                <button type="button" onClick={() => void loadParty()} className="rounded-lg border border-rose-400 px-3 py-2 font-semibold text-white hover:bg-rose-500/20">Tentar novamente</button>
              </div>
            )}
          </section>
        )}
        {progress.pendingChallenge && (
          <TowerChallengeModal challenge={progress.pendingChallenge} hasShield={hasShield} extraTimeQuantity={extraTimeQuantity} onSubmit={handleSubmitChallenge} onUseExtraTime={() => handleUseItem('EXTRA_TIME')} onAskOracle={handleAskOracle} />
        )}
        <TowerMerchantModal isOpen={isMerchantOpen} onClose={() => setIsMerchantOpen(false)} coins={coins} items={shopItems} merchantStatus={merchantStatus} onRetryMerchant={loadMerchant} inventory={inventory} activeEffects={activeEffects} onBuyItem={handleBuyItem} onUseItem={handleUseItem} partyMembers={partyStatus === 'ready' ? party?.members ?? [] : null} />
      </div>
    </main>
  );
}

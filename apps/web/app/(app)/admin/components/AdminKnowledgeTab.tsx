'use client';

import React, { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { apiClient } from '../../../lib/apiClient';
import { AdminKnowledgeReferences } from './AdminKnowledgeReferences';
import { AdminJobResearchPreflight } from './AdminJobResearchPreflight';
import { AdminKnowledgeIntegrations } from './AdminKnowledgeIntegrations';
import { AdminKnowledgeIngestion } from './AdminKnowledgeIngestion';
import { AdminKnowledgeQuality } from './AdminKnowledgeQuality';
import { AdminJobLearningQuality } from './AdminJobLearningQuality';
import { AdminPipelineRevisionEditor } from './AdminPipelineRevisionEditor';
import type { KnowledgeRelation } from './KnowledgeRelationsEditor';
import type { KnowledgeProvenance } from './KnowledgeProvenanceEditor';
const AdminKnowledgeGraph = dynamic(() => import('./AdminKnowledgeGraph').then((module) => module.AdminKnowledgeGraph), { ssr: false });
const AdminKnowledgeDraftEditor = dynamic(() => import('./AdminKnowledgeDraftEditor').then((module) => module.AdminKnowledgeDraftEditor), { ssr: false });
const AdminKnowledgeEntryCreateForm = dynamic(() => import('./AdminKnowledgeEntryCreateForm').then((module) => module.AdminKnowledgeEntryCreateForm), { ssr: false });

// Rodada 3 (Fase H / R9) — aba Conhecimento no MESMO padrão das abas admin
// existentes: só mostra o que a API sustenta, sem dado inventado.
// Fontes reais: GET /admin/knowledge/entries, /evolution-report,
// /review-queue, /research, /pipeline-budget e /tracks/:goal/segments.
// Sem endpoint, a seção declara a indisponibilidade em vez de fabricar.
// Segmentos são revisões no PostgreSQL:
// a aprovação executa o Piston e materializa cursos no catálogo draft.

interface KmsEntryRow {
  slug: string;
  title: string;
  status: string;
  currentVersion: number;
  topicIds: string[];
  linkedSlugs: string[];
  relations?: KnowledgeRelation[];
  versionsCount: number;
  draftVersions: number;
  lastChange: string | null;
}

interface KmsEntryDetail {
  slug: string;
  title: string;
  status: string;
  currentVersion: number;
  topicIds: string[];
  archiveReason?: string | null;
  canCreateDraft: boolean;
  versions: Array<{ version: number; status: string; summary: string; keyExamples: string[]; contentMarkdown?: string | null; baseVersion?: number | null; linkedSlugs?: string[]; relations?: KnowledgeRelation[]; provenance?: KnowledgeProvenance; reviewHash?: string | null; reviewNote?: string | null }>;
}
const NO_LINKS: string[] = [];

interface EvolutionReport {
  entriesByStatus?: Record<string, number>;
  versionsByStatus?: Record<string, number>;
  staleEntries?: Array<{ slug: string; reason: string }>;
  queue?: { openByKind?: Record<string, number>; pendingSync?: unknown[]; pendingSyncVersions?: unknown[] };
  coverage?: { totalFiles?: number; fed?: number; unfed?: number } | null;
  coverageSource?: string;
  changelogTotal?: number;
}

interface ReviewQueue {
  open?: Array<{ id: string; kind: string; confidence: number }>;
  resolved?: Array<{ id: string; kind: string }>;
  counts?: { open: number; resolved: number };
}

interface SegmentRow {
  stageSlug: string;
  title: string;
  order: number;
  status: string;
  activities: number;
  segmentVersion: number;
  generatedAt: string | null;
  contentHash: string | null;
  error: string | null;
  topics: string[];
  language: string;
}

interface SegmentRevision {
  stageSlug: string;
  version: number;
  contentHash: string | null;
  payload: unknown;
  report: unknown;
}

async function readJson(res: Response): Promise<unknown> {
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export const AdminKnowledgeTab: React.FC<{ onDraftDirtyChange: (dirty: boolean) => void }> = ({ onDraftDirtyChange }) => {
  const [entries, setEntries] = useState<KmsEntryRow[] | null>(null);
  const [canCreateEntries, setCanCreateEntries] = useState(false);
  const [creatingEntry, setCreatingEntry] = useState(false);
  const [entriesError, setEntriesError] = useState<string | null>(null);
  const [entrySearch, setEntrySearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [entryDetail, setEntryDetail] = useState<KmsEntryDetail | null>(null);
  const [entryDetailError, setEntryDetailError] = useState<string | null>(null);
  const [detailRevision, setDetailRevision] = useState(0);
  const [editingEntry, setEditingEntry] = useState(false);
  const [draftDirty, setDraftDirty] = useState(false);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [reviewVersion, setReviewVersion] = useState<number | null>(null);
  const [publishBusy, setPublishBusy] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [reviewReason, setReviewReason] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [archiveReason, setArchiveReason] = useState('');
  const [archiveBusy, setArchiveBusy] = useState(false);
  const updateDraftDirty = useCallback((dirty: boolean) => {
    setDraftDirty(dirty);
    onDraftDirtyChange(dirty);
  }, [onDraftDirtyChange]);
  const [report, setReport] = useState<EvolutionReport | null>(null);
  const [queue, setQueue] = useState<ReviewQueue | null>(null);
  const [research, setResearch] = useState<Array<{ id: string; goal: string; status: string }> | null>(null);
  const [budget, setBudget] = useState<{ date: string; cap: number; used: number; remaining: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [goalSlug, setGoalSlug] = useState('');
  const [segments, setSegments] = useState<SegmentRow[] | null>(null);
  const [segmentsError, setSegmentsError] = useState<string | null>(null);
  const [segmentsBusy, setSegmentsBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [revision, setRevision] = useState<SegmentRevision | null>(null);
  const [importStage, setImportStage] = useState<string | null>(null);
  const [importJson, setImportJson] = useState('');
  const [advancedImport, setAdvancedImport] = useState(false);
  const [generationMode, setGenerationMode] = useState<'template' | 'ai-complete'>('template');
  const [includeProject, setIncludeProject] = useState(false);
  const [targetLevel, setTargetLevel] = useState<'beginner' | 'junior' | 'mid'>('beginner');
  const [learningObjective, setLearningObjective] = useState('');

  const load = useCallback(async () => {
    setError(null);
    setEntriesError(null);
    await Promise.all([
      (async () => {
        try {
          const [rows, capabilities] = await Promise.all([
            apiClient.get('/admin/knowledge/entries').then(readJson) as Promise<KmsEntryRow[]>,
            apiClient.get('/admin/knowledge/entries/capabilities').then(readJson) as Promise<{ canCreateEntries: boolean }>,
          ]);
          setEntries(rows);
          setCanCreateEntries(capabilities.canCreateEntries === true);
        } catch (err) {
          setEntries(null);
          setCanCreateEntries(false);
          setEntriesError(err instanceof Error ? err.message : 'Falha ao carregar entradas.');
        }
      })(),
      (async () => {
        try {
          const [r, q, res, b] = await Promise.all([
            apiClient.get('/admin/knowledge/evolution-report').then(readJson) as Promise<EvolutionReport>,
            apiClient.get('/admin/knowledge/review-queue').then(readJson) as Promise<ReviewQueue>,
            apiClient.get('/admin/knowledge/research').then(readJson) as Promise<Array<{ id: string; goal: string; status: string }>>,
            apiClient.get('/admin/knowledge/pipeline-budget').then(readJson) as Promise<{ date: string; cap: number; used: number; remaining: number }>,
          ]);
          setReport(r);
          setQueue(q);
          setResearch(res);
          setBudget(b);
        } catch (err) {
          setReport(null);
          setQueue(null);
          setResearch(null);
          setBudget(null);
          setError(err instanceof Error ? err.message : 'Falha ao carregar o conhecimento.');
        }
      })(),
    ]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!selectedSlug) return;
    let active = true;
    const slug = selectedSlug;
    setEntryDetail(null);
    setEntryDetailError(null);
    void readJsonPromise();
    async function readJsonPromise() {
      try {
        const detail = await readJson(await apiClient.get(`/admin/knowledge/entries/${encodeURIComponent(slug)}`)) as KmsEntryDetail;
        if (active) setEntryDetail(detail);
      } catch (err) {
        if (active) setEntryDetailError(err instanceof Error ? err.message : 'Falha ao carregar entrada.');
      }
    }
    return () => { active = false; };
  }, [selectedSlug, detailRevision]);

  useEffect(() => {
    if (!draftDirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [draftDirty]);

  const selectEntry = (slug: string) => {
    if (publishBusy) return;
    if (slug === selectedSlug) return;
    if (draftDirty && !window.confirm('Descartar alterações não salvas?')) return;
    updateDraftDirty(false);
    setEditingEntry(false);
    setDraftNotice(null);
    setReviewVersion(null);
    setPublishError(null);
    setCreatingEntry(false);
    setSelectedSlug(slug);
  };

  const handleEntryCreated = async (slug: string) => {
    updateDraftDirty(false);
    setCreatingEntry(false);
    setDraftNotice('Entrada criada como rascunho. Revise e publique para ativá-la.');
    await load();
    setSelectedSlug(slug);
    setDetailRevision((value) => value + 1);
  };

  const loadSegments = useCallback(async () => {
    const slug = goalSlug.trim();
    if (!slug) {
      setSegmentsError('Informe o slug do objetivo (ex.: desenvolvedor-java).');
      return;
    }
    setSegmentsBusy(true);
    setSegmentsError(null);
    try {
      const data = (await readJson(await apiClient.get(`/admin/knowledge/tracks/${encodeURIComponent(slug)}/segments`))) as SegmentRow[];
      setSegments(data);
    } catch (err) {
      setSegmentsError(err instanceof Error ? err.message : 'Falha ao carregar segmentos.');
      setSegments(null);
    } finally {
      setSegmentsBusy(false);
    }
  }, [goalSlug]);

  const actSegment = useCallback(
    async (stageSlug: string, action: 'generate' | 'approve', segment?: SegmentRow) => {
      const slug = goalSlug.trim();
      setSegmentsBusy(true);
      setNotice(null);
      try {
        if (action === 'approve') {
          if (!segment?.contentHash) throw new Error('Recarregue o segmento e revise o conteúdo antes de aprovar.');
          if (revision?.stageSlug !== stageSlug || revision.version !== segment.segmentVersion || revision.contentHash !== segment.contentHash) {
            throw new Error('Abra a revisão desta versão antes de aprovar.');
          }
          await readJson(await apiClient.post(`/admin/knowledge/tracks/${encodeURIComponent(slug)}/segments/${encodeURIComponent(stageSlug)}/approve`, { version: segment.segmentVersion, contentHash: segment.contentHash }));
          setNotice(`Segmento ${stageSlug} validado no Piston e importado no catálogo como rascunho. Publique a trilha na área de trilhas.`);
        } else {
          if (!segment) throw new Error('segmento desconhecido para gerar');
          if (generationMode === 'ai-complete' && !learningObjective.trim()) throw new Error('Informe o objetivo de aprendizagem do público-alvo.');
          const result = await readJson(
            await apiClient.post(`/admin/knowledge/tracks/${encodeURIComponent(slug)}/segments/${encodeURIComponent(stageSlug)}/generate`, {
              title: segment.title,
              topics: segment.topics,
              stageOrder: segment.order,
              language: segment.language,
              segmentVersion: Math.max(1, segment.segmentVersion),
              generationMode,
              includeProject: generationMode === 'ai-complete' && includeProject,
              ...(generationMode === 'ai-complete' ? { targetLevel, learningObjective: learningObjective.trim() } : {}),
            }),
          ) as { queued: boolean };
          setNotice(result.queued
            ? `Geração do segmento ${stageSlug} enfileirada (fila track-generation, T3).`
            : `A revisão de ${stageSlug} já existe ou está em geração; nenhuma nova geração foi iniciada.`);
        }
        await loadSegments();
      } catch (err) {
        setNotice(err instanceof Error ? `Falha: ${err.message}` : 'Falha na ação.');
      } finally {
        setSegmentsBusy(false);
      }
    },
    [goalSlug, loadSegments, revision, generationMode, includeProject, targetLevel, learningObjective],
  );

  const inspectSegment = async (segment: SegmentRow) => {
    setSegmentsBusy(true);
    setRevision(null);
    setSegmentsError(null);
    try {
      const data = await readJson(await apiClient.get(
        `/admin/knowledge/tracks/${encodeURIComponent(goalSlug.trim())}/segments/${encodeURIComponent(segment.stageSlug)}/revisions/${segment.segmentVersion}`,
      )) as Omit<SegmentRevision, 'stageSlug'>;
      setRevision({ ...data, stageSlug: segment.stageSlug });
    } catch (err) {
      setSegmentsError(err instanceof Error ? err.message : 'Falha ao carregar revisão.');
    } finally {
      setSegmentsBusy(false);
    }
  };

  const importRevision = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!importStage) return;
    setSegmentsBusy(true);
    setNotice(null);
    try {
      let payload: unknown;
      try {
        payload = JSON.parse(importJson);
      } catch {
        throw new Error('O conteúdo da revisão precisa ser um JSON válido.');
      }
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new Error('O conteúdo da revisão precisa ser um objeto JSON.');
      }
      await readJson(await apiClient.post(
        `/admin/knowledge/tracks/${encodeURIComponent(goalSlug.trim())}/segments/${encodeURIComponent(importStage)}/import`,
        { payload },
      ));
      setRevision(null);
      setImportStage(null);
      setImportJson('');
      setNotice(`Revisão de ${importStage} importada como rascunho. Revise e aprove antes de publicar.`);
      await loadSegments();
    } catch (err) {
      setNotice(err instanceof Error ? `Falha: ${err.message}` : 'Falha ao importar revisão.');
    } finally {
      setSegmentsBusy(false);
    }
  };

  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookTags, setBookTags] = useState('');
  const [bookLevel, setBookLevel] = useState('all');
  const [bookContentMd, setBookContentMd] = useState('');
  const [bookBusy, setBookBusy] = useState(false);
  const [bookFeedback, setBookFeedback] = useState<string | null>(null);

  const handleIngestBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle.trim() || !bookContentMd.trim()) {
      setBookFeedback('Título e conteúdo Markdown são obrigatórios.');
      return;
    }
    setBookBusy(true);
    setBookFeedback(null);
    try {
      const res = await apiClient.post('/admin/knowledge/ingest-book', {
        title: bookTitle.trim(),
        author: bookAuthor.trim() || undefined,
        tags: bookTags.split(',').map((t) => t.trim()).filter(Boolean),
        level: bookLevel,
        contentMd: bookContentMd,
      });
      const data = (await readJson(res)) as { slug: string; path: string };
      setBookFeedback(`Documento ingerido com sucesso! Slug: ${data.slug}`);
      setBookTitle('');
      setBookAuthor('');
      setBookTags('');
      setBookContentMd('');
    } catch (err) {
      setBookFeedback(`Falha ao ingerir: ${(err as Error).message}`);
    } finally {
      setBookBusy(false);
    }
  };

  const currentEntryVersion = entryDetail?.versions.find((version) => version.version === entryDetail.currentVersion);
  const latestEntryVersion = entryDetail?.versions.reduce<(typeof entryDetail.versions)[number] | undefined>(
    (latest, version) => !latest || version.version > latest.version ? version : latest, undefined,
  );
  const editorBase = latestEntryVersion?.status === 'draft' && latestEntryVersion.baseVersion === entryDetail?.currentVersion
    ? latestEntryVersion : currentEntryVersion ?? latestEntryVersion;
  const reviewedDraft = entryDetail?.versions.find((version) => version.version === reviewVersion && version.status === 'draft');
  const visibleEntries = entries?.filter((entry) => {
    const query = entrySearch.trim().toLocaleLowerCase('pt-BR');
    const topic = topicFilter.trim().toLocaleLowerCase('pt-BR');
    return (!query || `${entry.title} ${entry.slug} ${entry.status} ${entry.topicIds.join(' ')}`.toLocaleLowerCase('pt-BR').includes(query))
      && (statusFilter === 'all' || entry.status === statusFilter)
      && (!topic || entry.topicIds.some((id) => id.toLocaleLowerCase('pt-BR').includes(topic)));
  }) ?? [];

  const publishReviewedDraft = async () => {
    if (!entryDetail || !reviewedDraft?.reviewHash || publishBusy) return;
    if (!window.confirm(`Publicar a versão ${reviewedDraft.version} de ${entryDetail.title}?`)) return;
    setPublishBusy(true);
    setPublishError(null);
    try {
      await readJson(await apiClient.post(
        `/admin/knowledge/entries/${encodeURIComponent(entryDetail.slug)}/versions/${reviewedDraft.version}/publish`,
        { reviewHash: reviewedDraft.reviewHash },
      ));
      setReviewVersion(null);
      setDraftNotice(`Versão ${reviewedDraft.version} publicada no banco.`);
      setDetailRevision((value) => value + 1);
      await load();
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : 'Não foi possível publicar.');
    } finally {
      setPublishBusy(false);
    }
  };

  const rejectReviewedDraft = async () => {
    if (!entryDetail || !reviewedDraft || !reviewReason.trim() || reviewBusy) return;
    setReviewBusy(true);
    setPublishError(null);
    try {
      await readJson(await apiClient.post(
        `/admin/knowledge/entries/${encodeURIComponent(entryDetail.slug)}/versions/${reviewedDraft.version}/reject`,
        { reason: reviewReason.trim() },
      ));
      setReviewVersion(null);
      setReviewReason('');
      setDraftNotice(`Versão ${reviewedDraft.version} rejeitada. A justificativa foi registrada.`);
      setDetailRevision((value) => value + 1);
      await load();
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : 'Não foi possível rejeitar a versão.');
    } finally {
      setReviewBusy(false);
    }
  };

  const archiveSelectedEntry = async () => {
    if (!entryDetail || !archiveReason.trim() || archiveBusy) return;
    if (!window.confirm(`Arquivar "${entryDetail.title}"? Ela deixará de ser usada pela tutora.`)) return;
    setArchiveBusy(true);
    setPublishError(null);
    try {
      await readJson(await apiClient.post(
        `/admin/knowledge/entries/${encodeURIComponent(entryDetail.slug)}/archive`,
        { reason: archiveReason.trim() },
      ));
      setArchiveReason('');
      setDraftNotice('Entrada arquivada e removida do conhecimento ativo da tutora.');
      setDetailRevision((value) => value + 1);
      await load();
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : 'Não foi possível arquivar a entrada.');
    } finally {
      setArchiveBusy(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h2 className="text-xl font-bold text-white font-heading">Conhecimento (KMS + trilhas incrementais)</h2>
        <p className="text-xs text-[#A1A1AA] mt-0.5">
          Curadoria de entradas, fila de revisão, pesquisas e segmentos. No modo legado, decisões KMS exigem sincronização;
          no modo banco, rascunhos Markdown exigem revisão antes da publicação.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          Não foi possível carregar o relatório, a fila, as pesquisas ou o orçamento: {error}
        </div>
      )}
      <AdminKnowledgeIntegrations />
      <AdminKnowledgeIngestion />
      <AdminKnowledgeQuality />
      <AdminJobLearningQuality />
      <AdminKnowledgeReferences />
      <AdminJobResearchPreflight />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-[#121217] border border-[#27272A] space-y-2">
          <h3 className="text-base font-bold text-white font-heading">Evolução</h3>
          {report ? (
            <div className="text-xs text-zinc-400 space-y-1">
              <p>Entradas por status: {JSON.stringify(report.entriesByStatus ?? {})}</p>
              <p>Versões por status: {JSON.stringify(report.versionsByStatus ?? {})}</p>
              <p>Changelog: {report.changelogTotal ?? 0} itens</p>
              {report.coverage ? (
                <p>Cobertura: {report.coverage.fed ?? 0} alimentados / {report.coverage.totalFiles ?? 0} arquivos
                  {report.coverage.unfed ? ` (${report.coverage.unfed} sem entrada)` : ''}</p>
              ) : <p>Cobertura indisponível: {report.coverageSource ?? 'registro de importação não disponível'}.</p>}
              <p>Fila aberta por tipo: {JSON.stringify(report.queue?.openByKind ?? {})}</p>
              <p>Obsoletas pendentes: {report.staleEntries?.length ?? 0}</p>
            </div>
          ) : error ? (
            <p className="text-xs text-zinc-400">Relatório indisponível.</p>
          ) : (
            <p className="text-xs text-zinc-400">Carregando relatório de evolução…</p>
          )}
        </div>

        <div className="p-6 rounded-2xl bg-[#121217] border border-[#27272A] space-y-2">
          <h3 className="text-base font-bold text-white font-heading">Orçamento do pipeline</h3>
          {budget ? (
            <div className="text-xs text-zinc-400 space-y-1">
              <p>
                {budget.date}: {budget.used}/{budget.cap} chamadas LLM do dia (restam {budget.remaining}).
              </p>
              <p className="text-[11px]">Limite diário UTC compartilhado, configurado no servidor; cada tentativa ao provedor consome uma reserva.</p>
            </div>
          ) : (
            <p className="text-xs text-zinc-400">{error ? 'Orçamento indisponível.' : 'Carregando orçamento…'}</p>
          )}
        </div>

        <div className="p-6 rounded-2xl bg-[#121217] border border-[#27272A] space-y-2">
          <h3 className="text-base font-bold text-white font-heading">Pesquisas</h3>
          {research ? (
            research.length === 0 ? (
              <p className="text-xs text-zinc-400">Nenhuma pesquisa registrada.</p>
            ) : (
              <ul className="text-xs text-zinc-400 space-y-1">
                {research.slice(0, 10).map((r) => (
                  <li key={r.id}>
                    {r.goal} — <span className="text-white">{r.status}</span>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <p className="text-xs text-zinc-400">{error ? 'Pesquisas indisponíveis.' : 'Carregando pesquisas…'}</p>
          )}
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-[#121217] border border-[#27272A] space-y-3">
        <h3 className="text-base font-bold text-white font-heading">Entradas KMS</h3>
        <p className="text-xs text-zinc-400">O conteúdo aprovado permanece sujeito ao fluxo de revisão do KMS.</p>
        {canCreateEntries && !creatingEntry && !editingEntry && (
          <button type="button" onClick={() => { setDraftNotice(null); setCreatingEntry(true); }}
            className="rounded-lg bg-[#8257e5] px-4 py-2 text-sm font-semibold text-white">
            Nova entrada
          </button>
        )}
        {creatingEntry && entries && (
          <AdminKnowledgeEntryCreateForm
            entries={entries}
            onDirtyChange={updateDraftDirty}
            onCreated={(slug) => void handleEntryCreated(slug)}
            onCancel={() => {
              if (draftDirty && !window.confirm('Descartar a nova entrada não salva?')) return;
              updateDraftDirty(false);
              setCreatingEntry(false);
            }}
          />
        )}
        {entries ? (
          entries.length === 0 ? (
            <p className="text-xs text-zinc-400">Nenhuma entrada KMS cadastrada.</p>
          ) : (
            <>
              <h4 className="text-sm font-semibold text-white">Grafo de conhecimento</h4>
              <AdminKnowledgeGraph entries={entries} onSelect={selectEntry} />
              {selectedSlug && (
                <section aria-label="Detalhes da entrada" className="rounded-xl border border-[#454057] bg-[#191a25] p-4 text-sm">
                  {entryDetailError ? <p role="alert" className="text-red-300">{entryDetailError}</p> : entryDetail ? (
                    <>
                      <h4 className="font-semibold text-white">{entryDetail.title}</h4>
                      <p className="mt-1 text-xs text-zinc-400">{entryDetail.slug} · versão atual {entryDetail.currentVersion}</p>
                      {currentEntryVersion ? (
                        <p className="mt-3 whitespace-pre-wrap text-zinc-300">{currentEntryVersion.summary}</p>
                      ) : <p className="mt-3 text-zinc-400">Versão atual não encontrada nesta entrada.</p>}
                      {entryDetail.status === 'archived' && entryDetail.archiveReason && (
                        <p className="mt-2 text-xs text-amber-300">Motivo do arquivamento: {entryDetail.archiveReason}</p>
                      )}
                      {entryDetail.status === 'active' && currentEntryVersion?.status === 'active' && (currentEntryVersion.linkedSlugs?.length ?? 0) > 0 && (
                        <div className="mt-3 text-xs text-zinc-300">
                          <span>Notas vinculadas publicadas: </span>
                          {currentEntryVersion.linkedSlugs?.map((slug) => (
                            <button key={slug} type="button" onClick={() => selectEntry(slug)}
                              disabled={!entries.some((entry) => entry.slug === slug)}
                              className="mr-2 underline decoration-emerald-500 disabled:no-underline">{slug}</button>
                          ))}
                        </div>
                      )}
                      {draftNotice && <p role="status" className="mt-3 text-emerald-300">{draftNotice}</p>}
                      {entryDetail.canCreateDraft && editorBase && latestEntryVersion && ['active', 'draft'].includes(entryDetail.status) && (
                        editingEntry ? (
                          <AdminKnowledgeDraftEditor
                            key={`${entryDetail.slug}:${latestEntryVersion.version}`}
                            slug={entryDetail.slug}
                            expectedCurrentVersion={entryDetail.currentVersion}
                            expectedLatestVersion={latestEntryVersion.version}
                            initialSummary={editorBase.summary}
                            initialMarkdown={editorBase.contentMarkdown ?? editorBase.summary}
                            initialLinkedSlugs={editorBase.linkedSlugs ?? NO_LINKS}
                            initialRelations={editorBase.relations}
                            initialProvenance={editorBase.provenance}
                            entries={entries}
                            onDirtyChange={updateDraftDirty}
                            onCancel={() => {
                              if (draftDirty && !window.confirm('Descartar alterações não salvas?')) return;
                              updateDraftDirty(false);
                              setEditingEntry(false);
                            }}
                            onSaved={() => {
                              updateDraftDirty(false);
                              setEditingEntry(false);
                              setReviewVersion(null);
                              setDraftNotice('Rascunho salvo. Revise antes de publicar.');
                              setDetailRevision((value) => value + 1);
                              void load();
                            }}
                          />
                        ) : (
                          <button type="button" onClick={() => { setDraftNotice(null); setEditingEntry(true); }} className="mt-3 rounded-lg border border-[#8257e5] px-3 py-2 text-xs font-semibold text-white">
                            Editar rascunho
                          </button>
                        )
                      )}
                      {!editingEntry && entryDetail.versions.filter((version) => version.status === 'draft' && version.reviewHash).map((version) => (
                        <button key={version.version} type="button" disabled={publishBusy}
                          onClick={() => { setReviewVersion(version.version); setPublishError(null); }}
                          className="ml-2 mt-3 rounded-lg border border-emerald-500 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                          Revisar v{version.version}
                        </button>
                      ))}
                      {!editingEntry && reviewedDraft && (
                        <section aria-label={`Revisão da versão ${reviewedDraft.version}`} className="mt-4 space-y-3 rounded-lg border border-emerald-700 bg-[#10111a] p-4">
                          <h5 className="font-semibold text-white">Revisão da versão {reviewedDraft.version}</h5>
                          <p className="text-xs text-zinc-400">Base: v{reviewedDraft.baseVersion} · Tópicos: {(entryDetail.topicIds ?? []).join(', ') || 'nenhum'}</p>
                          <p className="text-xs text-zinc-400">A tutora utiliza o resumo e os exemplos aprovados; o Markdown completo não é usado na consulta.</p>
                          <p className="whitespace-pre-wrap"><strong>Resumo para a tutora:</strong> {reviewedDraft.summary}</p>
                          <p className="text-xs text-zinc-300"><strong>Exemplos:</strong> {reviewedDraft.keyExamples.join(' · ') || 'nenhum'}</p>
                          <p className="text-xs text-zinc-300"><strong>Relações:</strong> {(reviewedDraft.relations ?? (reviewedDraft.linkedSlugs ?? []).map((slug) => ({ slug, type: 'related' as const }))).map((relation) => `${relation.type}: ${relation.slug}`).join(' · ') || 'nenhuma'}</p>
                          <p className="text-xs text-zinc-300"><strong>Procedência:</strong> {[
                            reviewedDraft.provenance?.sourceReference,
                            reviewedDraft.provenance?.sourceUrl,
                            reviewedDraft.provenance?.author && `Autoria: ${reviewedDraft.provenance.author}`,
                            reviewedDraft.provenance?.license && `Licença/base de uso: ${reviewedDraft.provenance.license}`,
                          ].filter(Boolean).join(' · ') || 'não informada'}</p>
                          <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[#191a25] p-3 text-xs text-zinc-200">{reviewedDraft.contentMarkdown}</pre>
                          <details className="rounded-lg border border-[#454057] p-3">
                            <summary className="cursor-pointer text-xs font-semibold">Comparar com a versão ativa</summary>
                            <div className="mt-3 grid gap-3 md:grid-cols-2">
                              <article className="min-w-0 rounded-lg bg-[#191a25] p-3">
                                <h6 className="text-xs font-semibold text-zinc-300">
                                  {currentEntryVersion?.status === 'active' ? `Aprovada v${currentEntryVersion.version}` : 'Ainda não há versão aprovada'}
                                </h6>
                                {currentEntryVersion?.status === 'active'
                                  ? <><p className="mt-2 text-xs">{currentEntryVersion.summary}</p><pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-words text-xs text-zinc-400">{currentEntryVersion.contentMarkdown ?? currentEntryVersion.summary}</pre></>
                                  : <p className="mt-2 text-xs text-zinc-400">Esta será a primeira publicação da entrada.</p>}
                              </article>
                              <article className="min-w-0 rounded-lg bg-[#191a25] p-3">
                                <h6 className="text-xs font-semibold text-emerald-300">Proposta v{reviewedDraft.version}</h6>
                                <p className="mt-2 text-xs">{reviewedDraft.summary}</p>
                                <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-words text-xs text-zinc-400">{reviewedDraft.contentMarkdown}</pre>
                              </article>
                            </div>
                          </details>
                          {publishError && (
                            <div>
                              <p role="alert" className="text-rose-300">{publishError}</p>
                              <button type="button" onClick={() => {
                                setPublishError(null);
                                setReviewVersion(null);
                                setDetailRevision((value) => value + 1);
                              }} className="mt-2 text-xs text-zinc-200 underline">Recarregar entrada</button>
                            </div>
                          )}
                          {reviewedDraft.baseVersion !== entryDetail.currentVersion && <p role="alert" className="text-amber-300">A versão de base mudou. Crie e revise um novo rascunho.</p>}
                          <button type="button" disabled={publishBusy || reviewedDraft.baseVersion !== entryDetail.currentVersion}
                            onClick={() => void publishReviewedDraft()} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                            {publishBusy ? 'Publicando…' : 'Confirmar publicação'}
                          </button>
                          <label className="block text-xs text-zinc-300">Justificativa para rejeitar
                            <textarea value={reviewReason} maxLength={1000} rows={2} onChange={(event) => setReviewReason(event.target.value)}
                              className="mt-1 w-full rounded-lg border border-[#454057] bg-[#191a25] p-2 text-sm text-white" />
                          </label>
                          <button type="button" disabled={reviewBusy || !reviewReason.trim()} onClick={() => void rejectReviewedDraft()}
                            className="rounded-lg border border-rose-500 px-3 py-2 text-xs font-semibold text-rose-200 disabled:opacity-50">
                            {reviewBusy ? 'Registrando…' : 'Rejeitar com justificativa'}
                          </button>
                        </section>
                      )}
                      {canCreateEntries && ['active', 'draft'].includes(entryDetail.status) && (
                        <div className="mt-4 rounded-lg border border-amber-800 p-3">
                          <label className="block text-xs text-zinc-300">Justificativa para arquivar
                            <input value={archiveReason} maxLength={1000} onChange={(event) => setArchiveReason(event.target.value)}
                              className="mt-1 w-full rounded-lg border border-[#454057] bg-[#10111a] p-2 text-sm text-white" />
                          </label>
                          <button type="button" disabled={archiveBusy || !archiveReason.trim()} onClick={() => void archiveSelectedEntry()}
                            className="mt-2 rounded-lg border border-amber-600 px-3 py-2 text-xs font-semibold text-amber-200 disabled:opacity-50">
                            {archiveBusy ? 'Arquivando…' : 'Arquivar entrada'}
                          </button>
                        </div>
                      )}
                    </>
                  ) : <p role="status" className="text-zinc-400">Carregando entrada…</p>}
                </section>
              )}
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block text-xs text-zinc-300">Buscar entradas
                  <input type="search" value={entrySearch} onChange={(event) => setEntrySearch(event.target.value)} placeholder="Título, slug ou tópico" className="mt-2 w-full rounded-xl border border-[#353645] bg-[#10111a] px-3 py-2.5 text-sm text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#bdaaff]" />
                </label>
                <label className="block text-xs text-zinc-300">Filtrar por status
                  <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="mt-2 w-full rounded-xl border border-[#353645] bg-[#10111a] px-3 py-2.5 text-sm text-white">
                    <option value="all">Todos</option><option value="active">Ativas</option><option value="draft">Rascunhos</option><option value="archived">Arquivadas</option><option value="superseded">Substituídas</option>
                  </select>
                </label>
                <label className="block text-xs text-zinc-300">Filtrar por tópico
                  <input type="search" value={topicFilter} onChange={(event) => setTopicFilter(event.target.value)} placeholder="Ex.: python" className="mt-2 w-full rounded-xl border border-[#353645] bg-[#10111a] px-3 py-2.5 text-sm text-white" />
                </label>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {visibleEntries.map((e) => (
                  <li key={e.slug} className="min-w-0 rounded-xl border border-[#303140] bg-[#191a25] p-4 text-xs text-zinc-400">
                    <button type="button" onClick={() => selectEntry(e.slug)} aria-pressed={selectedSlug === e.slug} className="break-words text-left text-sm font-semibold text-white underline decoration-[#8257e5] underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#bdaaff]">{e.title}</button>
                    <p className="mt-1 break-all">{e.slug}</p>
                    <p className="mt-3"><span className="rounded-full bg-[#8257e5]/15 px-2 py-1 text-[#c5b5ff]">{e.status}</span> <span className="ml-1">v{e.currentVersion} · {e.versionsCount} versões ({e.draftVersions} draft)</span></p>
                  </li>
                ))}
              </ul>
              {!visibleEntries.length && <p role="status" className="text-xs text-zinc-400">Nenhuma entrada encontrada com esses filtros.</p>}
            </>
          )
        ) : entriesError ? (
          <p role="alert" className="text-xs text-red-300">Não foi possível carregar as entradas: {entriesError}</p>
        ) : (
          <p className="text-xs text-zinc-400">Carregando entradas…</p>
        )}
        <h3 className="text-base font-bold text-white font-heading pt-2">Fila de revisão</h3>
        {queue ? (
          <p className="text-xs text-zinc-400">
            Abertos: {queue.counts?.open ?? 0} · Resolvidos: {queue.counts?.resolved ?? 0}
            {(queue.open ?? []).slice(0, 5).map((i) => (
              <span key={i.id} className="block">
                {i.id} ({i.kind}, confiança {i.confidence})
              </span>
            ))}
          </p>
        ) : (
          <p className="text-xs text-zinc-400">{error ? 'Fila indisponível.' : 'Carregando fila…'}</p>
        )}
      </div>

      <div className="p-6 rounded-2xl bg-[#121217] border border-[#27272A] space-y-3">
        <h3 className="text-base font-bold text-white font-heading">Segmentos incrementais (por objetivo)</h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={goalSlug}
            disabled={segmentsBusy}
            onChange={(e) => { setGoalSlug(e.target.value); setSegments(null); setRevision(null); setImportStage(null); setImportJson(''); }}
            placeholder="slug do objetivo (ex.: desenvolvedor-java)"
            className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-2.5 text-sm text-white outline-none focus:border-[#8257E5]"
          />
          <button
            type="button"
            onClick={loadSegments}
            disabled={segmentsBusy}
            className="rounded-xl bg-[#8257E5] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
          >
            Carregar segmentos
          </button>
        </div>
        <label className="block text-xs text-zinc-300">Modo para gerar segmentos
          <select value={generationMode} disabled={segmentsBusy} onChange={(event) => setGenerationMode(event.target.value === 'ai-complete' ? 'ai-complete' : 'template')} className="ml-2 rounded border border-zinc-700 bg-zinc-900 p-2 text-white">
            <option value="template">Modelo existente</option>
            <option value="ai-complete">Rascunho completo com IA</option>
          </select>
        </label>
        {generationMode === 'ai-complete' && <div className="space-y-2 text-xs text-zinc-400">
          <p>Exige provedor configurado e até 3 tópicos distintos. Envia o contexto aprovado ao provedor e consome o orçamento do pipeline; até 4 lotes de 3 tentativas, além das tentativas do provedor. Nada é publicado automaticamente.</p>
          <label className="block">Nível pretendido
            <select className="ml-2 rounded border border-zinc-700 bg-zinc-900 p-2 text-white" value={targetLevel} disabled={segmentsBusy}
              onChange={(event) => {
                const value = event.target.value;
                if (value === 'beginner' || value === 'junior' || value === 'mid') setTargetLevel(value);
              }}>
              <option value="beginner">Iniciante</option><option value="junior">Júnior</option><option value="mid">Pleno</option>
            </select>
          </label>
          <label className="block">Objetivo de aprendizagem do público-alvo (sem dados pessoais)
            <input value={learningObjective} maxLength={500} disabled={segmentsBusy} onChange={(event) => setLearningObjective(event.target.value)}
              className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 p-2 text-white" />
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={includeProject} disabled={segmentsBusy} onChange={(event) => setIncludeProject(event.target.checked)} /> Incluir projeto integrador em rascunho</label>
        </div>}
        {segmentsError && <p className="text-xs text-rose-300">{segmentsError}</p>}
        {notice && <p className="text-xs text-emerald-300">{notice}</p>}
        {segments && segments.length === 0 && <p className="text-xs text-zinc-400">Trilha sem etapas no esqueleto.</p>}
        {segments && segments.length > 0 && (
          <ul className="text-xs text-zinc-400 space-y-2">
            {segments.map((s) => (
              <li key={s.stageSlug} className="flex flex-wrap items-center gap-2 bg-[#181820] border border-[#27272A] rounded-xl p-3">
                <span className="text-white font-semibold">
                  {s.order}. {s.title}
                </span>
                <span>· {s.status}</span>
                <span>· {s.activities} atividades</span>
                {s.status === 'failed' && s.error && <span role="alert" className="text-rose-300">
                  {s.error === 'AiGenerationResponseError' ? 'Resposta da IA inválida após três tentativas; revise as opções e tente novamente.' : `Falha na geração (${s.error}).`}
                </span>}
                {s.contentHash && (
                  <button type="button" onClick={() => inspectSegment(s)} disabled={segmentsBusy}
                    className="rounded-lg border border-zinc-600 px-3 py-1.5 text-white disabled:opacity-60">
                    Ver revisão v{s.segmentVersion}
                  </button>
                )}
                {s.status === 'draft' && (
                  <button
                    type="button"
                    onClick={() => actSegment(s.stageSlug, 'approve', s)}
                    disabled={segmentsBusy || revision?.stageSlug !== s.stageSlug || revision.version !== s.segmentVersion || revision.contentHash !== s.contentHash}
                    className="ml-auto rounded-lg bg-[#04D361]/15 border border-[#04D361]/30 text-[#04D361] px-3 py-1.5 font-bold disabled:opacity-60"
                  >
                    Aprovar segmento
                  </button>
                )}
                {(s.status === 'planned' || s.status === 'failed') && (
                  <button
                    type="button"
                    onClick={() => actSegment(s.stageSlug, 'generate', s)}
                    disabled={segmentsBusy}
                    className="ml-auto rounded-lg bg-[#8257E5]/15 border border-[#8257E5]/30 text-[#996DFF] px-3 py-1.5 font-bold disabled:opacity-60"
                  >
                    {s.status === 'failed' ? 'Tentar novamente' : 'Gerar (T3)'}
                  </button>
                )}
                {s.status === 'active' && <span className="ml-auto text-[#04D361] font-bold">materializado no catálogo</span>}
              </li>
            ))}
          </ul>
        )}
        {revision && (
          <details open className="rounded-xl border border-zinc-700 p-3">
            <summary className="text-sm text-white">Revisão {revision.stageSlug} v{revision.version}</summary>
            <p className="mt-2 break-all text-xs text-zinc-400">Hash: {revision.contentHash}</p>
            <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words text-xs text-zinc-300">
              {JSON.stringify({ payload: revision.payload, report: revision.report }, null, 2)}
            </pre>
            {!goalSlug.trim().startsWith('guided-') && <button type="button" disabled={segmentsBusy} onClick={() => {
              if (!revision.payload || typeof revision.payload !== 'object' || Array.isArray(revision.payload)) return;
              setImportStage(revision.stageSlug);
              setImportJson(JSON.stringify({ ...revision.payload, segmentVersion: revision.version + 1 }, null, 2));
              setAdvancedImport(false);
            }} className="mt-3 rounded-lg border border-zinc-600 px-3 py-1.5 text-xs text-white disabled:opacity-60">
              Preparar nova versão
            </button>}
            {goalSlug.trim().startsWith('guided-') && <p className="mt-3 text-xs text-zinc-400">Para alterar o projeto guiado, crie uma nova versão no formulário da referência publicada.</p>}
          </details>
        )}
        {importStage && (
          <form onSubmit={importRevision} className="space-y-2 rounded-xl border border-zinc-700 p-3">
            <p className="block text-sm text-white">Nova versão de {importStage}</p>
            <p className="text-xs text-zinc-400">Edite testes, referência e conteúdo. A versão atual permanece imutável; a importação não publica.</p>
            <label className="flex items-center gap-2 text-xs text-zinc-300"><input type="checkbox" checked={advancedImport} disabled={segmentsBusy}
              onChange={(event) => setAdvancedImport(event.target.checked)} /> Editar JSON avançado</label>
            {advancedImport ? <textarea aria-label="JSON da revisão" id="segment-revision-json" value={importJson} onChange={(event) => setImportJson(event.target.value)}
              disabled={segmentsBusy} rows={16} spellCheck={false}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 p-3 font-mono text-xs text-white" />
              : <fieldset disabled={segmentsBusy}><AdminPipelineRevisionEditor value={importJson} onChange={setImportJson} /></fieldset>}
            <div className="flex gap-2">
              <button type="submit" disabled={segmentsBusy} className="rounded-lg bg-[#8257E5] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60">Importar rascunho</button>
              <button type="button" disabled={segmentsBusy} onClick={() => { setImportStage(null); setImportJson(''); }}
                className="rounded-lg border border-zinc-600 px-3 py-1.5 text-xs text-white disabled:opacity-60">Cancelar</button>
            </div>
          </form>
        )}
        <p className="text-[11px] text-zinc-500">
          Aprovar valida referências e testes no Piston e cria cursos versionados, sem publicá-los automaticamente.
          A publicação é uma decisão separada na gestão de trilhas. Falhas do runner bloqueiam a publicação.
        </p>
      </div>

      {/* Pacote 2.2: Ingestão de Livros/PDFs e Artigos Técnicos (.md / .html) */}
      <div className="p-6 rounded-2xl bg-[#121217] border border-[#27272A] space-y-4">
        <div>
          <h3 className="text-base font-bold text-white font-heading">
            Ingestão KMS / RAG: Livros, PDFs e Artigos Técnicos (.md)
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            Alimenta a base de conhecimento estruturada em Markdown com frontmatter. O gerador de trilhas consulta este repositório antes de pesquisar fontes externas.
          </p>
        </div>

        <form onSubmit={handleIngestBook} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Título do Livro / Artigo</label>
              <input
                type="text"
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder="Ex: Clean Architecture & Domain-Driven Design"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-2.5 text-sm text-white outline-none focus:border-[#8257E5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Autor / Fonte</label>
              <input
                type="text"
                value={bookAuthor}
                onChange={(e) => setBookAuthor(e.target.value)}
                placeholder="Ex: Robert C. Martin / Eric Evans"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-2.5 text-sm text-white outline-none focus:border-[#8257E5]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Tags (separadas por vírgula)</label>
              <input
                type="text"
                value={bookTags}
                onChange={(e) => setBookTags(e.target.value)}
                placeholder="arquitetura, clean-code, java, typescript, microservices"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-2.5 text-sm text-white outline-none focus:border-[#8257E5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Nível de Destino</label>
              <select
                value={bookLevel}
                onChange={(e) => setBookLevel(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-2.5 text-sm text-white outline-none focus:border-[#8257E5]"
              >
                <option value="all">Todos os Níveis</option>
                <option value="beginner">Iniciante</option>
                <option value="junior">Júnior</option>
                <option value="mid">Pleno</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Conteúdo Markdown (.md estruturado)</label>
            <textarea
              rows={6}
              value={bookContentMd}
              onChange={(e) => setBookContentMd(e.target.value)}
              placeholder="Cole aqui o conteúdo técnico em formato Markdown, capítulos de livros ou resumos de artigos..."
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-2.5 text-xs text-white font-mono outline-none focus:border-[#8257E5]"
            />
          </div>

          {bookFeedback && (
            <p className={`text-xs ${bookFeedback.includes('sucesso') ? 'text-emerald-400' : 'text-rose-400'}`}>
              {bookFeedback}
            </p>
          )}

          <button
            type="submit"
            disabled={bookBusy}
            className="rounded-xl bg-[#8257E5] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#996DFF] transition-colors disabled:opacity-50"
          >
            {bookBusy ? 'Ingerindo documento...' : 'Ingerir Documento no KMS/RAG'}
          </button>
        </form>
      </div>
    </div>
  );
};

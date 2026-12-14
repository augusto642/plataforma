'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { apiFetch, API_BASE } from '../../lib/apiClient';
import { useAuth } from '../../context/AuthContext';
import {
  AdminCourseRow,
  AdminHealth,
  AdminMetrics,
  AdminPlan,
  AdminRole,
  AdminTab,
  AdminUsersPage,
} from './types';
import { initialsOf } from './utils';
import { AdminSidebar, moduleIcons } from './components/AdminSidebar';
import { AdminTopbar } from './components/AdminTopbar';
import { AdminOverviewTab } from './components/AdminOverviewTab';
import { AdminFunnelTab } from './components/AdminFunnelTab';
import { AdminUsersTab, type RoleFilter } from './components/AdminUsersTab';
import { AdminInstructorsTab } from './components/AdminInstructorsTab';
import { AdminCoursesTab } from './components/AdminCoursesTab';
import { AdminSystemHealthTab } from './components/AdminSystemHealthTab';
import { AdminAuditLogsTab } from './components/AdminAuditLogsTab';
import { AdminKnowledgeTab } from './components/AdminKnowledgeTab';
import { AdminAiRoomsTab } from './components/AdminAiRoomsTab';
import { AdminActivitiesTab } from './components/AdminActivitiesTab';
import { AdminBillingTab } from './components/AdminBillingTab';
import { AdminCertificatesTab } from './components/AdminCertificatesTab';
import { AdminCommunityTab } from './components/AdminCommunityTab';
import { AdminContactsTab } from './components/AdminContactsTab';
import { AdminOrganizationsTab } from './components/AdminOrganizationsTab';
import { AdminControlCenter } from './components/AdminControlCenter';
import { AdminTracks } from './components/AdminTracks';
import { adminModules, isAdminTab } from './navigation';
import { MaterialIcon } from '../../components/MaterialIcon';
import { adminButton, adminRequest } from './components/admin-api';

// B40/A4 (Sprint 13) — painel admin ligado à API REAL.
// Antes esta página era uma simulação completa no navegador: usuários,
// métricas de "cluster", cursos, instrutores, logs e certificados
// inventados em data/mockData.ts, persistidos em localStorage, com
// ações que só mudavam estado local e exibiam sucesso falso. Agora:
//  - métricas   -> GET /admin/metrics               (real)
//  - usuários   -> GET /admin/users (busca no servidor, real)
//  - instrutores-> GET /admin/users?role=instructor (real)
//  - cursos     -> GET /courses                     (real)
//  - saúde      -> GET /admin/health                (real)
//  - papel/plano-> PATCH /admin/users/:id/role|plan (real)
//  - instrutor  -> POST /admin/instructors          (real)
//  - funil      -> GET /analytics/funnel (AdminFunnelTab, desde a
//                  Sprint 8 — única aba que já era real)

type Toast = { message: string; type: 'success' | 'error' } | null;

async function readError(res: Response, fallback: string): Promise<string> {
  const body = await res.json().catch(() => null);
  return body?.message || `${fallback} (HTTP ${res.status})`;
}

export default function AdminDashboardPage() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <p role="status" className="min-h-screen bg-[#09090A] p-8 text-zinc-300">Verificando acesso administrativo...</p>;
  if (user?.role !== 'admin') return <main className="flex min-h-screen items-center justify-center bg-[#09090A] p-6 text-white">
    <div className="space-y-4"><h1 className="text-xl font-bold">Área restrita a administradores</h1>
      <p className="text-sm text-zinc-400">Use uma conta autorizada para gerenciar a plataforma.</p>
      <Link href="/login" className={adminButton}>Entrar</Link> <Link href="/dashboard" className={adminButton}>Voltar ao painel</Link>
    </div>
  </main>;
  return <AuthorizedAdminDashboard key={user.id} />;
}

function AuthorizedAdminDashboard() {
  const { user: sessionUser } = useAuth();
  const [currentTab, setCurrentTab] = useState<AdminTab>('overview');
  const activeTab = useRef<AdminTab>('overview');
  const knowledgeDraftDirty = useRef(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [userRole, setUserRole] = useState<RoleFilter>('all');
  const [usersLoading, setUsersLoading] = useState(true);
  const usersRequest = useRef(0);
  const [toast, setToast] = useState<Toast>(null);

  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [health, setHealth] = useState<AdminHealth | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [usersPage, setUsersPage] = useState<AdminUsersPage | null>(null);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [instructorsPage, setInstructorsPage] = useState<AdminUsersPage | null>(null);
  const [instructorsError, setInstructorsError] = useState<string | null>(null);
  const [courses, setCourses] = useState<AdminCourseRow[]>([]);
  const [coursesError, setCoursesError] = useState<string | null>(null);
  const [authError, setAuthError] = useState(false);
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [openInstructorForm, setOpenInstructorForm] = useState(false);
  const onKnowledgeDraftDirtyChange = useCallback((dirty: boolean) => { knowledgeDraftDirty.current = dirty; }, []);
  const navigateTab = useCallback((tab: AdminTab) => {
    if (activeTab.current === 'knowledge' && tab !== 'knowledge' && knowledgeDraftDirty.current) {
      if (!window.confirm('Descartar alterações não salvas?')) return;
      knowledgeDraftDirty.current = false;
    }
    activeTab.current = tab;
    setCurrentTab(tab);
    setOpenInstructorForm(false);
    window.location.hash = tab;
  }, []);

  useEffect(() => {
    const readTab = () => {
      const hash = window.location.hash.slice(1);
      const tab = isAdminTab(hash) ? hash : 'overview';
      if (activeTab.current === 'knowledge' && tab !== 'knowledge' && knowledgeDraftDirty.current) {
        if (!window.confirm('Descartar alterações não salvas?')) {
          window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}#knowledge`);
          return;
        }
        knowledgeDraftDirty.current = false;
      }
      activeTab.current = tab;
      setCurrentTab(tab);
    };
    readTab();
    window.addEventListener('hashchange', readTab);
    return () => window.removeEventListener('hashchange', readTab);
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 4500);
  }, []);

  const loadUsers = useCallback(async (search: string, page: number, role: RoleFilter) => {
    const request = ++usersRequest.current;
    setUsersLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '100' });
      if (search.trim()) params.set('search', search.trim());
      if (role !== 'all') params.set('role', role);
      const res = await apiFetch(`${API_BASE}/admin/users?${params.toString()}`);
      if (request !== usersRequest.current) return;
      if (res.status === 401 || res.status === 403) {
        setAuthError(true);
        return;
      }
      if (!res.ok) {
        const message = await readError(res, 'Erro ao listar usuários');
        if (request === usersRequest.current) setUsersError(message);
        return;
      }
      const data: AdminUsersPage = await res.json();
      if (request !== usersRequest.current) return;
      if (data.pagination.totalPages !== undefined && page > Math.max(1, data.pagination.totalPages)) {
        setUserPage(Math.max(1, data.pagination.totalPages));
        return;
      }
      setUsersError(null);
      setUsersPage(data);
    } catch {
      if (request === usersRequest.current) setUsersError('Erro de conexão com o servidor.');
    } finally {
      if (request === usersRequest.current) setUsersLoading(false);
    }
  }, []);

  const loadInstructors = useCallback(async () => {
    try {
      const res = await apiFetch(`${API_BASE}/admin/users?role=instructor&page=1&limit=100`);
      if (res.status === 401 || res.status === 403) {
        setAuthError(true);
        return;
      }
      if (!res.ok) {
        setInstructorsError(await readError(res, 'Erro ao listar instrutores'));
        return;
      }
      setInstructorsError(null);
      setInstructorsPage(await res.json());
    } catch {
      setInstructorsError('Erro de conexão com o servidor.');
    }
  }, []);

  const loadAll = useCallback(async () => {
    const [metricsRes, healthRes, coursesRes] = await Promise.allSettled([
      adminRequest<AdminMetrics>('/admin/metrics'),
      adminRequest<AdminHealth>('/admin/health'),
      adminRequest<AdminCourseRow[]>('/courses'),
    ]);
    if (metricsRes.status === 'fulfilled') {
      setMetricsError(null); setMetrics(metricsRes.value);
    } else {
      setMetrics(null); setMetricsError(metricsRes.reason instanceof Error ? metricsRes.reason.message : 'Erro ao carregar métricas.');
    }
    if (healthRes.status === 'fulfilled') {
      setHealthError(null); setHealth(healthRes.value);
    } else {
      setHealth(null); setHealthError(healthRes.reason instanceof Error ? healthRes.reason.message : 'Erro ao carregar saúde.');
    }
    if (coursesRes.status === 'fulfilled' && Array.isArray(coursesRes.value)) {
      setCoursesError(null); setCourses(coursesRes.value);
    } else {
      setCourses([]); setCoursesError('Não foi possível carregar os cursos.');
    }

    await loadInstructors();
  }, [loadInstructors]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Busca de usuários com debounce — o filtro é aplicado no servidor.
  useEffect(() => {
    const requestCounter = usersRequest;
    ++usersRequest.current;
    setUsersLoading(true);
    const t = setTimeout(() => {
      void loadUsers(globalSearch, userPage, userRole);
    }, 350);
    return () => { clearTimeout(t); ++requestCounter.current; };
  }, [globalSearch, userPage, userRole, loadUsers]);

  const handleUpdateRole = useCallback(
    async (userId: string, role: AdminRole) => {
      if (!window.confirm(`Alterar o papel desta conta para ${role}? As permissões de acesso serão alteradas.`)) return;
      setMutatingId(userId);
      try {
        const res = await apiFetch(`${API_BASE}/admin/users/${userId}/role`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role }),
        });
        if (!res.ok) {
          showToast(await readError(res, 'Não foi possível alterar o papel'), 'error');
          return;
        }
        showToast('Papel do usuário atualizado na API.');
        await Promise.all([loadUsers(globalSearch, userPage, userRole), loadInstructors()]);
      } catch {
        showToast('Erro de conexão ao alterar o papel.', 'error');
      } finally {
        setMutatingId(null);
      }
    },
    [globalSearch, userPage, userRole, loadInstructors, loadUsers, showToast],
  );

  const handleUpdatePlan = useCallback(
    async (userId: string, plan: AdminPlan) => {
      if (!window.confirm(`Alterar manualmente o plano desta conta para ${plan}? Esta concessão não registra pagamento.`)) return;
      setMutatingId(userId);
      try {
        const res = await apiFetch(`${API_BASE}/admin/users/${userId}/plan`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plan }),
        });
        if (!res.ok) {
          showToast(await readError(res, 'Não foi possível alterar o plano'), 'error');
          return;
        }
        showToast('Plano do usuário atualizado na API.');
        await loadUsers(globalSearch, userPage, userRole);
      } catch {
        showToast('Erro de conexão ao alterar o plano.', 'error');
      } finally {
        setMutatingId(null);
      }
    },
    [globalSearch, userPage, userRole, loadUsers, showToast],
  );

  const handleCreateInstructor = useCallback(
    async (data: { name: string; email: string; password?: string }): Promise<boolean> => {
      try {
        const res = await apiFetch(`${API_BASE}/admin/instructors`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        if (!res.ok) {
          showToast(await readError(res, 'Não foi possível cadastrar o instrutor'), 'error');
          return false;
        }
        showToast(`Instrutor ${data.name} cadastrado na API.`);
        await Promise.all([loadUsers(globalSearch, userPage, userRole), loadInstructors()]);
        return true;
      } catch {
        showToast('Erro de conexão ao cadastrar o instrutor.', 'error');
        return false;
      }
    },
    [globalSearch, userPage, userRole, loadInstructors, loadUsers, showToast],
  );

  if (authError) {
    return (
      <div className="min-h-screen bg-[#09090A] text-[#EDEDED] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#121217] border border-[#27272A] rounded-2xl p-8 space-y-4">
          <h1 className="text-xl font-bold text-white font-heading">
            Área restrita a administradores
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            A API recusou o acesso aos dados administrativos nesta sessão (401/403). Entre com uma
            conta de administrador para ver os dados reais da plataforma — nenhum número de exemplo
            é exibido aqui.
          </p>
          <Link
            href="/login"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#8257E5] hover:bg-[#996DFF] text-white font-bold text-xs transition-all"
          >
            Entrar
          </Link>
        </div>
      </div>
    );
  }

  const users = usersPage?.data ?? [];
  const instructors = instructorsPage?.data ?? [];
  const currentModule = adminModules.find((module) => module.id === currentTab)!;

  return (
    <div className="min-h-screen bg-[#0c0d14] text-[#EDEDED] flex antialiased selection:bg-[#8257E5] selection:text-white">
      <AdminSidebar
        currentTab={currentTab}
        onSelectTab={navigateTab}
        usersCount={metrics?.platform.users.total ?? usersPage?.pagination.total ?? null}
        coursesCount={metrics?.platform.courses.total ?? null}
        instructorsCount={metrics?.platform.users.instructors ?? instructorsPage?.pagination.total ?? null}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 lg:ml-64 xl:ml-72 flex flex-col min-w-0">
        <AdminTopbar
          currentUserName={sessionUser?.name ?? 'Administrador'}
          currentUserEmail={sessionUser?.email ?? ''}
          currentUserInitials={sessionUser ? initialsOf(sessionUser.name) : '—'}
          healthStatus={health?.status ?? null}
          searchQuery={globalSearch}
          onSearchChange={(search) => { setUserPage(1); setGlobalSearch(search); navigateTab('users'); }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto space-y-6">
          {currentTab !== 'overview' && <div className="relative overflow-hidden rounded-2xl border border-[#8257e5]/25 bg-[#161322] px-5 py-5 sm:px-7" aria-label={`Área ${currentModule.label}`}>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#8257e5]/10 via-transparent to-[#04d361]/5" />
            <div className="relative flex items-center gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#8257e5]/20 text-[#c5b5ff]"><MaterialIcon name={moduleIcons[currentTab]} className="text-[23px]" /></span><div><p className="text-xs font-semibold uppercase tracking-widest text-[#bdaaff]">{currentModule.group} / {currentModule.label}</p><p className="mt-1 text-sm text-[#b2b1c2]">{currentModule.description}</p></div></div>
          </div>}
          {currentTab === 'overview' && (
            <>
            <AdminControlCenter onNavigate={navigateTab} />
            <AdminOverviewTab
              metrics={metrics}
              metricsError={metricsError}
              health={health}
              onNavigateTab={navigateTab}
              onRefreshMetrics={loadAll}
            />
            </>
          )}

          {currentTab === 'funnel' && <AdminFunnelTab />}

          {currentTab === 'users' && (
            <AdminUsersTab
              users={users}
              total={usersPage?.pagination.total ?? 0}
              usersError={usersError}
              loading={usersLoading}
              page={userPage}
              totalPages={usersPage?.pagination.totalPages ?? 0}
              roleFilter={userRole}
              search={globalSearch}
              onSearch={(search) => { setUserPage(1); setGlobalSearch(search); }}
              onRoleFilter={(role) => { setUserPage(1); setUserRole(role); }}
              onPage={setUserPage}
              initialFormOpen={openInstructorForm}
              mutatingId={mutatingId}
              onUpdateRole={handleUpdateRole}
              onUpdatePlan={handleUpdatePlan}
              onCreateInstructor={handleCreateInstructor}
            />
          )}

          {currentTab === 'instructors' && (
            <AdminInstructorsTab
              instructors={instructors}
              total={instructorsPage?.pagination.total ?? 0}
              instructorsError={instructorsError}
              onOpenCreateModal={() => { navigateTab('users'); setOpenInstructorForm(true); }}
              onManageAll={() => { setUserPage(1); setUserRole('instructor'); setGlobalSearch(''); navigateTab('users'); }}
            />
          )}

          {currentTab === 'courses' && (
            <AdminCoursesTab courses={courses} coursesError={coursesError} onRefresh={loadAll} />
          )}
          {currentTab === 'activities' && <AdminActivitiesTab courses={courses} coursesError={coursesError} />}
          {currentTab === 'tracks' && <AdminTracks courses={courses} coursesError={coursesError} />}
          {currentTab === 'certificates' && <AdminCertificatesTab />}
          {currentTab === 'organizations' && <AdminOrganizationsTab />}
          {currentTab === 'billing' && <AdminBillingTab />}
          {currentTab === 'community' && <AdminCommunityTab />}
          {currentTab === 'contacts' && <AdminContactsTab />}

          {currentTab === 'aiRooms' && <AdminAiRoomsTab />}

          {currentTab === 'system' && (
            <AdminSystemHealthTab
              metrics={metrics}
              metricsError={metricsError}
              health={health}
              healthError={healthError}
            />
          )}

          {currentTab === 'audit' && <AdminAuditLogsTab />}

          {currentTab === 'knowledge' && <AdminKnowledgeTab onDraftDirtyChange={onKnowledgeDraftDirtyChange} />}
        </main>
      </div>

      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-[#121217] text-white text-xs font-semibold shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-200 border ${
            toast.type === 'error'
              ? 'border-[#F43F5E] shadow-[0_0_25px_rgba(244,63,94,0.35)]'
              : 'border-[#8257E5] shadow-[0_0_25px_rgba(130,87,229,0.35)]'
          }`}
          role="status"
        >
          <span
            className={`w-2.5 h-2.5 rounded-full animate-pulse ${
              toast.type === 'error' ? 'bg-[#F43F5E]' : 'bg-[#04D361]'
            }`}
          />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

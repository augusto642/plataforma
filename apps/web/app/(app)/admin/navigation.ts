import type { AdminTab } from './types';

export const adminModules: { id: AdminTab; label: string; description: string; group: string }[] = [
  { id: 'overview', label: 'Visão geral', description: 'Métricas, filas de IA e visão operacional.', group: 'Plataforma' },
  { id: 'users', label: 'Gestão de Usuários', description: 'Buscar contas, gerenciar papéis e concessões de plano.', group: 'Pessoas' },
  { id: 'instructors', label: 'Instrutores', description: 'Consultar instrutores e seus cursos.', group: 'Pessoas' },
  { id: 'organizations', label: 'Organizações', description: 'Criar equipes e administrar membros e licenças.', group: 'Pessoas' },
  { id: 'courses', label: 'Cursos & Desafios', description: 'Criar, editar e excluir cursos do catálogo.', group: 'Aprendizagem' },
  { id: 'activities', label: 'Atividades', description: 'Enunciados, testes, código inicial e limites do executor.', group: 'Aprendizagem' },
  { id: 'tracks', label: 'Trilhas', description: 'Ordenar cursos, revisar rascunhos e publicar trilhas.', group: 'Aprendizagem' },
  { id: 'certificates', label: 'Certificados', description: 'Consultar emissões e revogar certificados.', group: 'Aprendizagem' },
  { id: 'community', label: 'Moderação', description: 'Revisar denúncias e ocultar publicações.', group: 'Relacionamento' },
  { id: 'contacts', label: 'Mensagens de contato', description: 'Ler solicitações enviadas pelo formulário público.', group: 'Relacionamento' },
  { id: 'billing', label: 'Cobrança e assinaturas', description: 'Consultar assinaturas e bloqueios da integração financeira.', group: 'Negócio' },
  { id: 'funnel', label: 'Funil de Conversão', description: 'Acompanhar conversão e interesse nos planos.', group: 'Negócio' },
  { id: 'aiRooms', label: 'Salas de IA', description: 'Gerenciar salas especializadas e configuração de modelos.', group: 'Inteligência' },
  { id: 'knowledge', label: 'Conhecimento (KMS)', description: 'Curadoria, pesquisas, referências e revisão do conhecimento.', group: 'Inteligência' },
  { id: 'system', label: 'Saúde do Sistema', description: 'Monitorar integrações e executar diagnósticos autorizados.', group: 'Operação' },
  { id: 'audit', label: 'Auditoria', description: 'Consultar alterações administrativas e controles de filas.', group: 'Operação' },
];

export function isAdminTab(value: string): value is AdminTab {
  return adminModules.some((module) => module.id === value);
}

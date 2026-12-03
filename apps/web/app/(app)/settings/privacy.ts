import { apiFetch } from '../../lib/apiClient';

export async function exportAccountData(): Promise<unknown> {
  const response = await apiFetch('/users/me/export');
  if (!response.ok) throw new Error('Não foi possível exportar seus dados. Tente novamente.');
  return response.json();
}

export async function deleteAccount(): Promise<void> {
  const response = await apiFetch('/users/me', { method: 'DELETE' });
  if (!response.ok) throw new Error('Não foi possível excluir sua conta. Tente novamente.');
}

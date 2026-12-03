import { apiFetch } from '../../lib/apiClient';
import { reviewKeys } from '../revisao/review-storage';

export async function exportAccountData(): Promise<unknown> {
  const response = await apiFetch('/users/me/export');
  if (!response.ok) throw new Error('Não foi possível exportar seus dados. Tente novamente.');
  return response.json();
}

export async function deleteAccount(): Promise<void> {
  const response = await apiFetch('/users/me', { method: 'DELETE' });
  if (response.status === 409) {
    throw new Error('Sua conta possui cursos como instrutor. Transfira a propriedade dos cursos antes de excluir.');
  }
  if (!response.ok) throw new Error('Não foi possível excluir sua conta. Tente novamente.');
}

export function clearAccountData(userId: string): void {
  const review = reviewKeys(userId);
  const keys = [
    { storage: localStorage, prefixes: [review.cache, review.queue], exact: true },
    { storage: sessionStorage, prefixes: [`nexus-ide-draft:${userId}:`, `nexus-project-draft:${userId}:`], exact: false },
  ];
  for (const { storage, prefixes, exact } of keys) {
    const toRemove: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key && prefixes.some((prefix) => exact ? key === prefix : key.startsWith(prefix))) toRemove.push(key);
    }
    toRemove.forEach((key) => storage.removeItem(key));
  }
}

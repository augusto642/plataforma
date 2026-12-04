export function reviewKeys(userId: string) {
  return {
    cache: `nexus_review_cache:${userId}`,
    queue: `nexus_review_queue:${userId}`,
  };
}

export function readLegacyReviewBackup(): { cache: string | null; queue: string | null } {
  return {
    cache: localStorage.getItem('nexus_review_cache'),
    queue: localStorage.getItem('nexus_review_queue'),
  };
}

export function readReviewQueue<T>(userId: string): T[] {
  const data: unknown = JSON.parse(localStorage.getItem(reviewKeys(userId).queue) ?? '[]');
  if (!Array.isArray(data)) throw new Error('Fila local inválida.');
  return data;
}

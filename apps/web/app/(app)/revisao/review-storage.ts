export function reviewKeys(userId: string) {
  return {
    cache: `nexus_review_cache:${userId}`,
    queue: `nexus_review_queue:${userId}`,
  };
}

export function readReviewQueue<T>(userId: string): T[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(reviewKeys(userId).queue) ?? '[]');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

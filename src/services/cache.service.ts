import NodeCache from 'node-cache';

/**
 * Cache em memória.
 * - TTL padrão: 60s.
 * - É invalidado automaticamente quando um like é processado
 *   (ver queue.service.ts -> invalidatePostCaches).
 */
const cache = new NodeCache({ stdTTL: 60, checkperiod: 30, useClones: false });

export const CACHE_KEYS = {
  POSTS_LIST: 'posts:list',
  POSTS_RANKING: 'posts:ranking',
  POST_BY_ID: (id: string) => `posts:${id}`,
};

export const cacheService = {
  get<T>(key: string): T | undefined {
    return cache.get<T>(key);
  },

  set<T>(key: string, value: T, ttl?: number): void {
    if (ttl !== undefined) {
      cache.set(key, value, ttl);
    } else {
      cache.set(key, value);
    }
  },

  del(key: string | string[]): void {
    cache.del(key);
  },

  flush(): void {
    cache.flushAll();
  },

  /**
   * Invalida todos os caches afetados por um novo like.
   */
  invalidatePostCaches(postId?: string): void {
    cache.del(CACHE_KEYS.POSTS_LIST);
    cache.del(CACHE_KEYS.POSTS_RANKING);
    if (postId) cache.del(CACHE_KEYS.POST_BY_ID(postId));
  },

  stats() {
    return cache.getStats();
  },
};

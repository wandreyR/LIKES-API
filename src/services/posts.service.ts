import { Post } from '../types';
import { postsRepo } from '../repositories/json.repository';
import { cacheService, CACHE_KEYS } from './cache.service';

/**
 * Camada de serviço para posts.
 * Encapsula a lógica de cache (read-through) sobre o repositório.
 */
export const postsService = {
  async list(): Promise<Post[]> {
    const cached = cacheService.get<Post[]>(CACHE_KEYS.POSTS_LIST);
    if (cached) return cached;

    const posts = await postsRepo.list();
    cacheService.set(CACHE_KEYS.POSTS_LIST, posts);
    return posts;
  },

  async findById(id: string): Promise<Post | null> {
    const key = CACHE_KEYS.POST_BY_ID(id);
    const cached = cacheService.get<Post>(key);
    if (cached) return cached;

    const post = await postsRepo.findById(id);
    if (!post) return null;

    cacheService.set(key, post);
    return post;
  },

  /**
   * Ranking dos posts mais curtidos.
   * O resultado completo é cacheado e o slice por `limit` acontece
   * sobre a lista cacheada — isto mantém o cache reutilizável
   * independente do limit pedido.
   */
  async ranking(limit = 10): Promise<Post[]> {
    const cached = cacheService.get<Post[]>(CACHE_KEYS.POSTS_RANKING);
    if (cached) return cached.slice(0, limit);

    const posts = await postsRepo.list();
    const sorted = [...posts].sort((a, b) => b.likes - a.likes);
    cacheService.set(CACHE_KEYS.POSTS_RANKING, sorted);
    return sorted.slice(0, limit);
  },

  async likesCount(postId: string): Promise<number | null> {
    const post = await postsRepo.findById(postId);
    if (!post) return null;
    return post.likes;
  },
};

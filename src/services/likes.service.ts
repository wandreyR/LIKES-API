import { queueService } from './queue.service';
import { LikeJobResult } from '../types';

export const likesService = {
  /**
   * Registra um like enfileirando o trabalho.
   * O endpoint aguarda a resolução para devolver status sincronicamente.
   */
  async registerLike(postId: string, userId: string): Promise<LikeJobResult> {
    return queueService.enqueueLike({ postId, userId });
  },
};

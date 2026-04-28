import fastq from 'fastq';
import type { queueAsPromised } from 'fastq';
import { v4 as uuidv4 } from 'uuid';
import { LikeJob, LikeJobResult, Like } from '../types';
import { postsRepo, likesRepo } from '../repositories/json.repository';
import { cacheService } from './cache.service';

/**
 * Fila assíncrona de likes (in-memory, baseada em fastq).
 *
 * - Cada like vira um "job" enfileirado.
 * - O worker abaixo consome jobs com concorrência configurável.
 * - A consistência sob concorrência é garantida pelos mutexes do
 *   repositório (likesMutex / postsMutex), independente da concorrência
 *   da fila.
 *
 * Por que uma fila?
 *  - Desacopla a resposta HTTP do trabalho de gravação.
 *  - Permite throttling, observabilidade e back-pressure.
 *  - Em produção, basta trocar fastq por BullMQ/Redis sem mudar a
 *    interface (queueService.enqueueLike).
 */

const CONCURRENCY = parseInt(process.env.LIKE_QUEUE_CONCURRENCY || '5', 10);

async function processLike(job: LikeJob): Promise<LikeJobResult> {
  // 1) post existe?
  const post = await postsRepo.findById(job.postId);
  if (!post) {
    return { success: false, message: 'Post não encontrado', notFound: true };
  }

  // 2) tenta criar o like (mutex no repositório evita duplicidade)
  const like: Like = {
    id: uuidv4(),
    postId: job.postId,
    userId: job.userId,
    createdAt: new Date().toISOString(),
  };
  const created = await likesRepo.create(like);
  if (!created) {
    return {
      success: false,
      message: 'Usuário já curtiu este post',
      alreadyLiked: true,
    };
  }

  // 3) incrementa contador de likes do post (mutex evita lost update)
  const updated = await postsRepo.incrementLikes(job.postId);
  if (!updated) {
    return { success: false, message: 'Erro ao atualizar likes do post' };
  }

  // 4) invalida caches afetados
  cacheService.invalidatePostCaches(job.postId);

  return { success: true, message: 'Like registrado', post: updated };
}

const queue: queueAsPromised<LikeJob, LikeJobResult> = fastq.promise(
  processLike,
  CONCURRENCY,
);

export const queueService = {
  /**
   * Enfileira um like e retorna o resultado quando processado.
   * O `await` aqui não bloqueia o event loop — é só uma Promise
   * que resolve quando o worker processou esse job.
   */
  async enqueueLike(job: LikeJob): Promise<LikeJobResult> {
    return queue.push(job);
  },

  /**
   * Versão "fire-and-forget": útil para cenários em que o cliente
   * não precisa aguardar o processamento (não usado por padrão na API,
   * mas exposto para flexibilidade).
   */
  enqueueLikeFireAndForget(job: LikeJob): void {
    queue.push(job).catch((err) => {
      // worker já encapsula erros; isto aqui só captura rejections inesperadas
      console.error('[queue] erro ao processar like', err);
    });
  },

  getStats() {
    return {
      length: queue.length(),
      running: queue.running(),
      idle: queue.idle(),
      concurrency: CONCURRENCY,
    };
  },
};

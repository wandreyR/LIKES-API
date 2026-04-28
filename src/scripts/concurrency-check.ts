/**
 * Validação interna de concorrência (sem HTTP).
 *
 * Reaproveita o queueService para enfileirar muitos likes em paralelo
 * e confere se:
 *   - posts inexistentes retornam notFound
 *   - usuários únicos somam corretamente o contador
 *   - o mesmo usuário só consegue 1 like
 *
 * Uso: ts-node src/scripts/concurrency-check.ts
 */
import { queueService } from '../services/queue.service';
import { postsRepo } from '../repositories/json.repository';
import { v4 as uuidv4 } from 'uuid';

async function main() {
  // garantir um post novo para isolamento
  const posts = await postsRepo.list();
  const post = {
    id: uuidv4(),
    title: 'Concurrency test',
    content: 'auto',
    likes: 0,
    createdAt: new Date().toISOString(),
  };
  posts.push(post);
  await postsRepo.saveAll(posts);

  // 50 usuários únicos em paralelo
  const N = 50;
  const r1 = await Promise.all(
    Array.from({ length: N }, (_, i) =>
      queueService.enqueueLike({ postId: post.id, userId: `u-${i}` }),
    ),
  );
  const ok1 = r1.filter((r) => r.success).length;
  console.log(`unique users: ok=${ok1}/${N}`);

  // mesmo usuário 20x em paralelo
  const M = 20;
  const r2 = await Promise.all(
    Array.from({ length: M }, () =>
      queueService.enqueueLike({ postId: post.id, userId: 'dup' }),
    ),
  );
  const ok2 = r2.filter((r) => r.success).length;
  const dup2 = r2.filter((r) => r.alreadyLiked).length;
  console.log(`dup user:    ok=${ok2}/${M} alreadyLiked=${dup2}/${M}`);

  // post inexistente
  const r3 = await queueService.enqueueLike({
    postId: 'does-not-exist',
    userId: 'x',
  });
  console.log(`missing post: notFound=${r3.notFound}`);

  // estado final
  const updated = (await postsRepo.list()).find((p) => p.id === post.id);
  const expected = N + 1;
  const got = updated?.likes ?? -1;
  console.log(`final likes: ${got} (expected ${expected})`);

  if (ok1 === N && ok2 === 1 && dup2 === M - 1 && r3.notFound && got === expected) {
    console.log('OK ✓');
    process.exit(0);
  } else {
    console.log('FAILED ✗');
    process.exit(2);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

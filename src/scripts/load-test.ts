/**
 * Teste simples de concorrência.
 *
 * Dispara N requisições simultâneas de like para o mesmo post,
 * cada uma com um userId diferente, e mostra:
 *   - quantas tiveram sucesso (esperado: N, se todos os usuários são únicos)
 *   - contador final de likes do post
 *
 * Também dispara M requisições com o MESMO userId, para validar
 * que apenas 1 like é registrado.
 *
 * Uso:
 *   1) Rode a API:   npm run dev
 *   2) Em outro terminal: npx ts-node src/scripts/load-test.ts <postId>
 */

const BASE = process.env.API_URL || 'http://localhost:3000';

async function postLike(postId: string, userId: string) {
  const res = await fetch(`${BASE}/posts/${postId}/likes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

async function getPost(postId: string) {
  const res = await fetch(`${BASE}/posts/${postId}`);
  return res.json();
}

async function main() {
  const postId = process.argv[2];
  if (!postId) {
    console.error('Uso: ts-node src/scripts/load-test.ts <postId>');
    process.exit(1);
  }

  // 1) N usuários únicos curtindo simultaneamente
  const N = 50;
  console.log(`\n[1] Disparando ${N} likes simultâneos com usuários diferentes...`);
  const r1 = await Promise.all(
    Array.from({ length: N }, (_, i) => postLike(postId, `user-${i}`)),
  );
  const ok1 = r1.filter((r) => r.status === 201).length;
  const conflict1 = r1.filter((r) => r.status === 409).length;
  console.log(`  -> 201 (ok)       : ${ok1}/${N}`);
  console.log(`  -> 409 (conflito) : ${conflict1}/${N}`);

  // 2) Mesmo usuário tentando curtir 20x simultaneamente
  const M = 20;
  console.log(`\n[2] Disparando ${M} likes simultâneos do MESMO usuário (user-dup)...`);
  const r2 = await Promise.all(
    Array.from({ length: M }, () => postLike(postId, 'user-dup')),
  );
  const ok2 = r2.filter((r) => r.status === 201).length;
  const conflict2 = r2.filter((r) => r.status === 409).length;
  console.log(`  -> 201 (ok)       : ${ok2}/${M}   (esperado: 1)`);
  console.log(`  -> 409 (conflito) : ${conflict2}/${M} (esperado: ${M - 1})`);

  // 3) Estado final
  const finalPost = await getPost(postId);
  console.log(`\n[3] Estado final do post:`, finalPost);

  // pequena verificação
  const expectedTotal = N + 1; // N únicos + 1 do user-dup
  const ok = finalPost.likes === expectedTotal;
  console.log(
    `\nResultado: ${ok ? 'OK' : 'FALHOU'} (likes=${finalPost.likes}, esperado=${expectedTotal})`,
  );
  process.exit(ok ? 0 : 2);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

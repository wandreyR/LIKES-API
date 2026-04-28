import { v4 as uuidv4 } from 'uuid';
import { postsRepo } from '../repositories/json.repository';
import { Post } from '../types';

/**
 * Cria 4 posts iniciais em src/data/posts.json e zera os likes.
 * Uso: npm run seed
 */
async function seed() {
  const now = () => new Date().toISOString();

  const posts: Post[] = [
    {
      id: uuidv4(),
      title: 'Bem-vindo!',
      content: 'Este é o primeiro post da rede.',
      likes: 0,
      createdAt: now(),
    },
    {
      id: uuidv4(),
      title: 'Dicas de Node.js',
      content: 'Use async/await sempre que possível.',
      likes: 0,
      createdAt: now(),
    },
    {
      id: uuidv4(),
      title: 'Sobre filas',
      content: 'Filas ajudam a desacoplar produtores e consumidores.',
      likes: 0,
      createdAt: now(),
    },
    {
      id: uuidv4(),
      title: 'Cache 101',
      content: 'Use cache para acelerar leituras frequentes.',
      likes: 0,
      createdAt: now(),
    },
  ];

  await postsRepo.saveAll(posts);

  console.log('Seed concluído. Posts criados:');
  for (const p of posts) {
    console.log(`- ${p.id}  ->  ${p.title}`);
  }
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});

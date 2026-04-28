import fs from 'fs/promises';
import path from 'path';
import { Mutex } from 'async-mutex';
import { Post, Like } from '../types';

/**
 * Repositório baseado em arquivos .json.
 *
 * Garantias de consistência:
 *  - Cada arquivo possui um Mutex próprio (likes / posts).
 *  - Toda escrita usa "write + rename" para ser atômica no nível do FS.
 *  - Operações de leitura+escrita críticas (criar like, incrementar likes
 *    do post) acontecem dentro do mesmo lock para evitar lost updates.
 */

const DATA_DIR = path.join(__dirname, '..', 'data');
const POSTS_FILE = path.join(DATA_DIR, 'posts.json');
const LIKES_FILE = path.join(DATA_DIR, 'likes.json');

const postsMutex = new Mutex();
const likesMutex = new Mutex();

async function ensureDataDir(): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch {
    // ignora — já existe
  }
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const data = await fs.readFile(file, 'utf-8');
    if (!data.trim()) return fallback;
    return JSON.parse(data) as T;
  } catch (err: any) {
    if (err.code === 'ENOENT') return fallback;
    throw err;
  }
}

async function writeJsonAtomic<T>(file: string, data: T): Promise<void> {
  await ensureDataDir();
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tmp, file);
}

export const postsRepo = {
  async list(): Promise<Post[]> {
    return readJson<Post[]>(POSTS_FILE, []);
  },

  async findById(id: string): Promise<Post | undefined> {
    const posts = await readJson<Post[]>(POSTS_FILE, []);
    return posts.find((p) => p.id === id);
  },

  /**
   * Incremento atômico do contador de likes.
   * O mutex garante que múltiplas requisições simultâneas não
   * sobrescrevam uma à outra ("lost update").
   */
  async incrementLikes(postId: string): Promise<Post | null> {
    return postsMutex.runExclusive(async () => {
      const posts = await readJson<Post[]>(POSTS_FILE, []);
      const post = posts.find((p) => p.id === postId);
      if (!post) return null;
      post.likes = (post.likes || 0) + 1;
      await writeJsonAtomic(POSTS_FILE, posts);
      return { ...post };
    });
  },

  async saveAll(posts: Post[]): Promise<void> {
    return postsMutex.runExclusive(async () => {
      await writeJsonAtomic(POSTS_FILE, posts);
    });
  },
};

export const likesRepo = {
  async list(): Promise<Like[]> {
    return readJson<Like[]>(LIKES_FILE, []);
  },

  async existsByPostAndUser(postId: string, userId: string): Promise<boolean> {
    const likes = await readJson<Like[]>(LIKES_FILE, []);
    return likes.some((l) => l.postId === postId && l.userId === userId);
  },

  /**
   * Cria um like se ainda não existe (postId, userId).
   * Retorna null caso o usuário já tenha curtido.
   * O check + write acontece dentro do mesmo lock — evita race
   * entre duas requisições do mesmo usuário no mesmo post.
   */
  async create(like: Like): Promise<Like | null> {
    return likesMutex.runExclusive(async () => {
      const likes = await readJson<Like[]>(LIKES_FILE, []);
      if (likes.some((l) => l.postId === like.postId && l.userId === like.userId)) {
        return null;
      }
      likes.push(like);
      await writeJsonAtomic(LIKES_FILE, likes);
      return like;
    });
  },

  async countByPost(postId: string): Promise<number> {
    const likes = await readJson<Like[]>(LIKES_FILE, []);
    return likes.filter((l) => l.postId === postId).length;
  },
};

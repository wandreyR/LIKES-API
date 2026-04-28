import { Router } from 'express';
import { postsController } from '../controllers/posts.controller';
import { likesController } from '../controllers/likes.controller';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: Posts
 *     description: Operações de leitura de posts
 *   - name: Likes
 *     description: Operações de likes em posts
 */

/**
 * @openapi
 * /posts:
 *   get:
 *     summary: Lista todos os posts
 *     tags: [Posts]
 *     responses:
 *       200:
 *         description: Lista de posts
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Post'
 */
router.get('/', postsController.list);

/**
 * @openapi
 * /posts/ranking:
 *   get:
 *     summary: Ranking dos posts com mais likes
 *     tags: [Posts]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Quantidade máxima de posts no ranking
 *     responses:
 *       200:
 *         description: Posts ordenados pelo número de likes (desc)
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Post'
 */
router.get('/ranking', postsController.ranking);

/**
 * @openapi
 * /posts/{id}:
 *   get:
 *     summary: Busca um post pelo id
 *     tags: [Posts]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Post encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Post'
 *       404:
 *         description: Post não encontrado
 */
router.get('/:id', postsController.getById);

/**
 * @openapi
 * /posts/{id}/likes:
 *   get:
 *     summary: Quantidade de likes de um post
 *     tags: [Likes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Quantidade atual de likes
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 postId:
 *                   type: string
 *                 likes:
 *                   type: integer
 *       404:
 *         description: Post não encontrado
 */
router.get('/:id/likes', postsController.likesCount);

/**
 * @openapi
 * /posts/{id}/likes:
 *   post:
 *     summary: Registra um like em um post (via fila assíncrona)
 *     tags: [Likes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId]
 *             properties:
 *               userId:
 *                 type: string
 *                 example: user-123
 *     responses:
 *       201:
 *         description: Like registrado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 post:
 *                   $ref: '#/components/schemas/Post'
 *       400:
 *         description: Erro de validação
 *       404:
 *         description: Post não encontrado
 *       409:
 *         description: Usuário já curtiu este post
 */
router.post('/:id/likes', likesController.create);

export default router;

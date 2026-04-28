import { Request, Response, NextFunction } from 'express';
import { postsService } from '../services/posts.service';

export const postsController = {
  async list(_req: Request, res: Response, next: NextFunction) {
    try {
      const posts = await postsService.list();
      res.json(posts);
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const post = await postsService.findById(req.params.id);
      if (!post) {
        return res.status(404).json({ error: 'Post não encontrado' });
      }
      res.json(post);
    } catch (err) {
      next(err);
    }
  },

  async ranking(req: Request, res: Response, next: NextFunction) {
    try {
      const limitRaw = req.query.limit as string | undefined;
      const limit = limitRaw ? Math.max(1, parseInt(limitRaw, 10) || 10) : 10;
      const ranking = await postsService.ranking(limit);
      res.json(ranking);
    } catch (err) {
      next(err);
    }
  },

  async likesCount(req: Request, res: Response, next: NextFunction) {
    try {
      const count = await postsService.likesCount(req.params.id);
      if (count === null) {
        return res.status(404).json({ error: 'Post não encontrado' });
      }
      res.json({ postId: req.params.id, likes: count });
    } catch (err) {
      next(err);
    }
  },
};

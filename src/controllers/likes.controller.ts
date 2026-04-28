import { Request, Response, NextFunction } from 'express';
import { likesService } from '../services/likes.service';

export const likesController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { userId } = req.body ?? {};

      if (!userId || typeof userId !== 'string' || userId.trim().length === 0) {
        return res
          .status(400)
          .json({ error: 'O campo "userId" é obrigatório e deve ser uma string.' });
      }

      const result = await likesService.registerLike(id, userId.trim());

      if (!result.success) {
        if (result.notFound) {
          return res.status(404).json({ error: result.message });
        }
        if (result.alreadyLiked) {
          return res.status(409).json({ error: result.message });
        }
        return res.status(400).json({ error: result.message });
      }

      return res.status(201).json({
        message: result.message,
        post: result.post,
      });
    } catch (err) {
      next(err);
    }
  },
};

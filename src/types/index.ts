export interface Post {
  id: string;
  title: string;
  content: string;
  likes: number;
  createdAt: string;
}

export interface Like {
  id: string;
  postId: string;
  userId: string;
  createdAt: string;
}

export interface LikeJob {
  postId: string;
  userId: string;
}

export interface LikeJobResult {
  success: boolean;
  message: string;
  alreadyLiked?: boolean;
  notFound?: boolean;
  post?: Post;
}

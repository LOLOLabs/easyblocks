export interface PostCoverImage {
  url: string;
  alt: string;
  width: number;
  height: number;
}

export interface PostAuthor {
  name: string;
  role: string;
}

export interface PostRecord {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string[];
  coverImage: PostCoverImage;
  author: PostAuthor;
  category: string;
  publishedAt: string;
  updatedAt: string;
  readingTime: string;
  tags: string[];
  published: boolean;
}

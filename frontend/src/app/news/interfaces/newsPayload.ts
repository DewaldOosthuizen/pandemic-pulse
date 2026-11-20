import { Article } from './articlePayload';

export interface NewsPayload {
  total_hits: number;
  page: number;
  total_pages: number;
  page_size: number;
  articles: Array<Article>;
}

import { NewsPayload } from '../interfaces/newsPayload';

export interface NewsData {
  loaded: boolean;
  payload: NewsPayload | null;
  country: string;
  keywords: string;
  error?: string;
}

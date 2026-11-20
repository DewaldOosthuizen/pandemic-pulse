import { createStore, withProps } from '@ngneat/elf';
import { devTools } from '@ngneat/elf-devtools';
import { NewsPayload } from '../interfaces/newsPayload';

export interface NewsState {
  loaded: boolean;
  payload: NewsPayload | null;
  country: string;
  keywords: string;
}

export const initialNewsState: NewsState = {
  loaded: false,
  payload: null,
  country: '',
  keywords: '',
};

export const newsStore = createStore(
  { name: 'news' },
  withProps<NewsState>(initialNewsState),
);

devTools(newsStore);

export function clearStore() {
  newsStore.update(() => ({ ...initialNewsState }));
}

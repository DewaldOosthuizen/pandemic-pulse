import { createStore, withProps } from '@ngneat/elf';
import { devTools } from '@ngneat/elf-devtools';

export interface QuotesState {
  loaded: boolean;
  text: string | null;
  author: string | null;
  error: string | null;
}

export const initialQuotesState: QuotesState = {
  loaded: false,
  text: null,
  author: null,
  error: null,
};

export const quotesStore = createStore(
  { name: 'quotes' },
  withProps<QuotesState>(initialQuotesState),
);

devTools(quotesStore);

export function clearStore() {
  quotesStore.update(() => ({ ...initialQuotesState }));
}

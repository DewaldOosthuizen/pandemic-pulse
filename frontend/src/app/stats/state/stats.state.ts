import { createStore, withProps } from '@ngneat/elf';
import { devTools } from '@ngneat/elf-devtools';
import { ContinentStats } from '../interface/continentStatsPayload';

export interface StatsState {
  loaded: boolean;
  result: Array<ContinentStats> | null;
}

export const initialStatsState: StatsState = {
  loaded: false,
  result: [],
};

export const statsStore = createStore(
  { name: 'stats' },
  withProps<StatsState>(initialStatsState),
);

devTools(statsStore);

export function clearStore() {
  statsStore.update(() => ({ ...initialStatsState }));
}

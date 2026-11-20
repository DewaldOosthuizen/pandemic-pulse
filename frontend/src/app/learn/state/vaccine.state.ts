import { createStore, withProps } from '@ngneat/elf';
import { devTools } from '@ngneat/elf-devtools';
import { VaccinePayload } from '../interfaces/vaccinePayload';

export interface VaccineState {
  loaded: boolean;
  payload: VaccinePayload | null;
}

export const initialVaccineState: VaccineState = {
  loaded: false,
  payload: null,
};

export const vaccineStore = createStore(
  { name: 'vaccine' },
  withProps<VaccineState>(initialVaccineState),
);

devTools(vaccineStore);

export function clearStore() {
  vaccineStore.update(() => ({ ...initialVaccineState }));
}

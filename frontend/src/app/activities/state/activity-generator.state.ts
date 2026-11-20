import { createStore, withProps } from '@ngneat/elf';
import { devTools } from '@ngneat/elf-devtools';
import { ActivityPayload } from '../interfaces/activityPayload';

export interface ActivityGeneratorState {
  loaded: boolean;
  payload: ActivityPayload | null;
}

export const initialActivityGeneratorState: ActivityGeneratorState = {
  loaded: true,
  payload: null,
};

export const activityGeneratorStore = createStore(
  { name: 'activity-generator' },
  withProps<ActivityGeneratorState>(initialActivityGeneratorState),
);

devTools(activityGeneratorStore);

export function clearStore() {
  activityGeneratorStore.update(() => ({ ...initialActivityGeneratorState }));
}

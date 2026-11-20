import { ActivityPayload } from '../interfaces/activityPayload';

export interface ActivityGeneratorData {
  loaded: boolean;
  payload: ActivityPayload | null;
  error?: string;
}

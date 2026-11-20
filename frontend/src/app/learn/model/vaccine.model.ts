import { VaccinePayload } from '../interfaces/vaccinePayload';

export interface VaccineData {
  loaded: boolean;
  payload: VaccinePayload | null;
  error?: string;
}

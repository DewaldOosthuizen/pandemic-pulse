import { VaccinePhases } from './vaccinePhases';
import { VaccineDataPayload } from './vaccineDataPayload';

export interface VaccinePayload {
  source: string | null;
  totalCandidates: number;
  phases: Array<VaccinePhases>;
  data: Array<VaccineDataPayload>;
}

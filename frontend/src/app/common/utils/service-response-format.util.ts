export function serializeApiResponse(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function buildActivityErrorMessage(result: unknown): string {
  return `Failed to generate activity: ${serializeApiResponse(result)}`;
}

export function buildVaccineErrorMessage(result: unknown): string {
  return `Failed to get vaccine details: ${serializeApiResponse(result)}`;
}

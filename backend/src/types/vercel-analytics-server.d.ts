declare module '@vercel/analytics/server' {
  export function track(eventName: string, properties: Record<string, string>): Promise<unknown>;
}

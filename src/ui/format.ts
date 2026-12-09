const metres = new Intl.NumberFormat("en-AU");

export function formatElevation(value: number): string {
  return `${metres.format(value)} m`;
}

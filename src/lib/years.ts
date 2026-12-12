// Years are stored as integers, BCE as negatives (no year 0).
export function formatYear(y: number): string {
  return y < 0 ? `前${-y}年` : `${y}年`;
}

export function formatSpan(start?: number, end?: number): string {
  if (start === undefined && end === undefined) return '';
  if (start !== undefined && end !== undefined && start !== end) return `${formatYear(start)} – ${formatYear(end)}`;
  return formatYear((start ?? end)!);
}

export const KIND_LABEL: Record<string, string> = { person: '人物', place: '地方', event: '事件', work: '作品' };
export const SPAN_LABEL: Record<string, string> = { person: '生卒', place: '建置', event: '时间', work: '出版' };

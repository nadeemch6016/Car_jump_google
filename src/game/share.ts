export interface ShareStats {
  bestJumpMeters: number;
  topSpeedKmh: number;
  stuntScore: number;
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'error';

export function buildShareUrl(): string {
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('autostart');
    return url.toString();
  } catch {
    return window.location.href;
  }
}

export function buildShareText(stats: ShareStats): string {
  const bestJump = Math.round(stats.bestJumpMeters);
  const topSpeed = Math.round(stats.topSpeedKmh);
  const score = Math.round(stats.stuntScore);

  if (score > 0 || bestJump > 0 || topSpeed > 0) {
    const parts: string[] = [];
    if (topSpeed > 0) parts.push(`${topSpeed} KM/H`);
    if (bestJump > 0) parts.push(`${bestJump}m jump`);
    if (score > 0) parts.push(`${score} PTS`);
    return `I hit ${parts.join(' · ')} in StuntRacer! Can you beat my run?`;
  }
  return 'Check out StuntRacer — launch muscle cars off sunset highway stunt ramps!';
}

function legacyCopyText(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'true');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function shareStuntRacer(stats: ShareStats): Promise<ShareOutcome> {
  const url = buildShareUrl();
  const text = buildShareText(stats);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: 'StuntRacer',
        text,
        url,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to clipboard copy if share sheet fails (e.g. iframe policy)
    }
  }

  const payload = `${text}\n${url}`;
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(payload);
      return 'copied';
    } catch {
      // Fall through to legacy copy
    }
  }

  return legacyCopyText(payload) ? 'copied' : 'error';
}

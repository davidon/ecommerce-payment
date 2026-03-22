/**
 * ═══════════════════════════════════════════════════════════════════
 * Time Ago Pipe — Formats dates as relative time strings
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q136 (multi-argument pipe):  Accepts optional includeSeconds flag.
 * Q135 (impure pipe):  Marked impure so it updates as time passes
 *       during change detection cycles (pure pipe would freeze).
 *
 * Usage: {{ someDate | timeAgo }}       → "5m ago"
 *        {{ someDate | timeAgo:true }}  → "42s ago"
 */

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'timeAgo',
  pure: false,   // Q135: impure so it re-evaluates as time passes
  standalone: false,
})
export class TimeAgoPipe implements PipeTransform {
  transform(value: Date | string | null, includeSeconds: boolean = false): string {
    if (!value) return '';
    const date = new Date(value);
    const now = Date.now();
    const diff = Math.floor((now - date.getTime()) / 1000);

    if (diff < 0) return 'just now';
    if (diff < 60) return includeSeconds ? `${diff}s ago` : 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return date.toLocaleDateString();
  }
}

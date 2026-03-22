/**
 * ═══════════════════════════════════════════════════════════════════
 * Truncate Pipe — Shortens text with configurable ellipsis
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q136 (multi-argument pipe):  Accepts maxLength and ellipsis string.
 *
 * Usage: {{ longText | truncate }}              → default 50 chars, "..."
 *        {{ longText | truncate:100 }}          → 100 chars, "..."
 *        {{ longText | truncate:30:' [more]' }} → 30 chars, " [more]"
 */

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'truncate',
  pure: true,
  standalone: false,
})
export class TruncatePipe implements PipeTransform {
  transform(value: string | null, maxLength: number = 50, ellipsis: string = '...'): string {
    if (!value) return '';
    if (value.length <= maxLength) return value;
    return value.substring(0, maxLength).trimEnd() + ellipsis;
  }
}

/**
 * ═══════════════════════════════════════════════════════════════════
 * Truncate Pipe — Shortens text with configurable ellipsis
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q136: Multi-Argument Pipe ───
 *
 *   CONCEPT:
 *     Pipes can accept MULTIPLE arguments via colon-separated syntax:
 *       {{ value | pipeName:arg1:arg2:arg3 }}
 *     These map to transform(value, arg1, arg2, arg3).
 *     Each argument after the first is optional (you provide defaults).
 *
 *   TEMPLATE SYNTAX:
 *     {{ longText | truncate }}              → uses defaults: 50 chars, "..."
 *     {{ longText | truncate:100 }}          → 100 chars, "..."
 *     {{ longText | truncate:30:' [more]' }} → 30 chars, " [more]"
 *
 *   COMPARISON — built-in slice pipe:
 *     {{ longText | slice:0:50 }} — also truncates, but doesn't add ellipsis
 *     and doesn't handle null/undefined safely. Custom pipe = more control.
 *
 *   PURE vs IMPURE for this pipe:
 *     This pipe is PURE (default). Pure pipes only re-run when the input
 *     VALUE changes. For truncation, this is correct — the truncated version
 *     of a string only changes when the string itself changes.
 *
 *     TimeAgoPipe is impure because its output depends on the CURRENT TIME,
 *     not just the input. TruncatePipe's output depends ONLY on the input
 *     string + maxLength + ellipsis — purely deterministic.
 *
 *   WHEN TO USE PURE vs IMPURE:
 *     Pure:   Output depends ONLY on input values (formatting, truncation, math)
 *     Impure: Output depends on EXTERNAL state (time, global vars, mutable arrays)
 *
 * Usage:
 *   {{ product.name | truncate:15 }}          → "Wireless Headp..." (in product tabs)
 *   {{ review.comment | truncate }}           → 50-char excerpt of review text
 *   {{ longText | truncate:30:' [more]' }}    → custom ellipsis marker
 * ═══════════════════════════════════════════════════════════════════
 */

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'truncate',
  /**
   * pure: true (default) — Angular only re-runs transform() when the
   * input string or arguments CHANGE. Since truncation is deterministic
   * (same input always produces same output), pure is correct and efficient.
   */
  pure: true,
  standalone: false,   // Part of SharedModule (NgModule-based)
})
export class TruncatePipe implements PipeTransform {
  /**
   * @param value     — The string to truncate (null-safe)
   * @param maxLength — Q136 multi-arg #1: Maximum character count (default: 50)
   *                    Template: {{ text | truncate:100 }}
   * @param ellipsis  — Q136 multi-arg #2: Suffix appended when truncated (default: '...')
   *                    Template: {{ text | truncate:30:' [more]' }}
   *
   * @returns The original string if short enough, or truncated + ellipsis.
   *          .trimEnd() removes trailing whitespace BEFORE adding ellipsis,
   *          so you don't get "Hello ..." (space before dots).
   */
  transform(value: string | null, maxLength: number = 50, ellipsis: string = '...'): string {
    if (!value) return '';                        // Null/undefined → empty string
    if (value.length <= maxLength) return value;  // Short enough → return as-is
    return value.substring(0, maxLength).trimEnd() + ellipsis;  // Truncate + append suffix
  }
}

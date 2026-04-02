/**
 * ═══════════════════════════════════════════════════════════════════
 * Time Ago Pipe — Formats dates as relative time strings
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q135: Pure vs Impure Pipes ───
 *
 *   CONCEPT:
 *     Angular pipes transform data in templates: {{ value | pipeName }}
 *     Pipes come in two flavours: PURE and IMPURE.
 *
 *   PURE PIPE (default, pure: true):
 *     Angular calls transform() ONLY when the INPUT VALUE changes.
 *     "Change" means a new reference for objects/arrays, or a different
 *     primitive value. If you pass the same Date object, the pipe does
 *     NOT re-run — even if seconds have passed.
 *
 *     Performance: Excellent — skips transform() when inputs are unchanged.
 *     Use for: Deterministic transforms (formatting, filtering by value).
 *
 *   IMPURE PIPE (pure: false):
 *     Angular calls transform() on EVERY change detection cycle.
 *     Change detection runs on every click, keystroke, HTTP response,
 *     and timer tick — the pipe re-evaluates constantly.
 *
 *     Example — impure pipe call frequency:
 *       // User clicks a button → CD runs → transform() called
 *       // HTTP response arrives → CD runs → transform() called
 *       // setTimeout fires      → CD runs → transform() called
 *       // In a page with 20 pipes, that's 20 × transform() per cycle!
 *
 *     Performance: Expensive — runs very frequently. Use sparingly.
 *     Use for: Pipes whose output depends on time, global state, or
 *              external factors — NOT just the input value.
 *
 *   WHY THIS PIPE IS IMPURE:
 *     TimeAgo's output changes as time passes, even if the input Date
 *     stays the same. A review posted 30 seconds ago should show
 *     "just now", then "1m ago", then "2m ago" — without the input changing.
 *     A pure pipe would show "just now" forever because the Date object
 *     reference never changes.
 *
 *   IMPURE PIPE PERFORMANCE MITIGATION:
 *     This pipe is lightweight (just arithmetic), so frequent re-evaluation
 *     is acceptable. For expensive operations (API calls, big array sorts),
 *     an impure pipe would be a performance problem — cache the result
 *     and only recompute when the input actually changed.
 *
 * ─── Q136: Multi-Argument Pipe ───
 *
 *   CONCEPT:
 *     Pipe arguments are passed in the template with colons:
 *       {{ value | pipeName:arg1:arg2:arg3 }}
 *     These map to the transform() method parameters after the first:
 *       transform(value, arg1, arg2, arg3)
 *
 *   HERE:
 *     {{ someDate | timeAgo }}       → includeSeconds defaults to false
 *     {{ someDate | timeAgo:true }}  → includeSeconds is true → shows "42s ago"
 *
 *   vs. Angular's built-in date pipe:
 *     {{ someDate | date:'short' }}  → locale-formatted date string
 *     date pipe is PURE — it formats the input once. It does NOT update
 *     as time passes. TimeAgo is IMPURE to continuously update.
 *
 * Usage:
 *   {{ someDate | timeAgo }}       → "5m ago"
 *   {{ someDate | timeAgo:true }}  → "42s ago" (shows seconds)
 * ═══════════════════════════════════════════════════════════════════
 */

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'timeAgo',
  /**
   * Q135: pure: false makes this an IMPURE pipe.
   *
   * Effect: Angular calls transform() on EVERY change detection cycle,
   * not just when the input changes. This ensures the "5m ago" text
   * updates to "6m ago" as time passes.
   *
   * If pure: true (default), the pipe would only re-run when you pass a
   * DIFFERENT Date object. Since we pass the same Date reference, it would
   * freeze at whatever it first computed.
   */
  pure: false,
  standalone: false,   // Part of SharedModule (NgModule-based)
})
export class TimeAgoPipe implements PipeTransform {
  /**
   * @param value — The date to format (Date object, ISO string, or null)
   *   Accepts multiple types for convenience. Templates might pass:
   *     - A Date object:  {{ review.date | timeAgo }}
   *     - A string:       {{ '2026-03-01' | timeAgo }}
   *     - null:           returns '' (empty string)
   *
   * @param includeSeconds — Q136 multi-argument: second pipe argument.
   *   Template syntax: {{ date | timeAgo:true }}
   *   When true, shows "42s ago" instead of "just now" for recent times.
   *   Default: false — shows "just now" for anything under 60 seconds.
   *
   * @returns Relative time string: "just now", "5m ago", "3h ago", "2d ago"
   */
  transform(value: Date | string | null, includeSeconds: boolean = false): string {
    if (!value) return '';                      // Null safety
    const date = new Date(value);               // Handle both Date and string inputs
    const now = Date.now();                     // Current timestamp in ms
    const diff = Math.floor((now - date.getTime()) / 1000);  // Difference in seconds

    if (diff < 0) return 'just now';            // Future dates (clock skew) → show "just now"
    if (diff < 60) return includeSeconds ? `${diff}s ago` : 'just now';  // Q136: multi-arg
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;       // 1-59 min
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;    // 1-23 hours
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;  // 1-6 days
    return date.toLocaleDateString();           // 7+ days → fall back to full date string
  }
}

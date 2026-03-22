/**
 * ═══════════════════════════════════════════════════════════════════════════
 * CurrencyFormat Pipe — Custom Pure Pipe
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Formats a number as currency with configurable symbol and decimal places.
 *   Demonstrates creating a custom pipe as covered in Q17 (Custom Pipes).
 *
 * Angular Concepts Demonstrated:
 *   - Q17 (Custom pipe):  Implements PipeTransform interface with a
 *     transform() method. Registered via @Pipe decorator with a name
 *     that can be used in templates: {{ price | currencyFormat }}
 *   - Q19 (Pure vs impure pipes):  This is a PURE pipe (default) — Angular
 *     only re-evaluates it when the input VALUE changes (by reference for
 *     objects, by value for primitives). Pure pipes are highly performant
 *     because they skip execution when inputs haven't changed.
 *     An impure pipe (pure: false) would run on EVERY change detection cycle.
 *
 * Usage in template:
 *   {{ 129.99 | currencyFormat }}             → "$129.99"
 *   {{ 129.99 | currencyFormat:'€' }}         → "€129.99"
 *   {{ 129.99 | currencyFormat:'¥':0 }}       → "¥130"
 *   {{ 0 | currencyFormat }}                  → "$0.00"
 *
 * Architecture:
 *   Declared and exported in SharedModule (Q95) so any module that imports
 *   SharedModule can use it in templates without re-declaring.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'currencyFormat',
  pure: true,  // Q19: Pure pipe — re-evaluated only when input value changes
  standalone: false,
})
export class CurrencyFormatPipe implements PipeTransform {
  /**
   * Transform a numeric value into a formatted currency string.
   *
   * @param value    The number to format (e.g. 129.99)
   * @param symbol   Currency symbol (default: '$')
   * @param decimals Number of decimal places (default: 2)
   * @returns        Formatted string (e.g. "$129.99")
   */
  transform(value: number | null | undefined, symbol: string = '$', decimals: number = 2): string {
    // Handle null/undefined gracefully — safe for use with async pipe (Q58)
    if (value == null || isNaN(value)) {
      return `${symbol}0.${'0'.repeat(decimals)}`;
    }

    // toFixed() rounds to the specified decimal places
    // toLocaleString() adds thousand separators (e.g. 1,234.56)
    const formatted = value.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

    return `${symbol}${formatted}`;
  }
}

import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Timestamped<T> {
  value: T;
  emittedAt: number;
}

/**
 * Q117 (custom RxJS operator): annotate stream values with a timestamp.
 *
 * Usage:
 *   source$.pipe(withTimestamp())
 *
 * Output type:
 *   { value: originalValue, emittedAt: Date.now() }
 */
export function withTimestamp<T>() {
  return (source: Observable<T>): Observable<Timestamped<T>> =>
    source.pipe(
      map((value) => ({
        value,
        emittedAt: Date.now(),
      })),
    );
}

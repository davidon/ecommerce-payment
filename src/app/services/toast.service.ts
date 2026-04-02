/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Toast Service
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Programmatically shows toast/snackbar notifications anywhere in the app
 *   without the caller needing a template reference. Used for payment success,
 *   payment failure, cart updates, promo activations, etc.
 *
 * Angular Concepts Demonstrated:
 *   - Q8  (Dynamic component creation with ViewContainerRef.createComponent()):
 *       ToastComponent is instantiated at runtime — there is no <app-toast> tag
 *       in any template. The service receives a ViewContainerRef reference
 *       (usually the app root container) and calls createComponent() to inject
 *       the component into the live DOM programmatically.
 *
 *       Steps (Q8):
 *         1. AppComponent registers its ViewContainerRef with ToastService.
 *         2. ToastService calls container.createComponent(ToastComponent).
 *         3. ref.instance sets @Input() properties on the live component.
 *         4. ref.destroy() removes it from the DOM after the timeout.
 *
 *   - Q31 (providedIn: 'root' — singleton service):
 *       One instance shared across the entire app. Any component can inject
 *       ToastService and trigger a toast. The shared container reference
 *       means all toasts render in the same location (AppComponent root).
 *
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { Injectable, ViewContainerRef, ComponentRef } from '@angular/core';
import { ToastComponent } from '../shared/components/toast/toast.component';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastOptions {
  message: string;
  type?: ToastType;
  durationMs?: number;
  title?: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {

  /**
   * Q8 (ViewContainerRef reference):
   * AppComponent registers its own ViewContainerRef by calling setContainer().
   * This lets ToastService inject toast components at the app root level
   * (above any router content), so toasts always appear on top.
   */
  private container?: ViewContainerRef;

  /**
   * Called once by AppComponent in ngOnInit to register the root container.
   * The ViewContainerRef from AppComponent is the best place for toasts —
   * it's outside the <router-outlet> so it persists across navigation.
   */
  setContainer(ref: ViewContainerRef): void {
    this.container = ref;
  }

  /**
   * Q8 (createComponent — dynamic component instantiation):
   * Creates a ToastComponent instance in the DOM at runtime without any template.
   *
   * 1. container.createComponent(ToastComponent) — allocates + renders the component
   * 2. ref.instance.message / type / title — sets @Input() values (like setting properties
   *    on a class instance after construction)
   * 3. setTimeout + ref.destroy() — removes the component from DOM after durationMs
   *
   * The ComponentRef (ref) gives us:
   *   ref.instance    — the live component instance (access @Input()s and methods)
   *   ref.destroy()   — unmounts and GC's the component
   *   ref.changeDetectorRef — trigger CD manually if needed
   */
  show(options: ToastOptions): void {
    if (!this.container) {
      console.warn('ToastService: no container registered. Call setContainer() from AppComponent.');
      return;
    }

    const { message, type = 'info', durationMs = 3500, title } = options;

    // Q8: dynamically create ToastComponent — no template tag needed
    const ref: ComponentRef<ToastComponent> = this.container.createComponent(ToastComponent);

    // Q8: set @Input() properties on the live component instance
    ref.instance.message = message;
    ref.instance.type = type;
    ref.instance.title = title ?? this.defaultTitle(type);

    // Auto-destroy after duration
    setTimeout(() => {
      ref.destroy();  // Q8: removes component from DOM and triggers ngOnDestroy
    }, durationMs);
  }

  /** Convenience helpers for common toast types */
  success(message: string, title = 'Success'): void {
    this.show({ message, type: 'success', title });
  }

  error(message: string, title = 'Error'): void {
    this.show({ message, type: 'error', title, durationMs: 5000 });
  }

  info(message: string, title?: string): void {
    this.show({ message, type: 'info', title });
  }

  warning(message: string, title = 'Warning'): void {
    this.show({ message, type: 'warning', title });
  }

  private defaultTitle(type: ToastType): string {
    const titles: Record<ToastType, string> = {
      success: 'Success',
      error: 'Error',
      info: 'Info',
      warning: 'Warning',
    };
    return titles[type];
  }
}

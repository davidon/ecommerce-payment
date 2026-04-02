/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Toast Component
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   A floating notification that appears when payment succeeds/fails,
 *   cart is updated, or promo codes are activated. It is NEVER used via
 *   a template tag — always instantiated programmatically by ToastService.
 *
 * Angular Concepts Demonstrated:
 *   - Q8  (Dynamic component — no template tag):
 *       This component is created at runtime via createComponent(ToastComponent).
 *       It has @Input() properties that ToastService sets on ref.instance after
 *       creation. The component renders itself; the service just sets data and
 *       destroys it after a timeout.
 *
 *   - Q1  (standalone: false — declared in SharedModule):
 *       Lives in SharedModule declarations so it can be used by createComponent()
 *       within the app's DI/module context. Dynamic component creation requires
 *       the component to be either standalone: true or declared in a module
 *       known to the injector hierarchy.
 *
 *   - Q2  (ViewEncapsulation.None):
 *       Toast renders at the app root level (outside any component's shadow).
 *       ViewEncapsulation.None ensures the toast DOES apply its styles globally
       — this is one of the few valid use cases for None:
       the widget intentionally sets global overlay positioning styles.

       Three modes recap:
         Emulated  → 99% of cases. Scoped styles + global design system.
         None      → Widget sets global overlay/positioning styles (this toast).
         ShadowDom → Embedding Angular as a web component in 3rd-party page.
 *
 *   - Q9  (OnPush):
 *       Properties are set once by ToastService via ref.instance.* after creation.
 *       No dynamic updates happen — OnPush is perfect: no CD cycles wasted.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import {
  Component,
  Input,
  ChangeDetectionStrategy,
  ViewEncapsulation,
} from '@angular/core';
import { ToastType } from '../../../services/toast.service';

@Component({
  selector: 'app-toast',
  templateUrl: './toast.component.html',
  styleUrls: ['./toast.component.scss'],
  standalone: false,

  /**
   * Q2 (ViewEncapsulation.None — intentional global styles):
   * Toast renders at the document root via createComponent(). It needs
   * position: fixed to overlay the page. ViewEncapsulation.Emulated would
   * scope the style but the component is inserted outside any Angular host
   * element — the _ngcontent-* scoping attributes won't match.
   * None is the correct choice for overlays rendered outside Angular's component tree.
   */
  encapsulation: ViewEncapsulation.None,

  /** Q9: @Input() values are set once by ToastService — no change detection needed. */
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastComponent {

  /**
   * Q8 (set by ToastService via ref.instance):
   * No constructor arguments needed — ToastService writes directly to these
   * public properties after calling createComponent(ToastComponent).
   *
   * Pattern:
   *   const ref = container.createComponent(ToastComponent);
   *   ref.instance.message = 'Payment successful!';   // ← sets this
   *   ref.instance.type    = 'success';               // ← sets this
   */
  @Input() message: string = '';
  @Input() type: ToastType = 'info';
  @Input() title: string = '';

  /** Map type to icon emoji for quick visual scanning */
  get icon(): string {
    const icons: Record<ToastType, string> = {
      success: '✅',
      error: '❌',
      warning: '⚠️',
      info: 'ℹ️',
    };
    return icons[this.type];
  }
}

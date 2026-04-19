/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Shopping Cart Component
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Displays the shopping cart with product list, quantity controls,
 *   product catalogue browser, order summary (subtotal, tax, shipping, total),
 *   and navigation to checkout.
 *
 * Angular Concepts Demonstrated:
  *   - Q4  (@ViewChildren / QueryList):
  *       Tracks all <app-product-card> child components in the catalogue grid
  *       via a QueryList. The .changes Observable fires whenever cards are
  *       added/removed (e.g. filtering). Demonstrates live collection tracking.
  *
  *   - Q1  (PromoCountdownComponent — standalone):
  *       The flash-sale countdown is a standalone component imported into
  *       SharedModule's imports (not declarations). Used in the cart template
  *       to show a live flash-sale timer above the cart header.
  *
 *   - Q3 / Q83 / Q84 (OnPush Change Detection):
 *       Uses ChangeDetectionStrategy.OnPush for performance. Only re-renders
 *       when Observable data (via async pipe) emits new values. All cart data
 *       flows through CartService BehaviorSubjects (Q38), which emit new
 *       array REFERENCES on every change (immutable update pattern, Q84).
 *
 *   - Q22 (*ngFor with iteration):
 *       Iterates over cart items and products catalogue. Each *ngFor uses
 *       trackBy (Q85) to avoid unnecessary DOM re-creation.
 *
 *   - Q85 (trackBy):
 *       trackByProductId returns the product's unique ID as the identity key.
 *       Without trackBy, Angular destroys and recreates ALL list items when
 *       the array reference changes. With trackBy, only changed items update.
 *       Performance impact: 100 items with 1 change → 1 DOM update vs 100.
 *
 *   - Q58 (async pipe):
 *       All observables from CartService are consumed via | async in the template.
 *       The async pipe automatically subscribes on init and unsubscribes on destroy,
 *       preventing memory leaks. No manual .subscribe() calls needed.
 *
 *   - Q7 (ng-template with *ngIf;else):
 *       Shows empty cart message when no items, product list when items exist.
 *       Uses <ng-template #emptyCart> as the else branch.
 *
 *   - Q20 (ng-container):
 *       Groups *ngIf and *ngFor without adding extra DOM elements.
 *       <ng-container> is a logical grouping that doesn't render to the DOM.
 *
 *   - Q25 / Q26 (appHighlight directive):
 *       Applied to cart rows for hover highlight effect. The directive uses
 *       @HostListener for mouseenter/mouseleave and @HostBinding for style.
 *
 *   - Q17 (currencyFormat pipe):
 *       Custom pipe formats prices: {{ price | currencyFormat }} → "$79.99"
 *
 *   - Q15 (ngStyle):
 *       Dynamically sets opacity on out-of-stock products.
 *
 *   - Q82 (constructor vs ngOnInit):
 *       Constructor used only for DI. ngOnInit used for initialization logic.
 *
 *   - Q54 (takeUntil):
 *       Demonstrates the takeUntil pattern for manual subscriptions. Though
 *       this component uses async pipe (which auto-unsubscribes), the pattern
 *       is shown in comments for subscriptions that need manual cleanup.
 *
 * Architecture:
 *   ShoppingCartComponent ← injects → CartService (BehaviorSubject state)
 *                         ← injects → PaymentStateService (step navigation)
 *   Step: 'cart' in the PaymentStep flow.
 *   Data binding: mostly one-way via async pipe. Quantity updates trigger
 *   CartService methods which emit new state via BehaviorSubject.next().
 * ═══════════════════════════════════════════════════════════════════════════
 */

import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
  ViewChildren,
  QueryList,
  AfterViewInit,
  Inject,
  Optional,
} from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { CartService } from '../services/cart.service';
import { PaymentStateService } from '../credit-card-payment/payment-state.service';
import { Product, CartItem } from '../models/product.model';
import { ToastService } from '../services/toast.service';
import { environment } from '../../environments/environment';
import { ProductCardComponent } from '../shared/components/product-card/product-card.component';
import {
  CHECKOUT_NOTIFIER,
  CATALOG_FEATURE_FLAGS,
  CatalogFeatureFlags,
  CheckoutNotifier,
} from '../core/di.tokens';

@Component({
  selector: 'app-shopping-cart',
  templateUrl: './shopping-cart.component.html',
  styleUrls: ['./shopping-cart.component.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,  // Q3, Q83, Q84
})
export class ShoppingCartComponent implements OnInit, AfterViewInit, OnDestroy {

  /**
   * Q54 (takeUntil for unsubscribing):
   * The destroy$ Subject is used with takeUntil() to automatically complete
   * all manual subscriptions when the component is destroyed. This prevents
   * memory leaks from forgotten unsubscribe() calls.
   *
   * Pattern:
   *   someObservable$.pipe(takeUntil(this.destroy$)).subscribe(...)
   *   In ngOnDestroy: this.destroy$.next(); this.destroy$.complete();
   *
   * Note: In THIS component, we use async pipe (Q58) instead, which
   * handles unsubscription automatically. The destroy$ pattern is shown
   * for cases where you need manual subscriptions (e.g. side effects).
   */
  private destroy$ = new Subject<void>();

  /** Available products catalogue — not an Observable, just a static array */
  availableProducts: Product[] = [];

  /** Q11 (two-way binding): bound to catalogue search input via [(ngModel)]. */
  catalogueSearch = '';

  /** Q13 ([ngClass]) + Q18 (*ngIf vs [hidden]) toggle for stock filtering behavior. */
  showOnlyInStock = false;

  /**
   * Q18 ([hidden]): when true, out-of-stock cards stay mounted but visually hidden.
   * when false, we remove them from DOM via filteredProducts (structural filtering).
   */
  keepOutOfStockMounted = true;

  /**
   * Q4 (@ViewChildren / QueryList — live collection of child components):
   * Queries ALL <app-product-card> instances rendered by *ngFor in the template.
   * QueryList is LIVE — it updates automatically when items are added/removed
   * (e.g., if we add filtering that removes cards from the DOM).
   *
   * @ViewChildren vs @ViewChild (Q4):
   *   @ViewChild    → returns the FIRST match only
   *   @ViewChildren → returns ALL matches as a QueryList<T>
   *
   * The .changes Observable fires whenever the QueryList updates, so we can
   * react to catalogue changes (e.g. log analytics, update a count badge).
   */
  @ViewChildren(ProductCardComponent) productCards!: QueryList<ProductCardComponent>;

  /**
   * Flash-sale deadline for PromoCountdownComponent (Q1 standalone).
   * Set to 2 hours from app start to simulate a live flash sale.
   * In production this would come from an API (Q71) or CMS.
   */
  readonly flashSaleDeadline: Date = new Date(Date.now() + 2 * 60 * 60 * 1000);

  /** Show dev-only UI controls (e.g. [hidden] toggle) only in non-production builds */
  readonly isDevMode: boolean = !environment.production;

  /**
   * Constructor — DI only (Q82).
   * CartService is a singleton (providedIn: 'root', Q31) — same instance
   * shared with CheckoutComponent, AppComponent, etc.
   */
  constructor(
    public cartService: CartService,    // public: accessed in template via async pipe
    private paymentState: PaymentStateService,
    @Inject(CATALOG_FEATURE_FLAGS) public featureFlags: CatalogFeatureFlags,
    @Optional() @Inject(CHECKOUT_NOTIFIER) private checkoutNotifier: CheckoutNotifier | null,
    private toastService: ToastService,
  ) {}

  /**
   * Q81 / Q82 (ngOnInit):
   * Initialization logic goes here, NOT in the constructor.
   * @Input() values are available here (though this component doesn't use any).
   * Safe place to load data, set up subscriptions, etc.
   */
  ngOnInit(): void {
    this.availableProducts = this.cartService.products;
  }

  /**
   * Q4 (ngAfterViewInit — when @ViewChildren is available):
   * QueryList is populated AFTER the view renders — not in ngOnInit.
   * Here we subscribe to .changes to react whenever product cards are
   * added/removed (live QueryList). This is where to run post-render logic.
   */
  ngAfterViewInit(): void {
    // Q4: subscribe to QueryList.changes — fires when cards are added/removed
    this.productCards.changes
      .pipe(takeUntil(this.destroy$))
      .subscribe((cards: QueryList<ProductCardComponent>) => {
        // Could update analytics, adjust layout, etc.
        // Console log just to show it's live (remove in prod)
        // console.log('Product cards in DOM:', cards.length);
      });
  }

  /**
   * Q81 (ngOnDestroy):
   * Cleanup hook. Called when Angular destroys this component.
   * Signals the destroy$ Subject to complete all takeUntil subscriptions.
   */
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Q11 + Q16: (input) event binding passes native DOM $event.
   * We normalize spacing to keep catalogue filtering stable.
   */
  onCatalogueInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.catalogueSearch = target.value.replace(/\s+/g, ' ').trimStart();
  }

  /** Products after applying search + stock visibility mode. */
  get filteredProducts(): Product[] {
    const term = this.catalogueSearch.toLowerCase().trim();

    let list = this.availableProducts.filter((product) => {
      if (!term) {
        return true;
      }
      return (
        product.name.toLowerCase().includes(term)
        || product.description.toLowerCase().includes(term)
      );
    });

    if (this.showOnlyInStock && !this.keepOutOfStockMounted) {
      list = list.filter((product) => product.inStock);
    }

    return list;
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Cart Item Actions ─────────────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Increment quantity for a cart item.
   * Calls CartService which creates a new array reference (Q84 immutable)
   * and emits via BehaviorSubject.next() — all subscribers get the update.
   */
  incrementQuantity(item: CartItem): void {
    this.cartService.updateQuantity(item.product.id, item.quantity + 1);
  }

  /**
   * Decrement quantity for a cart item.
   * If quantity reaches 0, CartService removes the item entirely.
   */
  decrementQuantity(item: CartItem): void {
    this.cartService.updateQuantity(item.product.id, item.quantity - 1);
  }

  /** Remove an item from the cart entirely */
  removeItem(productId: number): void {
    this.cartService.removeFromCart(productId);
  }

  /** Add an available product to the cart */
  addToCart(product: Product): void {
    this.cartService.addToCart(product);
    // Q33 + Q35: optional token injection + useExisting alias to ToastService.
    if (this.checkoutNotifier) {
      this.checkoutNotifier.success(`${product.name} added to cart!`, '🛒 Cart Updated');
      return;
    }

    // Safety fallback if CHECKOUT_NOTIFIER provider is intentionally removed.
    this.toastService.success(`${product.name} added to cart!`, '🛒 Cart Updated');
  }

  /** Navigate to checkout step via the shared PaymentStateService */
  proceedToCheckout(): void {
    this.paymentState.goToStep('checkout');
  }

  // ═══════════════════════════════════════════════════════════
  // ─── trackBy Functions (Q85) ───────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Q85 (trackBy in *ngFor):
   * Returns a unique identifier for each cart item so Angular can track
   * which DOM nodes to reuse vs recreate when the array changes.
   *
   * Without trackBy: changing any item quantity → all <div> elements destroyed + recreated.
   * With trackBy: only the changed <div> is updated → much better performance.
   */
  trackByProductId(index: number, item: CartItem): number {
    return item.product.id;
  }

  /** trackBy for the products catalogue list */
  trackByProduct(index: number, product: Product): number {
    return product.id;
  }
}

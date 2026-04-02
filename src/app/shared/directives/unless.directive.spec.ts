/**
 * ═══════════════════════════════════════════════════════════════════
 * Unless Directive Tests — Custom Structural Directive (Q107/Q146)
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q107: Testing Custom Structural Directives ───
 * CONCEPT:
 *   Structural directives manipulate the DOM by adding/removing elements.
 *   To test them, we create a host component that uses the directive in
 *   its template, then toggle the bound condition and assert DOM changes.
 *
 * ─── Q146: Directive Testing with Host Component ───
 * CONCEPT:
 *   Directives don't have their own template — they need a HOST element.
 *   We create a minimal test-only component that uses the directive,
 *   then test the directive's behavior through the host's DOM output.
 *
 *   The test pattern:
 *     1. Create a @Component with a template that uses the directive
 *     2. Configure TestBed with the host component + directive
 *     3. Toggle the bound condition via host component properties
 *     4. Call fixture.detectChanges() to trigger change detection
 *     5. Assert DOM changes (element present/absent, text content)
 * ═══════════════════════════════════════════════════════════════════
 */

import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UnlessDirective } from './unless.directive';

/**
 * Q146: Host component for directive testing.
 * Uses *appUnless="condition" — shows content when condition is FALSE.
 */
@Component({
  standalone: false,
  template: `
    <div *appUnless="hide" class="content">Visible Content</div>
    <div class="always">Always Here</div>
  `,
})
class UnlessHostComponent {
  hide = false;
}

describe('UnlessDirective', () => {
  let fixture: ComponentFixture<UnlessHostComponent>;
  let host: UnlessHostComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [UnlessHostComponent, UnlessDirective],
    });
    fixture = TestBed.createComponent(UnlessHostComponent);
    host = fixture.componentInstance;
  });

  it('should show content when condition is false', () => {
    host.hide = false;
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector('.content');
    expect(el).not.toBeNull();
    expect(el.textContent).toContain('Visible Content');
  });

  it('should hide content when condition is true', () => {
    host.hide = true;
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector('.content');
    expect(el).toBeNull();
  });

  it('should toggle content when condition changes from false to true', () => {
    // Start visible
    host.hide = false;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.content')).not.toBeNull();

    // Toggle to hidden
    host.hide = true;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.content')).toBeNull();
  });

  it('should toggle content when condition changes from true to false', () => {
    // Start hidden
    host.hide = true;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.content')).toBeNull();

    // Toggle to visible
    host.hide = false;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.content')).not.toBeNull();
  });

  it('should not create duplicate views on repeated false values', () => {
    host.hide = false;
    fixture.detectChanges();
    host.hide = false;
    fixture.detectChanges();

    // Should still only have ONE .content element, not two
    const elements = fixture.nativeElement.querySelectorAll('.content');
    expect(elements.length).toBe(1);
  });

  it('should not affect other elements in the template', () => {
    host.hide = true;
    fixture.detectChanges();
    // .always element should always be present regardless of directive condition
    expect(fixture.nativeElement.querySelector('.always')).not.toBeNull();
  });
});

import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HighlightDirective } from './highlight.directive';

@Component({
  standalone: false,
  template: `<div [appHighlight]="'#e0f2fe'" #host="appHighlight">Hover target</div>`,
})
class HostComponent {}

describe('HighlightDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [HostComponent, HighlightDirective],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    element = fixture.nativeElement.querySelector('div');
  });

  // Q146: directive behavior test via host events and host bindings.
  it('applies highlight background on mouseenter and resets on mouseleave', () => {
    element.dispatchEvent(new Event('mouseenter'));
    fixture.detectChanges();

    expect(element.style.backgroundColor).toBeTruthy();

    element.dispatchEvent(new Event('mouseleave'));
    fixture.detectChanges();

    expect(element.style.backgroundColor).toBe('');
  });
});

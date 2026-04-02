/**
 * ═══════════════════════════════════════════════════════════════════
 * AppComponent Unit Tests
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q91: Component Testing Fundamentals ───
 * CONCEPT:
 *   TestBed.configureTestingModule() sets up the testing module.
 *   ComponentFixture creates and controls the component for testing.
 *   fixture.detectChanges() triggers change detection (like Angular
 *   would do in a real browser lifecycle).
 *
 * ─── Q92: Service Mocking ───
 * CONCEPT:
 *   jasmine.createSpyObj() creates a mock with specified methods.
 *   We provide mocks for ToastService, Router, LoadingService, and
 *   AppBootstrapService so the component can be tested in isolation.
 *
 * ─── Q144: waitForAsync ───
 * CONCEPT:
 *   waitForAsync wraps the test in a zone that tracks async operations
 *   (like compileComponents). The test completes only after all async
 *   tasks finish.
 *
 * NOTE: NO_ERRORS_SCHEMA suppresses unknown element errors for child
 *       components (<app-navigation>, <router-outlet>) that we don't
 *       need to test here — we're testing the shell, not the children.
 * ═══════════════════════════════════════════════════════════════════
 */
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { BehaviorSubject, of } from 'rxjs';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

import { AppComponent } from './app.component';
import { ToastService } from './services/toast.service';
import { LoadingService } from './services/loading.service';
import { AppBootstrapService } from './core/app-bootstrap.service';

describe('AppComponent', () => {
  let component: AppComponent;
  let fixture: ComponentFixture<AppComponent>;

  // Q92: Mock services with jasmine.createSpyObj
  const mockToastService = jasmine.createSpyObj('ToastService', ['setContainer']);
  const mockLoadingService = { loading$: new BehaviorSubject(false) };
  const mockBootstrapService = {
    config$: of({ releaseChannel: 'dev', apiUrl: '/api' }),
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [AppComponent],
      imports: [
        BrowserAnimationsModule,
        RouterTestingModule,  // Provides RouterOutlet directive + mock Router
      ],
      providers: [
        { provide: ToastService, useValue: mockToastService },
        { provide: LoadingService, useValue: mockLoadingService },
        { provide: AppBootstrapService, useValue: mockBootstrapService },
      ],
      // Q91: NO_ERRORS_SCHEMA suppresses errors for child component selectors
      // (<app-navigation>, <router-outlet>) that we don't need to render.
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the app', () => {
    expect(component).toBeTruthy();
  });

  it('should have the correct title', () => {
    expect(component.title).toBe('NutriVita — Cheapest Vitamins & Supplements');
  });

  it('should render the navigation component', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-navigation')).not.toBeNull();
  });

  it('should render the router outlet', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).not.toBeNull();
  });

  it('should start with isNavigating false', () => {
    expect(component.isNavigating).toBeFalse();
  });

  it('should register toast container on init', () => {
    expect(mockToastService.setContainer).toHaveBeenCalled();
  });

  it('should expose bootstrap config observable', (done) => {
    component.bootstrapConfig$.subscribe((cfg) => {
      expect(cfg).toBeTruthy();
      expect(cfg!.releaseChannel).toBe('dev');
      done();
    });
  });
});

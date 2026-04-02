import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { environment } from '../../environments/environment';

export interface BootstrapConfig {
  apiUrl: string;
  releaseChannel: 'dev' | 'prod';
  loadedAt: string;
}

@Injectable({ providedIn: 'root' })
export class AppBootstrapService {
  private readonly configSubject = new BehaviorSubject<BootstrapConfig | null>(null);
  readonly config$ = this.configSubject.asObservable();

  /**
   * Q130 (APP_INITIALIZER): called before Angular bootstraps root component.
   * Return Promise<void> so Angular waits until it resolves.
   */
  load(): Promise<void> {
    return new Promise((resolve) => {
      const config: BootstrapConfig = {
        apiUrl: environment.apiUrl,
        releaseChannel: environment.production ? 'prod' : 'dev',
        loadedAt: new Date().toISOString(),
      };

      this.configSubject.next(config);
      resolve();
    });
  }
}

/**
 * Q130 factory used in AppModule providers.
 */
export function initAppBootstrap(service: AppBootstrapService): () => Promise<void> {
  return () => service.load();
}

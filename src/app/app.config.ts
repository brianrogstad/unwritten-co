import { ApplicationConfig, ErrorHandler, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';

import { ClientErrorHandler } from './client-error-handler';
import { routes } from './app.routes';
import { provideRouteAddress } from './route-address';
import { provideRouteFocus } from './route-focus';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useClass: ClientErrorHandler },
    provideRouter(routes),
    provideRouteFocus(),
    provideRouteAddress(),
  ],
};

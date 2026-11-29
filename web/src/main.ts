import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { captureVia } from './app/shared/request-client';

captureVia(); // before the router reads the URL

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));

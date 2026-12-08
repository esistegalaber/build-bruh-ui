import {enableProdMode, provideZonelessChangeDetection} from '@angular/core';
import {environment} from './environments/environment';
import {AppComponent} from "./app/app.component";
import {provideStore} from "@ngrx/store";
import {alertReducer} from "./app/core/state/alerts/alert.state";
import {statsReducer} from "./app/core/state/stats/stats.state";
import {navReducer} from "./app/core/state/nav/nav.reducer";
import {projectsReducer} from "./app/core/state/projects/project.reducer";
import {bootstrapApplication} from "@angular/platform-browser";
import {provideRouter} from "@angular/router";
import {appRoutes} from "./app/app.routes";
import {provideEffects} from "@ngrx/effects";
import {StatsEffects} from "./app/core/state/stats/stats.effects";
import {ProjectEffects} from "./app/core/state/projects/project.effects";
import {provideHttpClient, withInterceptors} from "@angular/common/http";
import {teamInterceptor} from "./app/core/team.interceptor";
import {provideStoreDevtools} from "@ngrx/store-devtools";
import {serversReducer} from "./app/core/state/servers/server.reducer";
import {ServerEffects} from "./app/core/state/servers/server.effects";
import {sessionReducer} from "./app/core/state/session/session.reducer";
import {SessionEffects} from "./app/core/state/session/session.effects";
import {AlertEffects} from "./app/core/state/alerts/alert.effects";
import {resetOnOrganisationSwitch} from "./app/core/state/reset-on-organisation-switch";

if (environment.production) {
  enableProdMode();
}
bootstrapApplication(AppComponent, {
  providers: [
    provideZonelessChangeDetection(),
    provideStore({
      'alert': alertReducer,
      'stats': statsReducer,
      'nav': navReducer,
      'projects': projectsReducer,
      'servers': serversReducer,
      'session': sessionReducer
    }, {metaReducers: [resetOnOrganisationSwitch]}),
    provideEffects(StatsEffects, ProjectEffects, ServerEffects, SessionEffects, AlertEffects),
    provideStoreDevtools({maxAge: 25, logOnly: environment.production}),
    provideRouter(appRoutes),
    provideHttpClient(withInterceptors([teamInterceptor]))
  ]
}).catch(err => console.error(err));

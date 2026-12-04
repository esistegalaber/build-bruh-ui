import {Routes} from '@angular/router';
import {signedInGuard} from './core/signed-in.guard';

export const appRoutes: Routes = [
  {
    path: '',
    canActivateChild: [signedInGuard],
    children: [
      {path: '', redirectTo: 'home', pathMatch: 'full'},
      {path: 'home', loadChildren: () => import('./home/home.routes').then((routes) => routes.homeRoutes)},
      {path: 'builds', loadChildren: () => import('./builds/builds.routes').then((routes) => routes.buildsRoutes)},
      {path: 'build-sets', loadChildren: () => import('./build-sets/build-sets.routes').then((routes) => routes.buildSetRoutes)},
      {path: 'edit-build-set', loadChildren: () => import('./build-set-edit/edit-build-set.routes').then((routes) => routes.editBuildSetRoutes)},
      {path: 'projects', loadChildren: () => import('./projects/projects.routes').then((routes) => routes.projectsRoutes)},
      {path: 'servers', loadChildren: () => import('./servers/servers.routes').then((routes) => routes.serversRoutes)},
      {path: 'deployments', loadChildren: () => import('./deployments/deployments.routes').then((routes) => routes.deploymentsRoutes)},
      {path: 'labels', loadChildren: () => import('./labels/labels.routes').then((routes) => routes.labelsRoutes)},
      {path: 'tokens', loadChildren: () => import('./tokens/tokens.routes').then((routes) => routes.tokensRoutes)}
    ]
  },
  {path: 'login', loadChildren: () => import('./login/login.routes').then((routes) => routes.loginRoutes)}
];

import {Route} from "@angular/router";
import {inject} from "@angular/core";
import {provideState, Store} from "@ngrx/store";
import {editBuildSetReducer, FEATURE_EDIT_BUILD_SET} from "./state/edit-build-sets.reducer";
import {provideEffects} from "@ngrx/effects";
import {EditBuildSetsEffects} from "./state/edit-build-sets.effects";
import {EditBuildSetPage} from "./edit-build-set.page";
import {editBuildSetGuard} from "./guards/edit-build-set.guard";
import {newBuildSetGuard} from "./guards/new-build-set.guard";
import {cloneBuildSetGuard} from "./guards/clone-build-set.guard";
import {Buildz} from "../core";
import * as CoreActions from "../core/actions";

export const editBuildSetRoutes: Route[] = [
  {
    path: '',
    canActivate: [() => loadProjects()],
    providers: [
      provideState(FEATURE_EDIT_BUILD_SET, editBuildSetReducer),
      provideEffects(EditBuildSetsEffects)
    ],
    children: [
      {path: 'new', component: EditBuildSetPage, canActivate: [newBuildSetGuard]},
      {path: ':build-set-name', component: EditBuildSetPage, canActivate: [editBuildSetGuard]},
      {path: 'clone/:build-set-name', component: EditBuildSetPage, canActivate: [cloneBuildSetGuard]},
      {path: '**', redirectTo: 'new'}
    ]
  }
]

/** The editor builds its rows from the app-wide project list, which is loaded once at sign-in: refresh it on entering. */
function loadProjects(): boolean {
  inject(Store<Buildz>).dispatch(CoreActions.loadProjects())
  return true
}

import {Injectable, inject} from "@angular/core";
import {NavigationStart, Router} from "@angular/router";
import {createEffect} from "@ngrx/effects";
import {filter, map} from "rxjs";
import {clearAlert} from "./alert.actions";

/**
 * An alert belongs to the page it appeared on: a navigation to another page removes it. It clears on NavigationStart, not NavigationEnd, so that an
 * alert the new page's guard or loads raise during the navigation stays. Navigating to the current URL starts no navigation, so it keeps the alert.
 */
@Injectable()
export class AlertEffects {
  private router = inject(Router);

  clearOnNavigation$ = createEffect(() => this.router.events.pipe(
    filter((event) => event instanceof NavigationStart),
    map(() => clearAlert())
  ))
}

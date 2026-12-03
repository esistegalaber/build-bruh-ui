// STUB (red commit): the effect that loads the signed-in user.
import {Injectable} from "@angular/core";
import {createEffect} from "@ngrx/effects";
import {Action} from "@ngrx/store";
import {Observable} from "rxjs";

@Injectable()
export class SessionEffects {
  loadSession$ = createEffect((): Observable<Action> => new Observable<Action>())
}

import {Injectable} from '@angular/core'

/** A full-page navigation (`window.location.assign`), behind a class so that specs can check it. */
@Injectable({providedIn: 'root'})
export class AppLocation {
  assign(url: string): void {
    throw new Error('not implemented: ' + url)
  }
}

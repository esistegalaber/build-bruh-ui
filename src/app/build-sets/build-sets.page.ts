import {afterNextRender, ChangeDetectionStrategy, Component, ElementRef, inject, Injector, signal, viewChild} from "@angular/core";
import {select, Store} from "@ngrx/store";
import {AsyncPipe} from "@angular/common";
import {RouterLink} from "@angular/router";
import {Buildz, theLabelDefinitions} from "../core";
import {theBuildSet, theBuildSetLoadFailed, theBuildSetSummaries, theSelectedBuildSetName, theSelectedSummary} from "./state/build-sets.selectors";
import {deleteBuildSetTemplate, loadBuildSetOf} from "./state/build-sets.actions";
import {BuildSetList} from "../ui/build-sets/build-set.list";
import {BuildSetCard} from "../ui/build-sets/build-set.card";

import {PageHeader} from '../ui/page-header'
import {EmptyState} from '../ui/empty-state'
@Component({
  template: `
    @let selected = (selectedName$ | async);
    <div class="flex flex-col gap-6">
      <bb-page-header heading="Build sets" description="Named combinations of builds, for example everything that goes onto one server.">
        <a class="btn btn-primary" routerLink="/edit-build-set" data-testid="build-set-add">
          <span class="material-icons text-[18px]" aria-hidden="true">add</span>New build set
        </a>
      </bb-page-header>

      <div class="flex flex-wrap items-start gap-6">
        <bb-build-set-list class="block min-w-0 grow basis-60"
                           [summaries]="(summaries$ | async)!" [selectedName]="selected"
                           (buildSetSelected)="select($event)"></bb-build-set-list>
        <div class="min-w-0 grow-[999] basis-[480px]">
          @if (selected) {
            <bb-build-set-card [name]="selected" [buildSet]="theBuildSet$ | async" [loadFailed]="(loadFailed$ | async) ?? false" [summary]="(selectedSummary$ | async)"
                               [labelDefinitions]="(labelDefinitions$ | async) ?? []"
                               (deleteBuildSet)="askToDelete($event)"></bb-build-set-card>
          } @else {
            <bb-empty-state icon="touch_app" framed data-testid="build-set-none">
              <p>Choose a build set to see the builds it resolves to.</p>
            </bb-empty-state>
          }
        </div>
      </div>
    </div>

    <div class="modal" [class.modal-open]="toDelete() !== null" role="dialog" aria-modal="true"
         aria-labelledby="delete-dialog-title" (keydown.escape)="cancelDelete()" data-testid="delete-confirmation-dialog">
      @if (toDelete(); as name) {
        <div class="modal-box">
          <h3 id="delete-dialog-title" class="text-lg font-bold">Delete {{ name }}?</h3>
          <p class="py-4">The build set <strong>{{ name }}</strong> is deleted for good. Its builds and deployments stay.</p>
          <div class="modal-action">
            <button #cancelButton type="button" class="btn btn-ghost" (click)="cancelDelete()" data-testid="delete-cancel">Cancel</button>
            <button type="button" class="btn btn-error" (click)="confirmDelete()" data-testid="delete-confirm">Delete</button>
          </div>
        </div>
        <div class="modal-backdrop" (click)="cancelDelete()"></div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe, RouterLink, BuildSetList, BuildSetCard, PageHeader, EmptyState]
})
export class BuildSetsPage {
  private store = inject<Store<Buildz>>(Store);
  private injector = inject(Injector);

  summaries$ = this.store.pipe(select(theBuildSetSummaries))
  theBuildSet$ = this.store.pipe(select(theBuildSet))
  loadFailed$ = this.store.pipe(select(theBuildSetLoadFailed))
  selectedName$ = this.store.pipe(select(theSelectedBuildSetName))
  selectedSummary$ = this.store.pipe(select(theSelectedSummary))
  labelDefinitions$ = this.store.pipe(select(theLabelDefinitions))

  /** The name of the build set waiting for the delete confirmation, or null when the dialog is closed. */
  readonly toDelete = signal<string | null>(null)
  private readonly cancelButton = viewChild<ElementRef<HTMLButtonElement>>('cancelButton')

  select(templateName: string): void {
    this.store.dispatch(loadBuildSetOf({templateName}))
  }

  askToDelete(name: string): void {
    this.toDelete.set(name)
    // move the focus into the dialog, onto the safe choice
    afterNextRender(() => this.cancelButton()?.nativeElement.focus(), {injector: this.injector})
  }

  cancelDelete(): void {
    this.toDelete.set(null)
  }

  confirmDelete(): void {
    const name = this.toDelete()
    if (name) {
      this.store.dispatch(deleteBuildSetTemplate({name}))
    }
    this.toDelete.set(null)
  }
}

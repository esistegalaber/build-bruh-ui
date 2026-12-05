import {ChangeDetectionStrategy, Component, computed, input, linkedSignal, output} from "@angular/core";
import {RouterLink} from "@angular/router";
import {IBuild, IBuildSet, ILabelDefinition} from "../../core";
import {BuildSetSummary} from "../../build-sets/state/build-sets.model";
import {BuildsAccordion} from "../builds/builds.accordion";

/** The selected build set: its summary, the actions Edit, Clone and Delete, and the builds it resolves to. */
import {EmptyState} from '../empty-state'
import {Loading} from '../loading'
@Component({
  selector: 'bb-build-set-card',
  template: `
    <section class="card bg-base-100 border border-base-300 shadow-sm overflow-hidden" data-testid="build-set-card">
      <div class="flex flex-wrap items-start justify-between gap-3 px-5 py-4 border-b border-base-300">
        <div class="min-w-0">
          <h2 class="text-lg font-bold break-all">Builds of {{ name() }}</h2>
          @if (summary(); as summary) {
            <p class="text-sm text-base-content/70">
              @if (summary.projects === 0) {
                No projects yet
              } @else {
                {{ summary.projects }} {{ summary.projects === 1 ? 'project' : 'projects' }}@if (summary.pinned > 0) {, {{ summary.pinned }} pinned to a build number}
              }
            </p>
          }
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-sm btn-soft" [class.btn-active]="showJson()" [attr.aria-pressed]="showJson()"
                  [disabled]="loadFailed() || buildSet() === null" (click)="showJson.set(!showJson())" data-testid="build-set-json-toggle">
            <span class="material-icons text-[18px]" aria-hidden="true">data_object</span>JSON
          </button>
          <a class="btn btn-sm btn-primary" [routerLink]="['/edit-build-set', name()]" data-testid="build-set-edit">
            <span class="material-icons text-[18px]" aria-hidden="true">edit</span>Edit
          </a>
          <a class="btn btn-sm btn-soft btn-primary" [routerLink]="['/edit-build-set', 'clone', name()]" data-testid="build-set-clone">
            <span class="material-icons text-[18px]" aria-hidden="true">content_copy</span>Clone
          </a>
          <button type="button" class="btn btn-sm btn-ghost text-error" (click)="deleteBuildSet.emit(name())" data-testid="build-set-delete">
            <span class="material-icons text-[18px]" aria-hidden="true">delete</span>Delete
          </button>
        </div>
      </div>
      @if (loadFailed()) {
        <bb-empty-state icon="error_outline" data-testid="build-set-load-failed">
          <p>The builds of {{ name() }} couldn't be loaded. Select the set again to retry.</p>
        </bb-empty-state>
      } @else if (buildSet() === null) {
        <bb-loading label="Loading builds…"></bb-loading>
      } @else if (showJson()) {
        <pre class="m-4 p-3 max-h-[32rem] overflow-auto rounded-box bg-base-200 text-xs" data-testid="build-set-json"><code>{{ json() }}</code></pre>
      } @else if (builds().length > 0) {
        <bb-builds-accordion [builds]="builds()" [labelDefinitions]="labelDefinitions()"></bb-builds-accordion>
      } @else {
        <bb-empty-state icon="layers_clear" data-testid="build-set-empty">
          <p>This build set has no builds yet: it has no projects, or none of them has a matching build.</p>
          <a class="btn btn-sm" [routerLink]="['/edit-build-set', name()]">Add projects</a>
        </bb-empty-state>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BuildsAccordion, EmptyState, Loading]
})
export class BuildSetCard {
  /** The name of the selected build set: the heading and the actions use it, whether the builds have loaded or not. */
  readonly name = input.required<string>()
  /** The builds the selected build set resolves to, or null while they load or when loading failed. */
  readonly buildSet = input<IBuildSet | null>(null)
  readonly loadFailed = input(false)
  readonly summary = input<BuildSetSummary | null>(null)
  /** Label definitions, to show labels by their type and style */
  readonly labelDefinitions = input<ILabelDefinition[]>([])
  /** Emits the name of the build set to delete. */
  readonly deleteBuildSet = output<string>()

  /** Whether the API response is shown instead of the builds; view-only, and back to the builds when another set is selected. */
  readonly showJson = linkedSignal<string, boolean>({source: this.name, computation: () => false})
  /** The build set as the API returned it, pretty-printed. */
  readonly json = computed(() => JSON.stringify(this.buildSet(), null, 2))

  readonly builds = computed((): IBuild[] => Object.values(this.buildSet()?.builds ?? {}))
}

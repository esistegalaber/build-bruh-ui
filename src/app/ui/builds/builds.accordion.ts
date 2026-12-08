import {ChangeDetectionStrategy, Component, Input} from '@angular/core'
import {IBuild} from '../../core'

/**
 * A list of builds, one row each: a folder icon, the project and the branch on one line (the branch is cut with an ellipsis first when it is too long), and the build number at the right.
 * A row expands to show its details, including its data as JSON. Used on the builds page, in build sets, the edit page and deployments.
 */
@Component({
  selector: 'bb-builds-accordion',
  template: `
    @for (build of builds; track build.id) {
      <div class="collapse collapse-arrow rounded-none border-b border-base-300 last:border-b-0" data-testid="build-row">
        <input type="checkbox" attr.data-testid="build-{{build.id}}"
               [attr.aria-label]="'Show the data of ' + build.project + ' ' + build.branch + ' #' + build.buildNumber"/>
        <div class="collapse-title flex items-center gap-x-4 py-3 pe-12">
          <span class="flex min-w-0 grow items-center gap-1.5">
            <span class="material-icons shrink-0 text-[18px] text-base-content/70" aria-hidden="true">folder</span>
            <span class="min-w-0 shrink-[0.01] truncate font-semibold" [attr.title]="build.project">{{ build.project }}</span>
            <span class="material-icons shrink-0 text-[16px]" aria-hidden="true">call_split</span>
            <span class="min-w-0 truncate font-semibold" [attr.title]="build.branch">{{ build.branch }}</span>
          </span>
          <span class="min-w-12 shrink-0 text-right font-mono text-lg font-medium">#{{ build.buildNumber }}</span>
        </div>
        <div class="collapse-content">
          <dl class="grid grid-cols-1 sm:grid-cols-[minmax(7rem,12rem)_minmax(0,1fr)] gap-x-4 rounded-box bg-base-200 px-4 py-1 text-sm">
            <dt class="pt-2 sm:pb-2 text-base-content/70">Build Bruh ID</dt>
            <dd class="pb-2 sm:pt-2 font-mono">{{ build.id }}</dd>
          </dl>
          <p class="mt-3 mb-1 text-sm font-medium text-base-content/70">Data</p>
          @if (hasData(build)) {
            <pre class="p-3 max-h-80 overflow-auto rounded-box bg-base-200 text-xs" data-testid="build-data"><code>{{ json(build) }}</code></pre>
          } @else {
            <p class="text-sm text-base-content/70">No data</p>
          }
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BuildsAccordion {
  @Input()
  builds: IBuild[] = []

  hasData(build: IBuild): boolean {
    return Object.keys(build.data ?? {}).length > 0
  }

  json(build: IBuild): string {
    return JSON.stringify(build.data, null, 2)
  }
}

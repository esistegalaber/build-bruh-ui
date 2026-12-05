import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core'
import {DateFnsModule} from 'ngx-date-fns'
import {IDeployment, IServer} from '../../core'
import {BuildsAccordion} from '../builds/builds.accordion'

interface DeploymentRow {
  deployment: IDeployment
  nickName: string | null
  hasData: boolean
  json: string
}

/**
 * One row per deployment: server (and nickname), when (relative and exact) and how many builds.
 * A row expands to show its data as JSON and list its builds, so even a deployment of many builds stays one line until opened.
 */
@Component({
  selector: 'bb-deployment-list',
  template: `
    @for (row of rows(); track row.deployment.id) {
      <div class="collapse collapse-arrow rounded-none border-b border-base-300 last:border-b-0" data-testid="row-of-deployment">
        <input type="checkbox" attr.data-testid="deployment-{{row.deployment.id}}"
               [attr.aria-label]="'Show the builds of the deployment to ' + row.deployment.serverName"/>
        <div class="collapse-title flex flex-wrap items-center gap-x-4 gap-y-2 py-3 pe-12">
          <span class="size-10 shrink-0 rounded-xl bg-base-200 text-base-content/70 grid place-items-center" aria-hidden="true">
            <span class="material-icons text-[20px]">dns</span>
          </span>
          <span class="flex min-w-0 grow basis-48 flex-col">
            <span class="font-semibold">{{ row.deployment.serverName }}
              @if (row.nickName) {
                <span class="font-medium text-base-content/70">· {{ row.nickName }}</span>
              }
            </span>
            <span class="text-sm text-base-content/70">
              {{ row.deployment.deployedAt | dfnsParseIso | dfnsFormatDistanceToNowPure }} ago
              <span class="hidden sm:inline">· {{ row.deployment.deployedAt | dfnsParseIso | dfnsFormat: 'PPp' }}</span>
            </span>
          </span>
          <span class="badge badge-ghost" data-testid="builds-of-deployment">
            {{ row.deployment.builds.length }} {{ row.deployment.builds.length === 1 ? 'build' : 'builds' }}
          </span>
        </div>
        <div class="collapse-content">
          <p class="mb-1 text-sm font-medium text-base-content/70">Data</p>
          @if (row.hasData) {
            <pre class="mb-3 p-3 max-h-80 overflow-auto rounded-box bg-base-200 text-xs" data-testid="deployment-data"><code>{{ row.json }}</code></pre>
          } @else {
            <p class="mb-3 text-sm text-base-content/70">No data</p>
          }
          <div class="overflow-hidden rounded-box border border-base-300">
            <bb-builds-accordion [builds]="row.deployment.builds"></bb-builds-accordion>
          </div>
        </div>
      </div>
    }
  `,
  imports: [DateFnsModule, BuildsAccordion],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DeploymentList {
  readonly deployments = input.required<IDeployment[]>()
  readonly servers = input<IServer[]>([])

  readonly rows = computed((): DeploymentRow[] => this.deployments().map((deployment) => ({
    deployment,
    nickName: this.servers().find((s) => s.name === deployment.serverName)?.nickName ?? null,
    hasData: Object.keys(deployment.data ?? {}).length > 0,
    json: JSON.stringify(deployment.data, null, 2)
  })))
}

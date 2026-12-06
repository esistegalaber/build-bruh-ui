import {ChangeDetectionStrategy, Component, computed, input, output} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {IDeploymentSearch, IServer} from '../../core'
import {storeDraft} from '../../ui/forms/store-draft'
import {jsonObjectRule, parseData, JsonObject, TypedData} from '../../ui/forms/json-data'

/** What the form edits, flat: the search with its `data` filter as the text typed into the field. */
type SearchFields = Omit<IDeploymentSearch, 'data'> & { dataText: string }

/**
 * The filters of the deployments search: a Signal Form on a draft of the store's search.
 * The data filter is JSON text; the search only changes (and only submits) while the text is empty or a JSON object.
 */
@Component({
  selector: 'bb-deployments-search-form',
  template: `
    <form [formRoot]="searchForm" aria-label="Filters" class="card bg-base-100 border border-base-300 shadow-sm">
      <div class="card-body flex-row flex-wrap items-end gap-3 p-5">
        <label class="flex grow basis-48 flex-col gap-1 text-xs font-semibold text-base-content/70">Server
          <select class="select select-sm w-full" data-testid="server-select" [formField]="searchForm.serverName">
            <option value="">All servers</option>
            @for (server of servers(); track server.id) {
              <option [value]="server.name">{{ server.name }}{{ server.nickName ? ' · ' + server.nickName : '' }}</option>
            }
          </select>
        </label>
        <label class="flex w-32 flex-col gap-1 text-xs font-semibold text-base-content/70">Per page
          <!-- a native select only binds to text fields, and the page size is a number -->
          <select class="select select-sm w-full" data-testid="page-size-select" (change)="choosePageSize($event)">
            @for (size of pageSizes; track size) {
              <option [value]="size" [selected]="size === model().pageSize">{{ size }}</option>
            }
          </select>
        </label>
        <div class="flex w-full flex-col gap-1">
          <label class="flex flex-col gap-1 text-xs font-semibold text-base-content/70">Data filter (JSON)
            <textarea rows="2" class="textarea textarea-sm w-full font-mono" placeholder='{"qa": "passed"}'
                      data-testid="data-filter-input" [formField]="searchForm.dataText"></textarea>
          </label>
          @if (dataError(); as message) {
            <p class="text-xs text-error" role="alert" data-testid="data-filter-error">{{ message }}</p>
          }
        </div>
        <div class="ms-auto flex gap-2">
          <button type="button" class="btn btn-sm btn-ghost" (click)="reset()" data-testid="search-reset">
            <span class="material-icons text-[18px]" aria-hidden="true">restart_alt</span>Reset
          </button>
          <button type="submit" class="btn btn-sm btn-primary" data-testid="search-reload" [disabled]="searchForm().invalid()">
            <span class="material-icons text-[18px]" aria-hidden="true">refresh</span>Reload
          </button>
        </div>
      </div>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormRoot, FormField]
})
export class DeploymentsSearchForm {
  readonly servers = input<IServer[]>([])
  readonly theSearch = input.required<IDeploymentSearch>()
  readonly resetSearch = output<void>()
  readonly updateSearch = output<IDeploymentSearch>()

  readonly pageSizes = [10, 25, 50]

  private readonly typedData = new TypedData()
  private readonly fieldsFromStore = computed((): SearchFields => {
    const {data, ...search} = this.theSearch()
    return {...search, dataText: this.typedData.textFor(data)}
  })
  private readonly draft = storeDraft(() => this.fieldsFromStore(), (fields) => this.report(fields))
  readonly model = this.draft.model
  readonly dataError = computed(() => this.searchForm.dataText().errors()[0]?.message)
  readonly searchForm = form(this.model, (search) => jsonObjectRule(search.dataText), {
    submission: {action: async () => this.draft.send(this.model())}
  })

  /** Reports the search, unless the data filter text is no JSON object: the user is still typing it. */
  private report(fields: SearchFields): void {
    this.typedData.typed(fields.dataText, this.theSearch().data)
    const parsed = parseData(fields.dataText)
    if (parsed.ok) {
      const {dataText, ...search} = fields
      this.updateSearch.emit(parsed.data ? {...search, data: parsed.data as JsonObject} : search)
    }
  }

  reset(): void {
    // text that isn't JSON never reached the store, so its reset wouldn't clear it
    this.typedData.forget()
    this.model.set(this.fieldsFromStore())
    this.resetSearch.emit()
  }

  choosePageSize(event: Event): void {
    const pageSize = Number((event.target as HTMLSelectElement).value)
    this.model.update((search) => ({...search, pageSize}))
  }
}

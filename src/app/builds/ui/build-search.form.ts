import {ChangeDetectionStrategy, Component, computed, input, output} from '@angular/core'
import {debounce, form, FormField, FormRoot, min} from '@angular/forms/signals'
import {IBuildSearchParams, ISearchData} from '../../core'
import {storeDraft, TYPING_PAUSE_MS} from '../../ui/forms/store-draft'
import {jsonObjectRule, parseData, JsonObject, TypedData} from '../../ui/forms/json-data'

/** What the form edits, flat: the search with its `data` filter as the text typed into the field. */
type SearchFields = Omit<IBuildSearchParams, 'data'> & { dataText: string }

/**
 * The filters of the builds search. A Signal Form on top of the store's search: it never changes its input,
 * it works on its own copy (`model`), which starts over whenever the store sends a new search.
 * The data filter is JSON text; the search only changes (and only submits) while the text is empty or a JSON object.
 */
@Component({
  selector: 'bb-build-search-form',
  template: `
    <form [formRoot]="searchForm" aria-label="Filters" class="card bg-base-100 border border-base-300 shadow-sm">
      <div class="card-body gap-4 p-5">
        <div class="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] items-end gap-3">
          <label class="flex flex-col gap-1 text-xs font-semibold text-base-content/70">Project
            <select class="select select-sm w-full" data-testid="project-select" [formField]="searchForm.project">
              <option value="">All projects</option>
              @for (project of available().projectNames; track project) {
                <option [value]="project">{{ project }}</option>
              }
            </select>
          </label>
          <label class="flex flex-col gap-1 text-xs font-semibold text-base-content/70">Branch
            <select class="select select-sm w-full" data-testid="branch-select" [formField]="searchForm.branch">
              <option value="">All branches</option>
              @for (branch of available().projectBranches[model().project]; track branch) {
                <option [value]="branch">{{ branch }}</option>
              }
            </select>
          </label>
          <label class="flex flex-col gap-1 text-xs font-semibold text-base-content/70">Build number from
            <input type="number" placeholder="min" class="input input-sm w-full"
                   data-testid="min-build-number-input" [formField]="searchForm.minBuildNumber"/>
          </label>
          <label class="flex flex-col gap-1 text-xs font-semibold text-base-content/70">to
            <input type="number" placeholder="max" class="input input-sm w-full"
                   data-testid="max-build-number-input" [formField]="searchForm.maxBuildNumber"/>
          </label>
          <label class="flex flex-col gap-1 text-xs font-semibold text-base-content/70">Per page
            <!-- a native select only binds to text fields, and the page size is a number -->
            <select class="select select-sm w-full" data-testid="page-size-select" (change)="choosePageSize($event)">
              @for (size of pageSizes; track size) {
                <option [value]="size" [selected]="size === model().pageSize">{{ size }}</option>
              }
            </select>
          </label>
        </div>

        <div class="flex flex-col gap-1">
          <label class="flex flex-col gap-1 text-xs font-semibold text-base-content/70">Data filter (JSON)
            <textarea rows="2" class="textarea textarea-sm w-full font-mono" placeholder='{"qa": "passed"}'
                      data-testid="data-filter-input" [formField]="searchForm.dataText"></textarea>
          </label>
          @if (dataError(); as message) {
            <p class="text-xs text-error" role="alert" data-testid="data-filter-error">{{ message }}</p>
          }
        </div>

        <div class="flex flex-wrap items-end gap-3">
          <div class="ms-auto flex gap-2">
            <button type="button" class="btn btn-sm btn-ghost" (click)="reset()" data-testid="search-reset">
              <span class="material-icons text-[18px]" aria-hidden="true">restart_alt</span>Reset
            </button>
            <button type="submit" class="btn btn-sm btn-primary" data-testid="search-reload" [disabled]="searchForm().invalid()">
              <span class="material-icons text-[18px]" aria-hidden="true">refresh</span>Reload
            </button>
          </div>
        </div>
      </div>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormRoot, FormField]
})
export class BuildSearchForm {
  readonly available = input.required<ISearchData>()
  readonly theSearch = input.required<IBuildSearchParams>()
  readonly resetSearch = output<void>()
  readonly updateSearch = output<IBuildSearchParams>()

  readonly pageSizes = [10, 25, 50]

  /** The search being edited: starts over from the store's search, and every change goes out as a new search. */
  private readonly typedData = new TypedData()
  private readonly fieldsFromStore = computed((): SearchFields => {
    const {data, ...search} = this.theSearch()
    return {...search, dataText: this.typedData.textFor(data)}
  })
  private readonly draft = storeDraft(() => this.fieldsFromStore(), (fields) => this.report(fields))
  readonly model = this.draft.model
  readonly dataError = computed(() => this.searchForm.dataText().errors()[0]?.message)
  readonly searchForm = form(this.model, (search) => {
    jsonObjectRule(search.dataText)
    // a number typed quickly starts one search, not one per keystroke
    debounce(search.minBuildNumber, TYPING_PAUSE_MS)
    debounce(search.maxBuildNumber, TYPING_PAUSE_MS)
    // build numbers start at 1 (also sets the inputs' min attribute)
    min(search.minBuildNumber, 1)
    min(search.maxBuildNumber, 1)
  }, {
    // Enter and Reload: submitting first takes over the values still waiting for typing to pause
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
    // drop a number still waiting for typing to pause, or it would come back after the reset
    this.searchForm().reset()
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

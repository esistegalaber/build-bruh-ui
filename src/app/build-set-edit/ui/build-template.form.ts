import {ChangeDetectionStrategy, Component, computed, effect, input, output} from '@angular/core'
import {debounce, form, FormField, min} from '@angular/forms/signals'
import {EditableBuildTemplate, IProject} from '../../core'
import {storeDraft, TYPING_PAUSE_MS} from '../../ui/forms/store-draft'
import {jsonObjectRule, parseData, TypedData} from '../../ui/forms/json-data'

/**
 * What a row edits, flat: Signal Forms mark objects inside arrays to track them, and the store's
 * row holds the project with its (frozen) branches, so the form gets only these fields.
 */
interface RowFields {
  /** the branch's name, empty when none is chosen */
  branch: string
  /** empty for the latest */
  buildNumber: number | null
  /** the data filter as typed: empty, or JSON */
  data: string
}

/**
 * One project of the build set as a compact row: switch, name, and, when the project is included, its branch
 * and build number (empty: the latest), and its data filter as JSON text. An excluded project is a single muted line.
 * The row is only reported while the data filter is empty or a JSON object; `dataInvalid` says when it isn't.
 * Edits a draft of the row (see storeDraft); every change goes out as a new row, the input stays untouched.
 */
@Component({
  selector: 'bb-build-template-form',
  template: `
    @let row = template();
    <div class="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-base-300 px-5 py-3"
         [class.text-base-content/60]="!row.projectSelected" attr.data-testid="build-template-{{row.project.name}}">
      <input type="checkbox" class="toggle toggle-success toggle-sm" [checked]="row.projectSelected" (change)="projectSelection()"
             [attr.aria-label]="'Include ' + row.project.name" data-testid="project-toggle"/>
      <div class="flex min-w-0 grow basis-28 flex-wrap items-center gap-2">
        <span [class.font-semibold]="row.projectSelected">{{ row.project.name }}</span>
        @if (row.projectSelected && row.buildNumber != null) {
          <span class="badge badge-soft badge-warning badge-sm" data-testid="template-pinned">pinned</span>
        }
      </div>
      @if (row.projectSelected) {
        <select class="select select-sm w-36 grow sm:grow-0" data-testid="template-branch-select"
                [attr.aria-label]="'Branch of ' + row.project.name" [formField]="rowForm.branch">
          <option value="">Choose a branch</option>
          @for (branch of row.project.branches; track branch.id) {
            <option [value]="branch.name">{{ branch.name }}</option>
          }
        </select>
        <input class="input input-sm w-24 font-mono" type="number" placeholder="latest" data-testid="template-build-number"
               [attr.aria-label]="'Build number of ' + row.project.name + ', empty for the latest'"
               [formField]="rowForm.buildNumber">
        <div class="flex w-full flex-col gap-1">
          <textarea rows="2" class="textarea textarea-sm w-full font-mono" placeholder='Data filter (JSON), such as {"qa": "passed"}'
                    data-testid="template-data" [attr.aria-label]="'Data filter of ' + row.project.name + ' (JSON)'"
                    [formField]="rowForm.data"></textarea>
          @if (dataError(); as message) {
            <p class="text-xs text-error" role="alert" data-testid="template-data-error">{{ message }}</p>
          }
        </div>
      } @else {
        <span class="w-[25.5rem] max-w-full text-sm">Not included</span>
      }
    </div>
  `,
  imports: [FormField],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BuildTemplateForm {
  readonly template = input.required<EditableBuildTemplate>()
  readonly templateUpdated = output<EditableBuildTemplate>()
  readonly projectAdded = output<IProject>()
  readonly projectRemoved = output<IProject>()
  /** Whether the data filter is no JSON object: such a row isn't reported, and the build set can't be saved. */
  readonly dataInvalid = output<boolean>()

  private readonly typedData = new TypedData()
  private readonly fieldsFromStore = computed((): RowFields => {
    const row = this.template()
    return {branch: row.branch?.name ?? '', buildNumber: row.buildNumber, data: this.typedData.textFor(row.data)}
  })
  private readonly draft = storeDraft(() => this.fieldsFromStore(), (fields) => this.report(fields))
  readonly dataError = computed(() => this.rowForm.data().errors()[0]?.message)
  readonly rowForm = form(this.draft.model, (fields) => {
    jsonObjectRule(fields.data)
    // a build number typed quickly is verified once, not once per keystroke
    debounce(fields.buildNumber, TYPING_PAUSE_MS)
    min(fields.buildNumber, 1)
  })

  private readonly reportValidity = effect(() => this.dataInvalid.emit(this.rowForm.data().invalid()))

  projectSelection(): void {
    const row = this.template()
    if (row.projectSelected) {
      this.projectRemoved.emit(row.project)
    } else {
      this.projectAdded.emit(row.project)
    }
  }

  private report(fields: RowFields): void {
    const row = this.template()
    this.typedData.typed(fields.data, row.data)
    const parsed = parseData(fields.data)
    if (parsed.ok) {
      this.templateUpdated.emit({
        ...row,
        branch: row.project.branches.find((b) => b.name === fields.branch) ?? null,
        buildNumber: fields.buildNumber,
        data: parsed.data
      })
    }
  }
}

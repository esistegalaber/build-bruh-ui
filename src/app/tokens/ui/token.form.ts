import {ChangeDetectionStrategy, Component, computed, effect, input, output, signal} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'

/** The longest name the API takes. */
export const MAX_TOKEN_NAME_LENGTH = 100

/** What the form edits. */
interface TokenFields {
  name: string
}

/** Names a new token. Create is disabled while the request runs; the field clears once the token was created. */
@Component({
  selector: 'bb-token-form',
  template: `
    <form class="card bg-base-100 border border-base-300 shadow-sm" [formRoot]="tokenForm" aria-label="New token">
      <div class="card-body gap-2 p-5">
        <div class="flex flex-wrap items-end gap-3">
          <label class="flex grow basis-56 flex-col gap-1">
            <span class="text-sm font-medium">Name</span>
            <input class="input w-full" placeholder="e.g. Jenkins" autocomplete="off" [formField]="tokenForm.name" data-testid="token-name"/>
          </label>
          <button type="submit" class="btn btn-primary" [disabled]="creating()" data-testid="token-create">Create</button>
        </div>
        @if (tooLong()) {
          <p class="text-sm text-error" role="alert">A name has at most {{ maxLength }} characters.</p>
        }
      </div>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormRoot, FormField]
})
export class TokenForm {
  /** a create request is running */
  readonly creating = input(false)
  /** the token was created: the field clears */
  readonly created = input(false)
  /** the trimmed name of a token to create */
  readonly create = output<string>()

  readonly maxLength = MAX_TOKEN_NAME_LENGTH

  readonly fields = signal<TokenFields>({name: ''})
  readonly tokenForm = form(this.fields, {
    submission: {action: async () => this.submit()}
  })

  private readonly trimmed = computed(() => this.fields().name.trim())
  readonly tooLong = computed(() => this.trimmed().length > MAX_TOKEN_NAME_LENGTH)

  constructor() {
    effect(() => {
      if (this.created()) this.fields.set({name: ''})
    })
  }

  private submit(): void {
    const name = this.trimmed()
    if (this.creating() || name === '' || name.length > MAX_TOKEN_NAME_LENGTH) return
    this.create.emit(name)
  }
}

import {validate, SchemaPath, SchemaPathRules} from '@angular/forms/signals'

/** A JSON object as typed into a data filter field. */
export type JsonObject = Record<string, unknown>

export const DATA_FILTER_ERROR = 'Enter a JSON object, such as {"qa": "passed"}'

/**
 * What a data filter field holds: `data` is the object, or undefined for an empty field and for `{}` (no filter);
 * `ok` is false for text that isn't a plain JSON object.
 */
export function parseData(text: string): { ok: true, data: JsonObject | undefined } | { ok: false } {
  if (text.trim() === '') {
    return {ok: true, data: undefined}
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return {ok: false}
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {ok: false}
  }
  return {ok: true, data: Object.keys(parsed).length > 0 ? parsed as JsonObject : undefined}
}

/** The text a data filter field shows for stored data: indented JSON, empty for none or `{}`. */
export function dataToText(data: JsonObject | undefined): string {
  return data && Object.keys(data).length > 0 ? JSON.stringify(data, null, 2) : ''
}

/** Schema rule: the field's text must be empty or a JSON object. */
export function jsonObjectRule(path: SchemaPath<string, SchemaPathRules.Supported>): void {
  validate(path, ({value}) => parseData(value()).ok ? undefined : {kind: 'json-object', message: DATA_FILTER_ERROR})
}

const sameKey = (data: JsonObject | undefined) => JSON.stringify(data ?? {})

/**
 * Keeps what a user typed into a data filter field while the store's data still matches it, so that the store
 * answering with the parsed object doesn't reformat the text under the cursor, and text that doesn't parse
 * (nothing reaches the store for it) survives updates of other fields.
 */
export class TypedData {
  private pending: { text: string, basedOn: string } | null = null

  /** The text to show for the store's data. */
  textFor(data: JsonObject | undefined): string {
    const pending = this.pending
    if (pending) {
      const stored = sameKey(data)
      const parsed = parseData(pending.text)
      if (pending.basedOn === stored) {
        return pending.text
      }
      if (parsed.ok && sameKey(parsed.data) === stored) {
        this.pending = {text: pending.text, basedOn: stored}
        return pending.text
      }
      this.pending = null
    }
    return dataToText(data)
  }

  /** Notes the text a user typed, with the store's data at that time. */
  typed(text: string, storeData: JsonObject | undefined): void {
    this.pending = {text, basedOn: sameKey(storeData)}
  }

  /** Drops the typed text, such as after a reset. */
  forget(): void {
    this.pending = null
  }
}

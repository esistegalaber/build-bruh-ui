import {dataToText, parseData, TypedData} from './json-data'

describe('json-data', () => {
  describe('parseData', () => {
    it.each([['', undefined], ['  \n', undefined], ['{}', undefined]])('reads %j as no filter', (text, data) => {
      expect(parseData(text)).toEqual({ok: true, data})
    })

    it('reads a JSON object, with nested values', () => {
      expect(parseData('{"qa": "passed", "env": {"name": "staging"}}')).toEqual({ok: true, data: {qa: 'passed', env: {name: 'staging'}}})
    })

    it.each(['{', '[]', '[1]', '"x"', '1', 'true', 'null', 'qa'])('rejects %j', (text) => {
      expect(parseData(text)).toEqual({ok: false})
    })
  })

  describe('dataToText', () => {
    it('shows data as indented JSON, and nothing for none or {}', () => {
      expect(dataToText({qa: 'passed'})).toBe('{\n  "qa": "passed"\n}')
      expect(dataToText({})).toBe('')
      expect(dataToText(undefined)).toBe('')
    })
  })

  describe('TypedData', () => {
    it('shows the store\'s data when nothing was typed', () => {
      expect(new TypedData().textFor({a: 1})).toBe(dataToText({a: 1}))
    })

    it('keeps typed text that does not parse while the store\'s data stays the same', () => {
      const typed = new TypedData()
      typed.typed('{', {a: 1})
      expect(typed.textFor({a: 1})).toBe('{')
    })

    it('keeps the typed text once the store answers with what it parses to, so it is not reformatted', () => {
      const typed = new TypedData()
      typed.typed('{"b":2}', {a: 1})
      expect(typed.textFor({b: 2})).toBe('{"b":2}')
      expect(typed.textFor({b: 2})).toBe('{"b":2}')
    })

    it('treats {} as no data', () => {
      const typed = new TypedData()
      typed.typed('{}', {a: 1})
      expect(typed.textFor(undefined)).toBe('{}')
    })

    it('starts over from the store when its data is something else, or after forget', () => {
      const typed = new TypedData()
      typed.typed('{', {a: 1})
      expect(typed.textFor({c: 3})).toBe(dataToText({c: 3}))
      typed.typed('{', {a: 1})
      typed.forget()
      expect(typed.textFor({a: 1})).toBe(dataToText({a: 1}))
    })
  })
})

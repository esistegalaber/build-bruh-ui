import {createReducer, on} from '@ngrx/store'
import * as BuildSetActions from './build-sets.actions'
import {BuildSetsState} from "./build-sets.model";

export const INITIAL_BUILD_SETS_STATE: BuildSetsState = {
  templates: [],
  selected: null,
  buildSet: null,
  loadFailed: false
}

export const buildSetReducer = createReducer(
  INITIAL_BUILD_SETS_STATE,
  on(BuildSetActions.buildSetTemplatesLoaded, (state, {templates}) => {
    return {...state, templates}
  }),
  on(BuildSetActions.loadBuildSetOf, (state, {templateName}) => {
    return {...state, selected: templateName, buildSet: null, loadFailed: false}
  }),
  on(BuildSetActions.buildSetLoaded, (state, {buildSet}) => {
    // an answer for a set that is no longer the selected one is ignored
    return buildSet.name === state.selected ? {...state, buildSet} : state
  }),
  on(BuildSetActions.buildSetLoadFailed, (state, {templateName}) => {
    return templateName === state.selected ? {...state, buildSet: null, loadFailed: true} : state
  }),
  on(BuildSetActions.buildSetTemplateDeleted, (state, {name}) => {
    const templates = state.templates.filter((template) => template.name !== name)
    return state.selected === name
      ? {...state, templates, selected: null, buildSet: null, loadFailed: false}
      : {...state, templates}
  })
)

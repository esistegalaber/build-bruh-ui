import {createReducer, on} from '@ngrx/store'
import {IBuildSearchParams, IBuildSearchResult} from '../../core'
import {buildSearchLoaded, resetSearchParams, searchBuildsOfProject, toSearchPage, updateSearchParams} from "./builds.actions";

export const FEATURE_BUILDS = 'builds'

export interface BuildsState {
  search: IBuildSearchParams
  result: IBuildSearchResult
}

export const INITIAL_BUILD_SEARCH: BuildsState = {
  search: {
    project: '',
    branch: '',
    page: 0,
    pageSize: 10,
    sortAttribute: 'buildNumber',
    sortDirection: 'DESC',
    minBuildNumber: null,
    maxBuildNumber: null
  },
  result: {} as IBuildSearchResult
}


export const buildReducer = createReducer(
  INITIAL_BUILD_SEARCH,
  on(buildSearchLoaded, (state: BuildsState, {result}) => {
    return {...state, result}
  }),
  on(updateSearchParams, (state: BuildsState, {search}) => {
    let newSearch = {...search}
    if (state.search.project !== search.project || state.search.branch !== search.branch || state.search.pageSize !== search.pageSize) {
      newSearch.page = 0;
    }
    return {...state, search: newSearch}
  }),
  on(toSearchPage, (state: BuildsState, {page}) => {
    const newSearch = {...state.search, page: page}
    return {
      ...state,
      search: newSearch
    }
  }),
  on(resetSearchParams, (state: BuildsState) => {
    return {...state, search: INITIAL_BUILD_SEARCH.search}
  }),
  on(searchBuildsOfProject, (state: BuildsState, {project}) => {
    return {...state, search: {...state.search, project}}
  })
)

import type {components} from '@esistegalaber/build-bruh-contract/api'
import type {components as userComponents} from '@esistegalaber/build-bruh-contract/user'

// API models
// ----------
// The API DTOs come from the types of the build-bruh-api contract, the package @esistegalaber/build-bruh-contract
// (pinned in package.json). Never define them by hand here.
//
// The contract marks hardly any property as required, so the generated types are mostly optional. Until that is
// decided in the contract (see build-bruh-ui#65), the UI keeps its earlier assumptions, stated below:
// every property is present (`Present`), except the ones listed with `WithOptional`, and a few may be `null`
// (`WithNull`), because the UI sends or keeps `null` there.

type Schemas = components['schemas']

/** Every property present (deeply), and not readonly: what the UI assumed of the API's responses so far. */
type Present<T> = T extends (infer U)[]
  ? Present<U>[]
  : T extends object
    ? { -readonly [K in keyof T]-?: Present<T[K]> }
    : T

/** Properties that may be missing. */
type WithOptional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>

/** Properties the UI sets to `null`, which the contract doesn't (yet) declare as nullable. */
type WithNull<T, K extends keyof T> = Omit<T, K> & { [P in K]: T[P] | null }

export type SortDirection = Schemas['SortDirection']

export type ISearchData = Present<Schemas['ISearchData']>
export type IBuild = Present<Schemas['IBuild']>
/** `data` (the filter by a build's data) is optional: the UI sends none yet. */
export type IBuildSearchParams = WithOptional<WithNull<Present<Schemas['IBuildSearch']>, 'minBuildNumber' | 'maxBuildNumber'>, 'data'>
export type IBuildSearchResult = Present<Schemas['IBuildSearchResult']>
export type IProject = Present<Schemas['IProject']>
export type IBranch = Present<Schemas['IBranch']>
export type IBuildStats = Present<Schemas['IBuildBruhStats']>
export type IBuildTemplate = WithOptional<WithNull<Present<Schemas['IBuildTemplate']>, 'branch' | 'buildNumber'>, 'id' | 'data'>
export type IBuildSetTemplate = WithOptional<
  WithNull<Omit<Present<Schemas['IBuildSetTemplate']>, 'buildTemplates'> & { buildTemplates: IBuildTemplate[] }, 'id'>,
  'id'>
export type IBuildSet = Present<Schemas['IBuildSet']>
/** `reservation` is UI-only: the API has no reservations (yet). */
export type IServer = WithOptional<Present<Schemas['IServer']>, 'nickName' | 'description'> & { reservation?: IReservation }
export type IDeployment = Present<Schemas['IDeployment']>
export type IDeploymentSearch = WithOptional<Present<Schemas['IDeploymentSearch']>, 'data'>
export type IDeploymentSearchResult = Present<Schemas['IDeploymentSearchResult']>

/** Paging fields of every search result. */
export type IBaseSearchResult = Omit<IBuildSearchResult, 'data'>
/** Paging and sorting fields of every search request. */
export type IBaseSearchParams = Pick<IBuildSearchParams, 'pageSize' | 'page' | 'sortAttribute' | 'sortDirection'>

// UI state and view models
// ------------------------

export interface Buildz {
  projects: ProjectsState
  servers: ServersState
  stats: IBuildStats
  nav: INavState
}

export interface IBuildsState {
  search: IBuildSearchParams
  result: IBuildSearchResult
  available: ISearchData
}

export interface IPaginationParams {
  totalElements: number
  totalPages: number
  pageSize: number
  currentPage: number
  hasNext: boolean
  hasPrevious: boolean
}

export interface ProjectsState {
  includeInactiveProjects: boolean
  projects: IProject[]
}

export interface IProjectBranch {
  projectName: string
  branchName: string
  active: boolean
}

export interface IProjectsResponse {
  projects: IProject[]
  projectBranches: { [key: string]: IBranch[] }
}

export interface IProjectWithBranches {
  project: IProject
  branches: IBranch[]
}

export interface ISelectedProjectAndBranch {
  project: IProject
  branch: IBranch
}

export interface IBuildSetState {
  names: string[]
  currentBuildSetName: string
  currentTemplate: IBuildSetTemplate
  buildSet: IBuildSet
}

export interface IAlert {
  type: string
  heading: string
  message: string
}

export interface IAlertMessage {
  heading: string
  message: string
}

// Interfaces related to Server(s)
/**
 * A State interface that represents all Server related State data
 */
export interface ServersState {
  servers: IServer[]
}

// Interfaces related to Reservation(s)
/**
 * A view interface that represents a specific Server Reservation
 */
export interface IReservation {
  by: string
  note: string
}

/**
 * An event interface that contains all data needed to reserve a server
 */
export interface ICreateReservationEvent {
  serverName: string
  reservation: {
    reservedBy: string
    reservationNote: string
  }
}

export interface INavState {
  sidenav: ISideNav
}

export interface ISideNav {
  text: boolean
}

/**
 * Defines the data needed to edit a BuildSetTemplate.
 */
export interface EditableBuildSetTemplate {
  id?: number
  name: string
  projects: IProject[]
  // buildTemplates: IBuildTemplate[]
}

/**
 * Defines the data needed to edit a BuildTemplate.
 */
export interface EditableBuildTemplate {
  id?: number,
  project: IProject
  projectSelected: boolean
  branch: IBranch | null
  buildNumber: number | null
  /** the JSON filter of the template's data; none or `{}` when empty */
  data?: IBuildTemplate['data']
}

/** The signed-in user, from the user contract (@esistegalaber/build-bruh-contract/user): the API sends every property, `name` and `avatarUrl` may be `null`. */
export type IUser = Present<userComponents['schemas']['IUser']>

/** A GitHub organisation of the signed-in user, from the user contract: `avatarUrl` may be `null`. */
export type IOrganisation = Present<userComponents['schemas']['IOrganisation']>

/** A Team's token, from the user contract, without its secret: `revokedAt` is `null` while the token is active. */
export type IToken = Present<userComponents['schemas']['IToken']>

/** A token to create: the login of one of the user's organisations and a name. */
export type ICreateToken = Present<userComponents['schemas']['ICreateToken']>

/** A new token with its secret, which the API shows only once. */
export type ITokenCreated = Present<userComponents['schemas']['ITokenCreated']>

/** `unknown` until the API has answered who is signed in. */
export type SessionStatus = 'unknown' | 'signedIn' | 'signedOut'

export interface SessionState {
  status: SessionStatus
  user: IUser | null
  /** the user's organisations as the API sent them; empty without a user */
  organisations: IOrganisation[]
  /** the login of the active organisation; null without organisations */
  activeOrganisation: string | null
}

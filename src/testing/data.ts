import {IBranch, IBuild, IOrganisation, IProject, IServer, IToken, IUser} from '../app/core'

export function branch(id: number, name: string, projectId: number, active = true): IBranch {
  return {id, name, projectId, active}
}

export function project(id: number, name: string, branches: IBranch[], active = true): IProject {
  return {id, name, active, branches}
}

/** Two active projects (one with an inactive branch) and an inactive one. */
export function someProjects(): IProject[] {
  return [
    project(1, 'backend', [branch(1, 'main', 1), branch(2, 'next', 1), branch(3, 'merged-feature', 1, false)]),
    project(2, 'frontend', [branch(4, 'main', 2)]),
    project(3, 'abandoned', [branch(5, 'main', 3)], false)
  ]
}

/** A build as the API sends it; `data` is any JSON object, empty by default. */
export function build(id: number, projectName: string, branchName: string, buildNumber: number,
                      data: IBuild['data'] = {}): IBuild {
  return {id, project: projectName, branch: branchName, buildNumber, data}
}

export function someServers(): IServer[] {
  return [
    {id: 1, name: 'testserver', nickName: 'Tester', description: 'Main Testing Server'},
    {id: 2, name: 'staging', nickName: 'Company Staging', description: 'Main Staging Server'}
  ]
}

/** An organisation of the signed-in user, as the API sends it. */
export function anOrganisation(overrides: Partial<IOrganisation> = {}): IOrganisation {
  return {login: 'esistegalaber', avatarUrl: 'https://avatars.githubusercontent.com/u/1', ...overrides}
}

/** A signed-in user with every property present, as the API sends it. */
export function aUser(overrides: Partial<IUser> = {}): IUser {
  return {
    provider: 'github', login: 'octocat', name: 'The Octocat', avatarUrl: 'https://avatars.githubusercontent.com/u/583231',
    organisations: [],
    ...overrides
  }
}

/** An active token of a Team, as the API sends it (without a secret). */
export function aToken(overrides: Partial<IToken> = {}): IToken {
  return {
    id: 42, name: 'Jenkins', prefix: 'Zf3k9QpA', createdAt: '2026-12-03T12:00:00Z', createdBy: 'octocat', revokedAt: null,
    ...overrides
  }
}

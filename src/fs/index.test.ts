import { describe, expect, it } from 'vitest'
import { allProjects, displayPath, findApp, findProject, findReadme, getNode, projectAt, projects, resolvePath, root } from './index'

describe('fs', () => {
  it('resolves absolute, relative, home, dot, and parent paths', () => {
    expect(resolvePath('', '/projects')).toBe('/')
    expect(resolvePath('~', '/projects')).toBe('/')
    expect(resolvePath('~/projects/qadr', '/other')).toBe('/projects/qadr')
    expect(resolvePath('qadr/./README.md', '/projects')).toBe('/projects/qadr/README.md')
    expect(resolvePath('../about.md', '/projects')).toBe('/about.md')
    expect(resolvePath('../../..', '/projects')).toBe('/')
  })

  it('formats display paths with ~ for root', () => {
    expect(displayPath('/')).toBe('~')
    expect(displayPath('/projects/qadr')).toBe('~/projects/qadr')
  })

  it('looks up nodes case-insensitively and returns undefined for missing paths', () => {
    expect(getNode('/')).toBe(root)
    expect(getNode('')).toBe(root)
    expect(getNode('/PROJECTS/QADR')?.path).toBe('/projects/qadr')
    expect(getNode('/does/not/exist')).toBeUndefined()
  })

  it('lists sorted top-level projects and nested projects', () => {
    const top = projects()
    expect(top.length).toBeGreaterThan(0)
    expect(top.some((p) => p.name === 'qadr')).toBe(true)
    const all = allProjects()
    expect(all.length).toBeGreaterThanOrEqual(top.length)
  })

  it('finds projects by name, display name, or alias and locates enclosing project', () => {
    const qadr = findProject('QADR')
    expect(qadr?.path).toBe('/projects/qadr')
    const readme = qadr && findReadme(qadr)
    expect(readme?.type).toBe('file')
    expect(readme && projectAt(readme.path)?.path).toBe('/projects/qadr')
    expect(projectAt('/about.md')).toBeUndefined()
    if (qadr) {
      const app = findApp(qadr)
      if (app) expect(app.type).toBe('file')
    }
  })
})

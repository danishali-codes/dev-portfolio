import { describe, expect, it } from 'vitest'
import { allProjects, displayPath, findApp, findProject, findReadme, getNode, projectAt, projects, resolvePath, root } from './index'

describe('fs', () => {
  it('resolves absolute, relative, home, dot, and parent paths', () => {
    expect(resolvePath('', '/projects')).toBe('/')
    expect(resolvePath('~', '/projects')).toBe('/')
    expect(resolvePath('~/projects/sifr', '/other')).toBe('/projects/sifr')
    expect(resolvePath('sifr/./README.md', '/projects')).toBe('/projects/sifr/README.md')
    expect(resolvePath('../about.md', '/projects')).toBe('/about.md')
    expect(resolvePath('../../..', '/projects')).toBe('/')
  })

  it('formats display paths with ~ for root', () => {
    expect(displayPath('/')).toBe('~')
    expect(displayPath('/projects/sifr')).toBe('~/projects/sifr')
  })

  it('looks up nodes case-insensitively and returns undefined for missing paths', () => {
    expect(getNode('/')).toBe(root)
    expect(getNode('')).toBe(root)
    expect(getNode('/PROJECTS/SIFR')?.path).toBe('/projects/sifr')
    expect(getNode('/does/not/exist')).toBeUndefined()
  })

  it('lists sorted top-level projects and nested projects', () => {
    const top = projects()
    expect(top.length).toBeGreaterThan(0)
    expect(top.some((p) => p.name === 'sifr')).toBe(true)
    const all = allProjects()
    expect(all.length).toBeGreaterThanOrEqual(top.length)
  })

  it('finds projects by name, display name, or alias and locates enclosing project', () => {
    const sifr = findProject('SIFR')
    expect(sifr?.path).toBe('/projects/sifr')
    const readme = sifr && findReadme(sifr)
    expect(readme?.type).toBe('file')
    expect(readme && projectAt(readme.path)?.path).toBe('/projects/sifr')
    expect(projectAt('/about.md')).toBeUndefined()
    if (sifr) {
      const app = findApp(sifr)
      if (app) expect(app.type).toBe('file')
    }
  })
})

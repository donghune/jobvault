import { describe, expect, it } from 'vitest'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

// jv files: Glob 도구가 없는 실행에서 에이전트가 data 안의 파일을 찾는 길
function jvFiles(root: string, ...args: string[]) {
  return spawnSync(process.execPath, [join(import.meta.dirname, '..', 'src', 'cli', 'jv.ts'), 'files', ...args], {
    encoding: 'utf8',
    env: { ...process.env, JOBVAULT_DATA: root },
  })
}

function vault() {
  const root = mkdtempSync(join(tmpdir(), 'jv-files-'))
  mkdirSync(join(root, 'resumes', 'CV-0001'), { recursive: true })
  writeFileSync(join(root, 'resumes', 'CV-0001', 'resume.json'), '{}')
  writeFileSync(join(root, 'resumes', 'CV-0001', '이력서.pdf'.normalize('NFD')), 'pdf')
  mkdirSync(join(root, 'runs'), { recursive: true })
  writeFileSync(join(root, 'runs', 'RUN-1.json'), '{}')
  mkdirSync(join(root, '.history'), { recursive: true })
  writeFileSync(join(root, '.history', 'x.json'), '{}')
  return root
}

describe('jv files', () => {
  it('준 폴더 안의 파일을 data 기준 경로로, 이름은 완성형(NFC)으로 보여 준다', () => {
    const r = jvFiles(vault(), 'resumes')
    expect(r.status).toBe(0)
    expect(r.stdout.trim().split('\n')).toEqual(['resumes/CV-0001/resume.json', 'resumes/CV-0001/이력서.pdf'.normalize('NFC')].sort())
  })

  it('폴더를 안 주면 runs/와 .history/를 뺀다', () => {
    const r = jvFiles(vault())
    expect(r.stdout).toContain('resumes/CV-0001/resume.json')
    expect(r.stdout).not.toContain('runs/')
    expect(r.stdout).not.toContain('.history/')
  })

  it('data 밖은 보지 않는다', () => {
    const root = vault()
    expect(jvFiles(root, '..').status).toBe(1)
    expect(jvFiles(root, '/etc').status).toBe(1)
    expect(jvFiles(root, 'resumes/../../').status).toBe(1)
  })
})

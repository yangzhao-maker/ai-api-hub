import { describe, expect, it } from 'vitest'

import { analyzeText, buildStyleProfile } from '../analyzer'

describe('analyzeText', () => {
  it('flags explanatory and template-like narration with actionable reasons', () => {
    const result = analyzeText(
      '与此同时，他意识到一种前所未有的恐惧。这意味着，门后的人早已知道他的名字。'
    )

    expect(result.flaggedCount).toBe(1)
    expect(result.issues.map((issue) => issue.kind)).toContain('template')
    expect(result.issues.map((issue) => issue.kind)).toContain('explanation')
    expect(result.issues.every((issue) => issue.explanation.length > 0)).toBe(true)
  })

  it('keeps empty text at zero risk', () => {
    const result = analyzeText('')

    expect(result.score).toBe(0)
    expect(result.paragraphCount).toBe(0)
    expect(result.issues).toEqual([])
  })
})

describe('buildStyleProfile', () => {
  it('derives stable author rhythm metrics from imported samples', () => {
    const profile = buildStyleProfile([
      '“别出声。”他按住门。\n\n脚步已经到了外面。',
      '雨落下来。很轻。\n\n她没回头。',
    ])

    expect(profile.sampleCount).toBe(2)
    expect(profile.characterCount).toBeGreaterThan(20)
    expect(profile.averageSentenceLength).toBeGreaterThan(0)
    expect(profile.shortParagraphRatio).toBe(1)
  })
})

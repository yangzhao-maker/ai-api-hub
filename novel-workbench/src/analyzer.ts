export type RiskLevel = 'low' | 'medium' | 'high'

export type IssueKind =
  | 'template'
  | 'explanation'
  | 'emotion'
  | 'rhythm'
  | 'summary'
  | 'repetition'

export type TextIssue = {
  id: string
  paragraphIndex: number
  kind: IssueKind
  label: string
  severity: RiskLevel
  score: number
  evidence: string
  explanation: string
  alternatives: string[]
}

export type ParagraphAnalysis = {
  text: string
  score: number
  level: RiskLevel
  issues: TextIssue[]
}

export type AnalysisResult = {
  score: number
  wordCount: number
  paragraphCount: number
  flaggedCount: number
  paragraphs: ParagraphAnalysis[]
  issues: TextIssue[]
}

export type StyleProfile = {
  sampleCount: number
  characterCount: number
  averageSentenceLength: number
  dialogueRatio: number
  shortParagraphRatio: number
}

type PatternRule = {
  kind: IssueKind
  label: string
  pattern: RegExp
  score: number
  explanation: string
  alternatives: (match: string) => string[]
}

const patternRules: PatternRule[] = [
  {
    kind: 'template',
    label: '模板化承接',
    pattern: /(?:与此同时|不难看出|值得注意的是|毋庸置疑|不可否认的是)/g,
    score: 22,
    explanation: '这类书面连接词替作者把关系说得过满，网文叙事里容易显得像在生成一份说明。',
    alternatives: (match) => [
      `删掉“${match}”，直接落到人物动作或新信息上。`,
      '用场景变化承接，例如声音、视线或人物的一个反应。',
      '让上一句留下因果，下一句不再解释连接关系。',
    ],
  },
  {
    kind: 'explanation',
    label: '解释欲过强',
    pattern: /(?:这意味着|换句话说|也就是说|原因很简单|显而易见)/g,
    score: 20,
    explanation: '叙述者替读者归纳了已经能够推断的信息，削弱了参与感，也会形成常见的模型答题腔。',
    alternatives: () => [
      '删除归纳句，把结论藏进人物下一步选择。',
      '改成一句带情绪的对白，让人物自己暴露判断。',
      '只保留能改变局势的新信息。',
    ],
  },
  {
    kind: 'emotion',
    label: '情绪直接命名',
    pattern: /(?:他|她|众人|所有人)(?:感到|感觉到|意识到|不由得感到)(?:一阵|一种)?/g,
    score: 17,
    explanation: '直接给情绪贴标签很省力，但人物会失去具体反应；连续出现时尤其像批量生成。',
    alternatives: () => [
      '改写成身体反应、动作失误或说话停顿。',
      '让人物做一个违背平时习惯的小动作。',
      '保留情绪结果，不说情绪名称。',
    ],
  },
  {
    kind: 'summary',
    label: '结论式收束',
    pattern: /(?:这一刻|从这一刻起|这一切都|命运的齿轮|故事才刚刚开始)/g,
    score: 24,
    explanation: '宏观总结替代了真实的章末变化，语气很满，却没有留下可追读的具体问题。',
    alternatives: () => [
      '停在一个尚未完成的动作上。',
      '用新出现的人、物件或一句反常对白收尾。',
      '把“命运改变”换成角色必须立刻处理的麻烦。',
    ],
  },
  {
    kind: 'repetition',
    label: '排比结构重复',
    pattern: /(?:不是[^，。！？]{2,18}[，,]而是[^。！？]{2,28}|既[^，。！？]{2,16}[，,]又[^。！？]{2,20})/g,
    score: 15,
    explanation: '对称结构本身没有问题，但模型偏爱完整、均衡的句型；密集使用会让段落节奏过于工整。',
    alternatives: () => [
      '拆开对称结构，让后一拍更短、更突然。',
      '只保留反差更强的一半。',
      '用人物观察替代叙述者排比。',
    ],
  },
]

const punctuationPattern = /[。！？!?…]+/g
const dialoguePattern = /[“「][^”」]{1,80}[”」]/g

function splitParagraphs(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}

function getLevel(score: number): RiskLevel {
  if (score >= 58) return 'high'
  if (score >= 30) return 'medium'
  return 'low'
}

function issueId(paragraphIndex: number, kind: IssueKind, offset: number): string {
  return `${paragraphIndex}-${kind}-${offset}`
}

function normalizePunctuation(text: string): string {
  return text
    .replace(/^[，,；;：:\s]+/, '')
    .replace(/[，,]{2,}/g, '，')
    .replace(/([。！？])\1+/g, '$1')
    .trim()
}

function buildParagraphAlternatives(
  paragraph: string,
  kind: IssueKind,
  evidence: string
): string[] {
  const replacements: Record<IssueKind, string[]> = {
    template: ['', '偏在这时', '另一边'],
    explanation: ['', '看来', '原来'],
    emotion: ['', '动作忽然一顿', '指节悄然收紧'],
    summary: ['', '门外又响了一声。', '那东西动了。'],
    repetition: ['', '却', '反倒'],
    rhythm: ['', '', ''],
  }

  if (kind === 'rhythm') {
    const clauses = paragraph.split(/([，。！？])/).filter(Boolean)
    const longestIndex = clauses.reduce((best, clause, index) => {
      if (/^[，。！？]$/.test(clause)) return best
      return clause.length > (clauses[best]?.length ?? 0) ? index : best
    }, 0)
    const shortened = [...clauses]
    if (longestIndex + 1 < shortened.length && shortened[longestIndex + 1] === '，') {
      shortened[longestIndex + 1] = '。'
    }
    return [
      normalizePunctuation(shortened.join('')),
      normalizePunctuation(paragraph.replace(/，([^，。！？]{2,10})，/, '。$1，')),
      normalizePunctuation(paragraph.replace(/。([^。！？]{2,8})。/, '，$1。')),
    ].filter((value, index, values) => value && values.indexOf(value) === index)
  }

  return replacements[kind]
    .map((replacement) =>
      normalizePunctuation(paragraph.replace(evidence, replacement))
    )
    .filter((value, index, values) => value && values.indexOf(value) === index)
}

function analyzeRhythm(paragraph: string, paragraphIndex: number): TextIssue | null {
  const sentences = paragraph
    .split(punctuationPattern)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 4)

  if (sentences.length < 4) return null
  const lengths = sentences.map((sentence) => sentence.length)
  const average = lengths.reduce((sum, length) => sum + length, 0) / lengths.length
  const variance =
    lengths.reduce((sum, length) => sum + Math.pow(length - average, 2), 0) /
    lengths.length

  if (variance > 14) return null
  return {
    id: issueId(paragraphIndex, 'rhythm', 0),
    paragraphIndex,
    kind: 'rhythm',
    label: '句长过于均匀',
    severity: 'medium',
    score: 18,
    evidence: `连续 ${sentences.length} 句长度接近`,
    explanation: '每句话都以相似长度完整落地，读起来稳定却缺少呼吸变化，是常见的生成式节奏。',
    alternatives: buildParagraphAlternatives(paragraph, 'rhythm', ''),
  }
}

export function analyzeText(text: string, profile?: StyleProfile): AnalysisResult {
  const paragraphs = splitParagraphs(text)
  const paragraphResults = paragraphs.map((paragraph, paragraphIndex) => {
    const issues: TextIssue[] = []

    for (const rule of patternRules) {
      for (const match of paragraph.matchAll(rule.pattern)) {
        const evidence = match[0]
        issues.push({
          id: issueId(paragraphIndex, rule.kind, match.index ?? 0),
          paragraphIndex,
          kind: rule.kind,
          label: rule.label,
          severity: rule.score >= 22 ? 'high' : 'medium',
          score: rule.score,
          evidence,
          explanation: rule.explanation,
          alternatives: buildParagraphAlternatives(paragraph, rule.kind, evidence),
        })
      }
    }

    const rhythmIssue = analyzeRhythm(paragraph, paragraphIndex)
    if (rhythmIssue) issues.push(rhythmIssue)

    if (profile && profile.sampleCount > 0 && paragraph.length > 0) {
      const sentences = paragraph.split(punctuationPattern).filter(Boolean)
      const average = paragraph.length / Math.max(sentences.length, 1)
      if (Math.abs(average - profile.averageSentenceLength) > 14) {
        issues.push({
          id: issueId(paragraphIndex, 'rhythm', 1),
          paragraphIndex,
          kind: 'rhythm',
          label: '偏离你的句式习惯',
          severity: 'medium',
          score: 12,
          evidence: `本段平均句长 ${average.toFixed(1)} 字，你的旧稿约 ${profile.averageSentenceLength.toFixed(1)} 字`,
          explanation: '这不是通用好坏判断，而是本段与已导入真人旧稿之间出现了明显节奏偏差。',
          alternatives: buildParagraphAlternatives(paragraph, 'rhythm', ''),
        })
      }
    }

    const rawScore = issues.reduce((sum, issue) => sum + issue.score, 0)
    const score = Math.min(96, rawScore)
    return { text: paragraph, score, level: getLevel(score), issues }
  })

  const issues = paragraphResults.flatMap((paragraph) => paragraph.issues)
  const weightedScore = paragraphResults.length
    ? paragraphResults.reduce((sum, paragraph) => sum + paragraph.score, 0) /
      paragraphResults.length
    : 0

  return {
    score: Math.round(Math.min(96, weightedScore * 1.24)),
    wordCount: text.replace(/\s/g, '').length,
    paragraphCount: paragraphResults.length,
    flaggedCount: paragraphResults.filter((paragraph) => paragraph.score >= 30).length,
    paragraphs: paragraphResults,
    issues,
  }
}

export function buildStyleProfile(samples: string[]): StyleProfile {
  const combined = samples.join('\n')
  const paragraphs = splitParagraphs(combined)
  const sentences = combined
    .split(punctuationPattern)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
  const dialogueCharacters = (combined.match(dialoguePattern) ?? []).join('').length

  return {
    sampleCount: samples.length,
    characterCount: combined.replace(/\s/g, '').length,
    averageSentenceLength:
      sentences.length === 0
        ? 0
        : sentences.reduce((sum, sentence) => sum + sentence.length, 0) /
          sentences.length,
    dialogueRatio: combined.length === 0 ? 0 : dialogueCharacters / combined.length,
    shortParagraphRatio:
      paragraphs.length === 0
        ? 0
        : paragraphs.filter((paragraph) => paragraph.length <= 42).length /
          paragraphs.length,
  }
}

export function replaceEvidence(
  text: string,
  issue: TextIssue,
  replacement: string
): string {
  const paragraphs = splitParagraphs(text)
  const target = paragraphs[issue.paragraphIndex]
  if (!target) return text

  paragraphs[issue.paragraphIndex] = replacement.trim()
  return paragraphs.join('\n\n')
}

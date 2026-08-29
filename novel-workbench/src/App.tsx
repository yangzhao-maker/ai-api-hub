import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  analyzeText,
  buildStyleProfile,
  replaceEvidence,
  type RiskLevel,
  type StyleProfile,
  type TextIssue,
} from './analyzer'

type IconName =
  | 'book'
  | 'check'
  | 'chevron'
  | 'file'
  | 'folder'
  | 'leaf'
  | 'save'
  | 'search'
  | 'shield'
  | 'spark'

type WorkspaceMode = 'editor' | 'inspection'

const starterText = `雨是后半夜落下来的。

檐角滴水，一声一声，像有人在门外拿指节轻叩。陆沉醒了，却没睁眼。

与此同时，他意识到一种前所未有的不安。这意味着，今晚来到这里的人，绝不是为了借宿。

门缝下，慢慢压进来一张染血的纸。`

function Icon(props: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    book: <><path d='M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5z'/><path d='M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z'/></>,
    check: <path d='m5 12 4 4L19 6'/>,
    chevron: <path d='m9 18 6-6-6-6'/>,
    file: <><path d='M6 2h8l4 4v16H6z'/><path d='M14 2v5h5'/></>,
    folder: <path d='M3 6.5h7l2 2h9v10.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'/>,
    leaf: <><path d='M20 4C12 4 6 8 6 14c0 3 2 5 5 5 6 0 9-7 9-15Z'/><path d='M4 21c3-6 7-9 12-12'/></>,
    save: <><path d='M5 3h12l3 3v15H4V3z'/><path d='M8 3v6h8V3M8 21v-7h8v7'/></>,
    search: <><circle cx='11' cy='11' r='7'/><path d='m20 20-4-4'/></>,
    shield: <><path d='M12 3 4.5 6v5c0 5 3 8.5 7.5 10 4.5-1.5 7.5-5 7.5-10V6z'/><path d='m9 12 2 2 4-4'/></>,
    spark: <><path d='m12 3 1.4 4.6L18 9l-4.6 1.4L12 15l-1.4-4.6L6 9l4.6-1.4z'/><path d='m18 15 .8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z'/></>,
  }
  return (
    <svg
      aria-hidden='true'
      className='icon'
      fill='none'
      height={props.size ?? 18}
      viewBox='0 0 24 24'
      width={props.size ?? 18}
    >
      <g stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='1.7'>
        {paths[props.name]}
      </g>
    </svg>
  )
}

function riskLabel(level: RiskLevel, t: (key: string) => string): string {
  return t(level)
}

function ScoreRing(props: { score: number }) {
  const offset = 176 - (176 * props.score) / 100
  return (
    <div className='score-ring' aria-label={`风险分 ${props.score}`}>
      <svg viewBox='0 0 64 64'>
        <circle className='score-ring-track' cx='32' cy='32' r='28' />
        <circle
          className='score-ring-value'
          cx='32'
          cy='32'
          r='28'
          style={{ strokeDashoffset: offset }}
        />
      </svg>
      <strong>{props.score}</strong>
    </div>
  )
}

function StyleCard(props: {
  profile: StyleProfile | null
  onImport: () => void
}) {
  const { t } = useTranslation()
  return (
    <section className='style-card'>
      <div className='style-card-heading'>
        <span className='style-icon'><Icon name='leaf' size={16} /></span>
        <div>
          <strong>{t('styleProfile')}</strong>
          <small>
            {props.profile
              ? t('importedSamples', { count: props.profile.sampleCount })
              : t('noSamples')}
          </small>
        </div>
      </div>
      {props.profile && (
        <div className='style-metrics'>
          <span>{t('styleAverage', { count: props.profile.averageSentenceLength.toFixed(1) })}</span>
          <span>{t('styleDialogue', { count: Math.round(props.profile.dialogueRatio * 100) })}</span>
          <span>{t('styleShortParagraph', { count: Math.round(props.profile.shortParagraphRatio * 100) })}</span>
        </div>
      )}
      <button className='ghost-button full-width' onClick={props.onImport} type='button'>
        {t('importSamples')}
      </button>
    </section>
  )
}

export function App() {
  const { t } = useTranslation()
  const [content, setContent] = useState(() => localStorage.getItem('novel-draft') || starterText)
  const [fileName, setFileName] = useState('第一章·雨夜来客.txt')
  const [filePath, setFilePath] = useState<string | null>(null)
  const [savedContent, setSavedContent] = useState(content)
  const [mode, setMode] = useState<WorkspaceMode>('editor')
  const [profile, setProfile] = useState<StyleProfile | null>(() => {
    const stored = localStorage.getItem('novel-style-profile')
    return stored ? (JSON.parse(stored) as StyleProfile) : null
  })
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null)
  const analysis = useMemo(() => analyzeText(content, profile ?? undefined), [content, profile])
  const selectedIssue =
    analysis.issues.find((issue) => issue.id === selectedIssueId) ??
    analysis.issues[0] ??
    null
  const hasChanges = content !== savedContent

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      localStorage.setItem('novel-draft', content)
    }, 350)
    return () => window.clearTimeout(timeout)
  }, [content])

  useEffect(() => {
    if (selectedIssue && selectedIssue.id !== selectedIssueId) {
      setSelectedIssueId(selectedIssue.id)
    }
  }, [selectedIssue, selectedIssueId])

  async function openDocument() {
    const result = await window.novelDesktop?.openDocument()
    if (!result?.content) return
    setContent(result.content)
    setSavedContent(result.content)
    setFileName(result.fileName)
    setFilePath(result.filePath)
    setMode('editor')
  }

  async function saveDocument(saveAs = false) {
    const payload = { filePath, fileName, content }
    const result = saveAs || !filePath
      ? await window.novelDesktop?.saveDocumentAs(payload)
      : await window.novelDesktop?.saveDocument(payload)
    if (!result) return
    setFilePath(result.filePath)
    setFileName(result.fileName)
    setSavedContent(content)
  }

  async function importStyleSamples() {
    const samples = await window.novelDesktop?.importStyleSamples()
    if (!samples || samples.length === 0) return
    const nextProfile = buildStyleProfile(samples.map((sample) => sample.content))
    setProfile(nextProfile)
    localStorage.setItem('novel-style-profile', JSON.stringify(nextProfile))
  }

  function applyAlternative(issue: TextIssue, alternative: string) {
    const nextContent = replaceEvidence(content, issue, alternative)
    setContent(nextContent)
    setMode('editor')
  }

  function selectParagraph(issue: TextIssue) {
    setSelectedIssueId(issue.id)
  }

  return (
    <div className='app-shell'>
      <div className='window-drag-region' />
      <aside className='sidebar'>
        <header className='brand'>
          <span className='brand-mark'>砚</span>
          <div>
            <strong>{t('appName')}</strong>
            <small>{t('appSubtitle')}</small>
          </div>
        </header>

        <section className='book-block'>
          <span className='eyebrow'>{t('currentBook')}</span>
          <button className='book-selector' type='button'>
            <span className='book-cover'><Icon name='book' size={17} /></span>
            <span>{t('unnamedBook')}</span>
            <Icon name='chevron' size={15} />
          </button>
        </section>

        <nav className='chapter-nav' aria-label={t('chapters')}>
          <span className='eyebrow'>{t('chapters')}</span>
          <button className='chapter-item active' type='button'>
            <Icon name='file' size={16} />
            <span>第一章·雨夜来客</span>
            <small>{analysis.wordCount}</small>
          </button>
          <button className='chapter-item' type='button'>
            <Icon name='file' size={16} />
            <span>第二章·旧案</span>
            <small>0</small>
          </button>
        </nav>

        <div className='sidebar-spacer' />
        <StyleCard profile={profile} onImport={() => void importStyleSamples()} />
        <div className='privacy-note'><Icon name='shield' size={14} />{t('localOnly')}</div>
      </aside>

      <main className='workspace'>
        <header className='toolbar'>
          <div className='document-title'>
            <span className='eyebrow'>{t('currentChapter')}</span>
            <div>
              <h1>{fileName.replace(/\.(txt|md)$/i, '')}</h1>
              <span className={hasChanges ? 'save-state unsaved' : 'save-state'}>
                <i />{hasChanges ? t('unsaved') : t('saved')}
              </span>
            </div>
          </div>
          <div className='toolbar-actions'>
            <button className='ghost-button' onClick={() => void openDocument()} type='button'>
              <Icon name='folder' />{t('open')}
            </button>
            <button className='ghost-button' onClick={() => void saveDocument(false)} type='button'>
              <Icon name='save' />{t('save')}
            </button>
            <button className='primary-button' onClick={() => setMode('inspection')} type='button'>
              <Icon name='spark' />{t('analyze')}
            </button>
          </div>
        </header>

        <div className='content-grid'>
          <section className='editor-panel'>
            <div className='view-switcher' role='tablist'>
              <button
                aria-selected={mode === 'editor'}
                className={mode === 'editor' ? 'active' : ''}
                onClick={() => setMode('editor')}
                role='tab'
                type='button'
              >
                {t('editor')}
              </button>
              <button
                aria-selected={mode === 'inspection'}
                className={mode === 'inspection' ? 'active' : ''}
                onClick={() => setMode('inspection')}
                role='tab'
                type='button'
              >
                {t('inspection')}<span className='tab-count'>{analysis.flaggedCount}</span>
              </button>
            </div>

            {mode === 'editor' ? (
              <textarea
                aria-label={t('editor')}
                className='manuscript-editor'
                onChange={(event) => setContent(event.target.value)}
                placeholder={t('placeholder')}
                spellCheck={false}
                value={content}
              />
            ) : (
              <div className='inspection-view'>
                {analysis.paragraphs.map((paragraph, index) => (
                  <button
                    className={`paragraph-card risk-${paragraph.level}`}
                    key={`${index}-${paragraph.text.slice(0, 12)}`}
                    onClick={() => paragraph.issues[0] && selectParagraph(paragraph.issues[0])}
                    type='button'
                  >
                    <span className='paragraph-index'>{String(index + 1).padStart(2, '0')}</span>
                    <span className='paragraph-text'>{paragraph.text}</span>
                    <span className='paragraph-risk'>{riskLabel(paragraph.level, t)} · {paragraph.score}</span>
                  </button>
                ))}
              </div>
            )}

            <footer className='editor-footer'>
              <span>{analysis.wordCount.toLocaleString()} 字</span>
              <span>{analysis.paragraphCount} 段</span>
              <button onClick={() => void saveDocument(true)} type='button'>{t('saveAs')}</button>
            </footer>
          </section>

          <aside className='analysis-panel'>
            <section className='risk-summary'>
              <div>
                <span className='eyebrow'>{t('riskTitle')}</span>
                <h2>{analysis.score < 30 ? '整体自然' : analysis.score < 58 ? '存在机器感' : '需要重点修改'}</h2>
                <p>{t('riskHint')}</p>
              </div>
              <ScoreRing score={analysis.score} />
            </section>

            <div className='summary-metrics'>
              <div><strong>{analysis.flaggedCount}</strong><span>{t('flaggedParagraphs')}</span></div>
              <div><strong>{analysis.wordCount}</strong><span>{t('characters')}</span></div>
              <div><strong>{analysis.issues.length}</strong><span>{t('findings')}</span></div>
            </div>

            {selectedIssue ? (
              <section className='issue-detail'>
                <div className='issue-title-row'>
                  <span className={`risk-badge risk-${selectedIssue.severity}`}>{riskLabel(selectedIssue.severity, t)}</span>
                  <h3>{selectedIssue.label}</h3>
                </div>
                <div className='detail-block'>
                  <span className='eyebrow'>{t('evidence')}</span>
                  <blockquote>{selectedIssue.evidence}</blockquote>
                </div>
                <div className='detail-block'>
                  <span className='eyebrow'>{t('why')}</span>
                  <p>{selectedIssue.explanation}</p>
                </div>
                <div className='detail-block alternatives'>
                  <span className='eyebrow'>{t('alternatives')}</span>
                  {selectedIssue.alternatives.map((alternative, index) => (
                    <button
                      key={alternative}
                      onClick={() => applyAlternative(selectedIssue, alternative)}
                      type='button'
                    >
                      <span>{index + 1}</span>
                      <p>{alternative}</p>
                      <small>{t('apply')}</small>
                    </button>
                  ))}
                </div>
              </section>
            ) : (
              <section className='empty-detail'>
                <span><Icon name={analysis.issues.length ? 'search' : 'check'} size={22} /></span>
                <h3>{analysis.issues.length ? t('selectIssue') : t('clean')}</h3>
                <p>{analysis.issues.length ? t('selectIssueHint') : t('cleanHint')}</p>
              </section>
            )}
          </aside>
        </div>
      </main>
    </div>
  )
}

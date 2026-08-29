import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../App'

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('switches from writing to inspection and explains the selected risk', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('tab', { name: /检查视图/ }))

    expect(screen.getByText('模板化承接')).toBeVisible()
    expect(screen.getByText('为什么像 AI')).toBeVisible()
    expect(screen.getAllByText(/与此同时/).length).toBeGreaterThan(0)
  })

  it('updates the risk summary when the manuscript changes', () => {
    render(<App />)
    const editor = screen.getByRole('textbox', { name: '创作' })

    fireEvent.change(editor, { target: { value: '他推开门。门外没人。' } })

    expect(screen.getByText('暂未发现明显问题')).toBeVisible()
  })
})

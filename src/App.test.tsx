import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  afterEach(() => {
    cleanup()
  })

  it('muestra el monograma de los novios como título principal', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'L & O' })).toBeInTheDocument()
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import App from '@/App'

// A synchronous throw above the board's own boundary (here the browser refusing to open a socket to an address
// that does not parse) must still show something to the operator who mistyped it, not a blank page.

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('an unparseable ?server= in the address', () => {
  it('shows the error card instead of a blank page', () => {
    window.history.replaceState(null, '', '/?server=%5Bnot-an-address')
    render(<App />)
    expect(screen.getByTestId('error-boundary')).toBeInTheDocument()
  })
})

import { useEffect, useState } from 'react'
import type React from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { ErrorBoundary, withErrorBoundary } from '../ErrorBoundary'

/**
 * Component that throws an error for testing
 */
function ThrowingComponent({ shouldThrow = true }: { shouldThrow?: boolean }) {
  if (shouldThrow) {
    throw new Error('Test error message')
  }
  return <div data-testid="child-content">Child content</div>
}

/**
 * Component that throws with custom message
 */
function ThrowingWithMessage({ message }: { message: string }): React.ReactNode {
  throw new Error(message)
}

describe('ErrorBoundary', () => {
  // Suppress console.error during tests since we expect errors
  const originalConsoleError = console.error

  beforeEach(() => {
    console.error = vi.fn()
  })

  afterEach(() => {
    console.error = originalConsoleError
  })

  describe('normal rendering', () => {
    it('renders children when no error occurs', () => {
      render(
        <ErrorBoundary>
          <ThrowingComponent shouldThrow={false} />
        </ErrorBoundary>
      )

      expect(screen.getByTestId('child-content')).toBeInTheDocument()
      expect(screen.getByText('Child content')).toBeInTheDocument()
    })

    it('renders multiple children when no error occurs', () => {
      render(
        <ErrorBoundary>
          <div data-testid="first">First</div>
          <div data-testid="second">Second</div>
        </ErrorBoundary>
      )

      expect(screen.getByTestId('first')).toBeInTheDocument()
      expect(screen.getByTestId('second')).toBeInTheDocument()
    })
  })

  describe('error handling', () => {
    it('renders error UI when child throws', () => {
      render(
        <ErrorBoundary>
          <ThrowingComponent />
        </ErrorBoundary>
      )

      expect(screen.getByTestId('error-boundary')).toBeInTheDocument()
      expect(screen.queryByTestId('child-content')).not.toBeInTheDocument()
    })

    it('displays error message from thrown error', () => {
      render(
        <ErrorBoundary>
          <ThrowingWithMessage message="Custom error message" />
        </ErrorBoundary>
      )

      expect(screen.getByText('Custom error message')).toBeInTheDocument()
    })

    it('displays default title when no componentName provided', () => {
      render(
        <ErrorBoundary>
          <ThrowingComponent />
        </ErrorBoundary>
      )

      expect(screen.getByText('Nastala chyba')).toBeInTheDocument()
    })

    it('displays component name in title when provided', () => {
      render(
        <ErrorBoundary componentName="ResultsList">
          <ThrowingComponent />
        </ErrorBoundary>
      )

      expect(screen.getByText('Chyba v ResultsList')).toBeInTheDocument()
    })

    it('calls onError callback when error occurs', () => {
      const onError = vi.fn()

      render(
        <ErrorBoundary onError={onError}>
          <ThrowingComponent />
        </ErrorBoundary>
      )

      expect(onError).toHaveBeenCalledTimes(1)
      expect(onError).toHaveBeenCalledWith(
        expect.any(Error),
        expect.objectContaining({
          componentStack: expect.any(String),
        })
      )
    })

    it('logs error to console with component name', () => {
      render(
        <ErrorBoundary componentName="TestComponent">
          <ThrowingComponent />
        </ErrorBoundary>
      )

      expect(console.error).toHaveBeenCalledWith(
        '[ErrorBoundary: TestComponent]',
        expect.any(Error),
        expect.any(String)
      )
    })

    it('logs error to console without component name', () => {
      render(
        <ErrorBoundary>
          <ThrowingComponent />
        </ErrorBoundary>
      )

      expect(console.error).toHaveBeenCalledWith(
        '[ErrorBoundary]',
        expect.any(Error),
        expect.any(String)
      )
    })
  })

  describe('custom fallback', () => {
    it('renders custom fallback when provided', () => {
      render(
        <ErrorBoundary fallback={<div data-testid="custom-fallback">Custom fallback</div>}>
          <ThrowingComponent />
        </ErrorBoundary>
      )

      expect(screen.getByTestId('custom-fallback')).toBeInTheDocument()
      expect(screen.getByText('Custom fallback')).toBeInTheDocument()
      expect(screen.queryByTestId('error-boundary')).not.toBeInTheDocument()
    })

    it('does not show default error UI when custom fallback provided', () => {
      render(
        <ErrorBoundary fallback={<span>Fallback</span>}>
          <ThrowingComponent />
        </ErrorBoundary>
      )

      expect(screen.queryByText('Nastala chyba')).not.toBeInTheDocument()
      expect(screen.queryByTestId('error-boundary-retry')).not.toBeInTheDocument()
    })
  })

  describe('retry functionality', () => {
    it('renders retry button in default error UI', () => {
      render(
        <ErrorBoundary>
          <ThrowingComponent />
        </ErrorBoundary>
      )

      expect(screen.getByTestId('error-boundary-retry')).toBeInTheDocument()
      expect(screen.getByText('Zkusit znovu')).toBeInTheDocument()
    })

    it('resets error state when retry is clicked', () => {
      let shouldThrow = true

      function ConditionalThrow() {
        if (shouldThrow) {
          throw new Error('Error')
        }
        return <div data-testid="recovered">Recovered content</div>
      }

      const { rerender } = render(
        <ErrorBoundary>
          <ConditionalThrow />
        </ErrorBoundary>
      )

      // Error state
      expect(screen.getByTestId('error-boundary')).toBeInTheDocument()

      // Fix the error and click retry
      shouldThrow = false
      fireEvent.click(screen.getByTestId('error-boundary-retry'))

      // Re-render to reflect state change
      rerender(
        <ErrorBoundary>
          <ConditionalThrow />
        </ErrorBoundary>
      )

      // Should now show recovered content
      expect(screen.getByTestId('recovered')).toBeInTheDocument()
      expect(screen.queryByTestId('error-boundary')).not.toBeInTheDocument()
    })
  })

  describe('error boundary isolation', () => {
    it('does not affect sibling components', () => {
      render(
        <div>
          <ErrorBoundary>
            <ThrowingComponent />
          </ErrorBoundary>
          <div data-testid="sibling">Sibling content</div>
        </div>
      )

      expect(screen.getByTestId('error-boundary')).toBeInTheDocument()
      expect(screen.getByTestId('sibling')).toBeInTheDocument()
      expect(screen.getByText('Sibling content')).toBeInTheDocument()
    })

    it('isolates errors in nested boundaries', () => {
      render(
        <ErrorBoundary componentName="Outer">
          <div data-testid="outer-content">Outer works</div>
          <ErrorBoundary componentName="Inner">
            <ThrowingComponent />
          </ErrorBoundary>
        </ErrorBoundary>
      )

      expect(screen.getByTestId('outer-content')).toBeInTheDocument()
      expect(screen.getByText('Chyba v Inner')).toBeInTheDocument()
      expect(screen.queryByText('Chyba v Outer')).not.toBeInTheDocument()
    })
  })
})

describe('withErrorBoundary HOC', () => {
  const originalConsoleError = console.error

  beforeEach(() => {
    console.error = vi.fn()
  })

  afterEach(() => {
    console.error = originalConsoleError
  })

  it('wraps component with error boundary', () => {
    function MyComponent(): React.ReactNode {
      throw new Error('Test error')
    }

    const WrappedComponent = withErrorBoundary(MyComponent, 'MyComponent')
    render(<WrappedComponent />)

    expect(screen.getByText('Chyba v MyComponent')).toBeInTheDocument()
  })

  it('passes props to wrapped component', () => {
    function MyComponent({ message }: { message: string }) {
      return <div data-testid="message">{message}</div>
    }

    const WrappedComponent = withErrorBoundary(MyComponent, 'MyComponent')
    render(<WrappedComponent message="Hello" />)

    expect(screen.getByTestId('message')).toBeInTheDocument()
    expect(screen.getByText('Hello')).toBeInTheDocument()
  })

  it('sets displayName on wrapped component', () => {
    function MyComponent() {
      return <div>Content</div>
    }
    MyComponent.displayName = 'MyComponent'

    const WrappedComponent = withErrorBoundary(MyComponent, 'MyComponent')

    expect(WrappedComponent.displayName).toBe('WithErrorBoundary(MyComponent)')
  })

  it('uses component name for displayName when no displayName', () => {
    function SomeComponent() {
      return <div>Content</div>
    }

    const WrappedComponent = withErrorBoundary(SomeComponent)

    expect(WrappedComponent.displayName).toBe('WithErrorBoundary(SomeComponent)')
  })

  it('catches errors from wrapped component', () => {
    function UnstableComponent({ fail }: { fail: boolean }) {
      if (fail) {
        throw new Error('Component failed')
      }
      return <div data-testid="stable">Stable</div>
    }

    const SafeComponent = withErrorBoundary(UnstableComponent, 'UnstableComponent')

    // First render without error
    const { rerender } = render(<SafeComponent fail={false} />)
    expect(screen.getByTestId('stable')).toBeInTheDocument()

    // Trigger error
    rerender(<SafeComponent fail={true} />)
    expect(screen.getByText('Chyba v UnstableComponent')).toBeInTheDocument()
  })
})

// The board runs unattended, so an error caught by the boundary ends by itself.
describe('ErrorBoundary: recovers without a person', () => {
  let renders = 0
  let broken = true
  function Flaky() {
    renders++
    if (broken) throw new Error('flaky')
    return <div data-testid="child-content">ok</div>
  }
  const originalConsoleError = console.error

  beforeEach(() => {
    vi.useFakeTimers()
    console.error = vi.fn()
    renders = 0
    broken = true
  })
  afterEach(() => {
    vi.useRealTimers()
    console.error = originalConsoleError
  })

  it('renders the children again after a pause, with no click', () => {
    render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>
    )
    expect(screen.getByTestId('error-boundary')).toBeInTheDocument()
    broken = false // what threw is fine again
    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    expect(screen.getByTestId('child-content')).toBeInTheDocument()
  })

  it('waits longer after each failed attempt, so a component that keeps throwing does not flash in a loop', () => {
    render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>
    )
    const attempts: number[] = []
    let last = renders
    for (let second = 1; second <= 120; second++) {
      act(() => {
        vi.advanceTimersByTime(1_000)
      })
      if (renders !== last) {
        attempts.push(second)
        last = renders
      }
    }
    expect(attempts.length).toBeGreaterThanOrEqual(3)
    const gaps = attempts.slice(1).map((at, i) => at - attempts[i])
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeGreaterThanOrEqual(gaps[i - 1])
    expect(gaps[gaps.length - 1]).toBeGreaterThan(gaps[0])
    expect(attempts[0]).toBeGreaterThanOrEqual(2) // not at once
  })

  it('starts again at the first pause when a throw comes after a long quiet time', () => {
    let poke = () => {}
    function Pokable() {
      const [, setN] = useState(0)
      useEffect(() => {
        poke = () => setN((n) => n + 1)
      }, [])
      if (broken) throw new Error('flaky')
      return <div data-testid="child-content">ok</div>
    }
    render(
      <ErrorBoundary>
        <Pokable />
      </ErrorBoundary>
    )
    // three failures in a row: the pauses grow to 5 s, 10 s, 20 s
    act(() => {
      vi.advanceTimersByTime(5_000 + 10_000)
    })
    broken = false
    act(() => {
      vi.advanceTimersByTime(20_000)
    })
    expect(screen.getByTestId('child-content')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(10 * 60_000) // the board renders quietly
    })
    broken = true
    act(() => poke()) // a later, unrelated throw
    expect(screen.getByTestId('error-boundary')).toBeInTheDocument()
    broken = false
    act(() => {
      vi.advanceTimersByTime(5_000)
    })
    expect(screen.getByTestId('child-content')).toBeInTheDocument()
  })

  it('stops retrying when it is unmounted', () => {
    const { unmount } = render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>
    )
    unmount()
    const before = renders
    act(() => {
      vi.advanceTimersByTime(600_000)
    })
    expect(renders).toBe(before)
  })
})

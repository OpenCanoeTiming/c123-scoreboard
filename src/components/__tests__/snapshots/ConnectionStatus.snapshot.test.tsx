import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { ConnectionStatus } from '../../ConnectionStatus/ConnectionStatus'

describe('ConnectionStatus snapshots', () => {
  describe('connection states', () => {
    it('should match snapshot - connecting', () => {
      const { container } = render(
        <ConnectionStatus connection="connecting" />
      )
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - connected waiting for data', () => {
      const { container } = render(
        <ConnectionStatus connection="connecting" />
      )
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - connected with data', () => {
      const { container } = render(
        <ConnectionStatus connection="live" />
      )
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - reconnecting', () => {
      const { container } = render(
        <ConnectionStatus connection="reconnecting" />
      )
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - disconnected', () => {
      const { container } = render(
        <ConnectionStatus connection="disconnected" />
      )
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - error', () => {
      const { container } = render(
        <ConnectionStatus connection="error" />
      )
      expect(container).toMatchSnapshot()
    })
  })
})

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TopBar } from '../EventInfo/TopBar'
import { Title } from '../EventInfo/Title'
import { Footer } from '../Footer/Footer'

// An organiser with no logo for a place must be able to leave it empty: null means nothing is drawn.
describe('places left empty', () => {
  it('TopBar draws no image for a place set to nothing, and the default graphic when not set', () => {
    const { container, rerender } = render(<TopBar logoUrl={null} partnerLogoUrl={null} />)
    expect(container.querySelectorAll('img')).toHaveLength(0)

    rerender(<TopBar />)
    const srcs = [...container.querySelectorAll('img')].map((i) => i.getAttribute('src'))
    expect(srcs).toEqual(['assets/default-logo.svg', 'assets/default-partner.svg'])
  })

  it('Footer renders nothing for a place set to nothing, so the strip can be dropped', () => {
    const { container } = render(<Footer imageUrl={null} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('Title tells the stylesheet which places are taken', () => {
    const view = { event: 'Spring', category: 'K1M', run: null } as never
    render(<Title title={view} hasLogo={false} hasPartner={false} />)
    const el = screen.getByTestId('title')
    expect(el.getAttribute('data-has-logo')).toBe('false')
    expect(el.getAttribute('data-has-partner')).toBe('false')
  })

  it('Title defaults to both places taken', () => {
    const view = { event: 'Spring', category: 'K1M', run: null } as never
    render(<Title title={view} />)
    const el = screen.getByTestId('title')
    expect(el.getAttribute('data-has-logo')).toBe('true')
    expect(el.getAttribute('data-has-partner')).toBe('true')
  })
})

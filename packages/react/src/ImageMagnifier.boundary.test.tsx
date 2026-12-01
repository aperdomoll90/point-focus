import React from 'react'
import { render } from '@testing-library/react'

jest.mock('./components/ZoomImage', () => {
  const Broken = React.forwardRef(() => {
    throw new Error('render failure')
  })
  return { __esModule: true, default: Broken }
})

import ImageMagnifier from './index'

describe('ImageMagnifier error boundary', () => {
  it('shows the fallback image when the zoom layer crashes', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    const { container } = render(<ImageMagnifier src='/base.jpg' alt='A boat' zoomPreload />)
    expect(container.querySelector('.c-fp-fallback-image')).toBeInTheDocument()
  })

  it('shows a custom fallback when given one', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    const { getByText } = render(<ImageMagnifier src='/base.jpg' alt='A boat' zoomPreload errorPlaceholder={<p>Zoom unavailable</p>} />)
    expect(getByText('Zoom unavailable')).toBeInTheDocument()
  })
})

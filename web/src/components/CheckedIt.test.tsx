import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CheckedIt } from './CheckedIt'

describe('CheckedIt', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('saves a check on the phone, shows it, and can undo it', async () => {
    render(<CheckedIt fieldId="LWK-1" light="red" lang="en" today={() => '2026-05-04'} />)
    await userEvent.click(screen.getByRole('button', { name: /problem seen/i }))
    expect(screen.getByRole('status')).toHaveTextContent('You checked it on 4 May: problem seen')
    expect(screen.getByTestId('checked-it')).toHaveTextContent('agreed with the traffic light 1 of 1 times')
    expect(JSON.parse(localStorage.getItem('cropews.checks.v1')!)['LWK-1']).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByRole('button', { name: /looks fine/i })).toBeVisible()
  })

  it('speaks German', () => {
    render(<CheckedIt fieldId="LWK-1" light={null} lang="de" />)
    expect(screen.getByRole('button', { name: /sieht gut aus/i })).toBeVisible()
    expect(screen.getByTestId('checked-it')).toHaveTextContent('Nichts wird gesendet')
  })
})

it('keeps existing notes until edited and resets the draft when fields change', async () => {
  localStorage.setItem('cropews.checks.v1', JSON.stringify({
    a: [{ date: '2026-11-29', ok: true, light: null, note: 'Keep this' }],
    b: [{ date: '2026-11-29', ok: true, light: null, note: 'Other field' }],
  }))
  const view = render(<CheckedIt fieldId="a" light={null} lang="en" />)
  expect(screen.getByRole('button', { name: 'Save note' })).toBeDisabled()
  expect(screen.getByLabelText('Your note about this field')).toHaveValue('Keep this')
  await userEvent.clear(screen.getByLabelText('Your note about this field'))
  await userEvent.type(screen.getByLabelText('Your note about this field'), 'Edited')
  view.rerender(<CheckedIt fieldId="b" light={null} lang="en" />)
  expect(screen.getByLabelText('Your note about this field')).toHaveValue('Other field')
  expect(screen.getByRole('button', { name: 'Save note' })).toBeDisabled()
  view.unmount()
  localStorage.clear()
})

it('shows an error and keeps the previous state after a failed save', async () => {
  const store = { getItem: () => null, setItem: () => { throw Error('QuotaExceededError') } }
  const view = render(<CheckedIt fieldId="f" light={null} lang="en" store={store} />)
  await userEvent.click(screen.getByRole('button', { name: /looks fine/i }))
  expect(screen.getByRole('alert')).toHaveTextContent('Could not save')
  expect(screen.getByRole('button', { name: /looks fine/i })).toBeVisible()
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  view.unmount()
})

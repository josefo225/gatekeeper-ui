import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RolesField } from './RolesField.tsx'

/** The field inside a form, as the pages use it; returns what the form would send. */
function renderField(initialRoles: string[] = ['USER', 'OWNER']) {
  const onSubmit = vi.fn<(roles: string) => void>()
  render(
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(String(new FormData(event.currentTarget).get('roles')))
      }}
    >
      <label htmlFor="roles">Roles in My Budget</label>
      <RolesField
        id="roles"
        initialRoles={initialRoles}
        title="Roles in My Budget"
        editLabel="Edit roles in My Budget"
      />
      <button type="submit">Save roles</button>
    </form>,
  )
  return onSubmit
}

const field = () => screen.getByRole('textbox', { name: 'Roles in My Budget' })
const dialog = () => within(screen.getByRole('dialog', { name: 'Roles in My Budget' }))

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Edit roles in My Budget' }))
}

describe('RolesField', () => {
  it('shows the roles on one read-only line', async () => {
    const user = userEvent.setup()
    renderField()

    expect(field()).toHaveValue('USER, OWNER')
    expect(field()).toHaveAttribute('readonly')
    await user.type(field(), 'X')
    expect(field()).toHaveValue('USER, OWNER')
  })

  it('adds and removes roles one by one, and Save puts them in the field', async () => {
    const user = userEvent.setup()
    const onSubmit = renderField()

    await openDialog(user)
    expect(
      dialog()
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['USERRemove', 'OWNERRemove'])
    await user.click(dialog().getByRole('button', { name: 'Remove OWNER' }))
    await user.type(dialog().getByRole('textbox', { name: 'New role' }), ' EDITOR ')
    await user.click(dialog().getByRole('button', { name: 'Add' }))
    // Enter adds too, without submitting the form around the dialog.
    await user.type(dialog().getByRole('textbox', { name: 'New role' }), 'VIEWER{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()
    await user.click(dialog().getByRole('button', { name: 'Save' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(field()).toHaveValue('USER, EDITOR, VIEWER')
    await user.click(screen.getByRole('button', { name: 'Save roles' }))
    expect(onSubmit).toHaveBeenCalledWith('USER, EDITOR, VIEWER')
  })

  it('leaves the field as it was when cancelled', async () => {
    const user = userEvent.setup()
    renderField()

    await openDialog(user)
    await user.click(dialog().getByRole('button', { name: 'Remove USER' }))
    await user.click(dialog().getByRole('button', { name: 'Cancel' }))

    expect(field()).toHaveValue('USER, OWNER')
    await openDialog(user)
    expect(dialog().getByText('USER')).toBeInTheDocument()
  })

  it("doesn't add an empty role or one already in the list", async () => {
    const user = userEvent.setup()
    renderField()
    await openDialog(user)
    const add = dialog().getByRole('button', { name: 'Add' })
    expect(add).toBeDisabled()

    await user.type(dialog().getByRole('textbox', { name: 'New role' }), 'USER')

    expect(add).toBeDisabled()
    expect(dialog().getByText('USER is already in the list.')).toBeInTheDocument()
  })

  it('limits a role to 50 characters and the list to 20 roles', async () => {
    const user = userEvent.setup()
    renderField(Array.from({ length: 20 }, (_, index) => `ROLE${index}`))
    await openDialog(user)

    expect(dialog().getByRole('textbox', { name: 'New role' })).toHaveAttribute('maxLength', '50')
    expect(dialog().getByRole('textbox', { name: 'New role' })).toBeDisabled()
    expect(dialog().getByText('At most 20 roles.')).toBeInTheDocument()
  })

  it("can't be saved without roles (the API needs at least one)", async () => {
    const user = userEvent.setup()
    renderField(['USER'])
    await openDialog(user)

    await user.click(dialog().getByRole('button', { name: 'Remove USER' }))

    expect(dialog().getByText('Add at least one role to save.')).toBeInTheDocument()
    expect(dialog().getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('with onSave, sends the roles when the dialog is saved, and can be disabled while sending', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn<(roles: string[]) => void>()
    const { rerender } = render(
      <RolesField id="r" initialRoles={['USER']} title="Roles" editLabel="Edit roles" onSave={onSave} />,
    )

    await user.click(screen.getByRole('button', { name: 'Edit roles' }))
    await user.type(
      within(screen.getByRole('dialog')).getByRole('textbox', { name: 'New role' }),
      'OWNER{Enter}',
    )
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save' }))

    expect(onSave).toHaveBeenCalledWith(['USER', 'OWNER'])
    expect(screen.getByRole('textbox')).toHaveValue('USER, OWNER')
    rerender(
      <RolesField
        id="r"
        initialRoles={['USER']}
        title="Roles"
        editLabel="Edit roles"
        onSave={onSave}
        disabled
      />,
    )
    expect(screen.getByRole('button', { name: 'Edit roles' })).toBeDisabled()
  })
})

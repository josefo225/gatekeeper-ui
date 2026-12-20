import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { t } from '../i18n/t.ts'
import styles from './RolesField.module.css'
import { Icon } from '../components/Icon.tsx'

/** The API's limits: 1–20 roles, each 1–50 characters (it checks them too). */
const MAX_ROLES = 20
const MAX_ROLE_LENGTH = 50

type RolesFieldProps = {
  /** The read-only field's id, for its <label>. */
  id: string
  /** The roles when the form opens; the parent renews the field (with a key) to start again. */
  initialRoles: string[]
  /** The dialog's heading, e.g. "Roles in My Budget". */
  title: string
  /** The button's accessible name, e.g. "Edit roles in My Budget". */
  editLabel: string
  invalid?: boolean
  describedBy?: string
  /**
   * Called with the roles when the dialog is saved, to send them at once (the access rows).
   * Without it, saving only fills the field and the form's own button sends it (granting).
   */
  onSave?: (roles: string[]) => void
  /** While the roles are being sent: the dialog can't be opened. */
  disabled?: boolean
}

/**
 * The roles as one read-only line ("USER, OWNER") sent with the form as `roles`, edited in a
 * dialog one role at a time. Saving the dialog fills the field, and sends it with onSave.
 */
export function RolesField({
  id,
  initialRoles,
  title,
  editLabel,
  invalid,
  describedBy,
  onSave,
  disabled,
}: RolesFieldProps) {
  const [roles, setRoles] = useState(initialRoles)
  const [draft, setDraft] = useState<string[]>([])
  const [newRole, setNewRole] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const newRoleId = useId()

  const candidate = newRole.trim()
  const duplicate = draft.includes(candidate)
  const full = draft.length >= MAX_ROLES
  const canAdd = candidate !== '' && !duplicate && !full

  function openDialog() {
    setDraft(roles)
    setNewRole('')
    dialogRef.current?.showModal()
  }

  function addRole() {
    if (canAdd) {
      setDraft([...draft, candidate])
      setNewRole('')
    }
  }

  function handleNewRoleKey(event: KeyboardEvent<HTMLInputElement>) {
    // Enter adds the role instead of submitting the form around the dialog.
    if (event.key === 'Enter') {
      event.preventDefault()
      addRole()
    }
  }

  function save() {
    // The field shows what was sent: after a refusal the admin can fix it from there.
    setRoles(draft)
    dialogRef.current?.close()
    onSave?.(draft)
  }

  return (
    <>
      <input
        id={id}
        name="roles"
        readOnly
        value={roles.join(', ')}
        className={styles.field}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
      />
      <button type="button" aria-label={editLabel} onClick={openDialog} disabled={disabled}>
        <Icon name="edit" />
        {t('roles.edit')}
      </button>
      <dialog ref={dialogRef} aria-labelledby={titleId} className={styles.dialog}>
        <h2 id={titleId}>{title}</h2>
        {draft.length === 0 ? (
          <p className={styles.hint}>{t('roles.none')}</p>
        ) : (
          <ul className={styles.roles}>
            {draft.map((role) => (
              <li key={role}>
                <span>{role}</span>
                <button
                  type="button"
                  aria-label={t('roles.remove.label', { role })}
                  onClick={() => setDraft(draft.filter((other) => other !== role))}
                >
                  {t('roles.remove')}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className={styles.add}>
          <label htmlFor={newRoleId}>{t('roles.new')}</label>
          <input
            id={newRoleId}
            value={newRole}
            maxLength={MAX_ROLE_LENGTH}
            disabled={full}
            onChange={(event) => setNewRole(event.target.value)}
            onKeyDown={handleNewRoleKey}
          />
          <button type="button" onClick={addRole} disabled={!canAdd}>
            {t('roles.add')}
          </button>
        </div>
        {candidate !== '' && duplicate && (
          <p className={styles.hint}>{t('roles.duplicate', { role: candidate })}</p>
        )}
        {full && <p className={styles.hint}>{t('roles.max', { max: MAX_ROLES })}</p>}
        {draft.length === 0 && <p className={styles.hint}>{t('roles.empty')}</p>}
        <div className={styles.actions}>
          <button type="button" onClick={() => dialogRef.current?.close()}>
            {t('dialog.cancel')}
          </button>
          <button type="button" onClick={save} disabled={draft.length === 0}>
            {t('roles.save')}
          </button>
        </div>
      </dialog>
    </>
  )
}

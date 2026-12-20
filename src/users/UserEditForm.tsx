import { useState, type FormEvent } from 'react'
import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { t } from '../i18n/t.ts'
import type { User } from './types.ts'
import type { userAction } from './userAction.ts'
import { UserFields } from './UserFields.tsx'
import page from '../components/Page.module.css'
import { Icon } from '../components/Icon.tsx'

type UserEditFormProps = {
  user: User
}

/** Changes the user's email and name, sending the version the page loaded. */
export function UserEditForm({ user }: UserEditFormProps) {
  // Keyed: the result stays when the form is renewed after the reload.
  const fetcher = useFetcher<typeof userAction>({ key: `edit-${user.id}` })
  // The version whose values the admin changed: a new version (the form starts again) has none.
  const [changedVersion, setChangedVersion] = useState<number | null>(null)
  const changed = changedVersion === user.version
  const result = fetcher.data
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}

  // Save is only useful once a value differs from the saved one.
  function handleChange(event: FormEvent<HTMLFormElement>) {
    const form = new FormData(event.currentTarget)
    const differs = form.get('email') !== user.email || form.get('name') !== user.name
    setChangedVersion(differs ? user.version : null)
  }

  return (
    <section aria-labelledby={`${user.id}-edit`} className={page.card}>
      <h2 id={`${user.id}-edit`}>
        <Icon name="edit" />
        {t('edit.title')}
      </h2>
      <p className={page.hint}>{t('edit.hint')}</p>
      {/* A new version (saved here or elsewhere) shows the user's values as they are now. */}
      <fetcher.Form method="post" key={user.version} onChange={handleChange} className={page.inlineForm}>
        <input type="hidden" name="intent" value="edit" />
        <input type="hidden" name="version" value={user.version} />
        <UserFields errors={errors} initial={user} />
        <button type="submit" disabled={!changed || fetcher.state !== 'idle'}>
          <Icon name="save" />
          {t('edit.submit')}
        </button>
      </fetcher.Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && <output className={page.saved}>{t('edit.saved')}</output>}
    </section>
  )
}

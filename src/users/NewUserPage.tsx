import { useId, useState, type FormEvent } from 'react'
import { useActionData, useNavigation, useSubmit } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import type { newUserAction } from './newUserAction.ts'
import { takeTemporaryPassword } from './temporaryPassword.ts'
import { TemporaryPasswordFields } from './TemporaryPasswordFields.tsx'
import { UserFields } from './UserFields.tsx'
import page from '../components/Page.module.css'
import { Icon } from '../components/Icon.tsx'

/**
 * Creates a user with a temporary password. Only the password fields are cleared after
 * sending: the email and name stay, to fix them after an error.
 */
export function NewUserPage() {
  const actionData = useActionData<typeof newUserAction>()
  const navigation = useNavigation()
  const submit = useSubmit()
  const [mismatch, setMismatch] = useState(false)
  const hintId = useId()
  // A mismatch is a new attempt: the last send's result no longer applies.
  const result = mismatch ? undefined : actionData
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const temporaryPassword = takeTemporaryPassword(event.currentTarget)
    setMismatch(temporaryPassword === null)
    if (temporaryPassword !== null) {
      submit(
        { email: String(data.get('email') ?? ''), name: String(data.get('name') ?? ''), temporaryPassword },
        { method: 'post' },
      )
    }
  }

  return (
    <>
      <title>{pageTitle(t('newUser.title'), t('users.title'))}</title>
      <BackLink to="/users" label={t('users.back')} />
      <h1>{t('newUser.title')}</h1>
      <p id={hintId} className={page.hint}>
        {t('newUser.hint')}
      </p>
      <form onSubmit={handleSubmit} className={page.stackedForm}>
        <UserFields errors={errors} />
        <TemporaryPasswordFields mismatch={mismatch} error={errors.temporaryPassword} hintId={hintId} />
        <div>
          <button type="submit" disabled={navigation.state !== 'idle'}>
            <Icon name="plus" />
            {t('newUser.submit')}
          </button>
        </div>
      </form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </>
  )
}

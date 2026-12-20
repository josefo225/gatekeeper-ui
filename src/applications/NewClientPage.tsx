import { useId } from 'react'
import { Form, useActionData, useLoaderData, useNavigation } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { FieldError } from '../components/FieldError.tsx'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import page from '../components/Page.module.css'
import { ClientFields } from './ClientFields.tsx'
import type { newClientAction } from './newClientAction.ts'
import type { newClientLoader } from './newClientLoader.ts'
import { Icon } from '../components/Icon.tsx'

/** Registers a client of the application: its id (fixed from then on), name, URIs and scopes. */
export function NewClientPage() {
  const application = useLoaderData<typeof newClientLoader>()
  const result = useActionData<typeof newClientAction>()
  const navigation = useNavigation()
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const ids = { clientId: useId(), clientIdHint: useId(), clientIdError: useId() }

  return (
    <>
      <title>{pageTitle(t('newClient.title'), application.name, t('applications.title'))}</title>
      <BackLink
        to={`/applications/${encodeURIComponent(application.code)}`}
        label={t('client.backTo', { name: application.name })}
      />
      <h1>{t('newClient.titleFor', { name: application.name })}</h1>
      {/* Opened directly while closed: the API would refuse (application.inactive). */}
      {!application.active && <p className={page.hint}>{t('clients.closed')}</p>}
      <Form method="post" className={page.stackedForm}>
        <div className={page.field}>
          <label htmlFor={ids.clientId}>{t('client.clientId')}</label>
          <input
            id={ids.clientId}
            name="clientId"
            autoComplete="off"
            required
            pattern="[a-z0-9][a-z0-9\-]{1,99}"
            maxLength={100}
            aria-invalid={errors.clientId ? true : undefined}
            aria-describedby={errors.clientId ? `${ids.clientIdHint} ${ids.clientIdError}` : ids.clientIdHint}
          />
          <p id={ids.clientIdHint} className={page.hint}>
            {t('newClient.clientIdHint')}
          </p>
          <FieldError id={ids.clientIdError} error={errors.clientId} />
        </div>
        <ClientFields errors={errors} />
        <div>
          <button type="submit" disabled={navigation.state !== 'idle'}>
            <Icon name="plus" />
            {t('newClient.submit')}
          </button>
        </div>
      </Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </>
  )
}

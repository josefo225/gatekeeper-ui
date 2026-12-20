import { useId } from 'react'
import { Form, useActionData, useNavigation } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { FieldError } from '../components/FieldError.tsx'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { ApplicationNameField } from './ApplicationNameField.tsx'
import page from '../components/Page.module.css'
import type { newApplicationAction } from './newApplicationAction.ts'
import { Icon } from '../components/Icon.tsx'

/** Creates an application: its code (fixed from then on) and name. */
export function NewApplicationPage() {
  const result = useActionData<typeof newApplicationAction>()
  const navigation = useNavigation()
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const ids = { code: useId(), codeHint: useId(), codeError: useId() }

  return (
    <>
      <title>{pageTitle(t('newApplication.title'), t('applications.title'))}</title>
      <BackLink to="/applications" label={t('applications.back')} />
      <h1>{t('newApplication.title')}</h1>
      <Form method="post" className={page.stackedForm}>
        <div className={page.field}>
          <label htmlFor={ids.code}>{t('application.code')}</label>
          <input
            id={ids.code}
            name="code"
            autoComplete="off"
            required
            pattern="[a-z][a-z0-9\-]{1,49}"
            maxLength={50}
            aria-invalid={errors.code ? true : undefined}
            aria-describedby={errors.code ? `${ids.codeHint} ${ids.codeError}` : ids.codeHint}
          />
          <p id={ids.codeHint} className={page.hint}>
            {t('newApplication.codeHint')}
          </p>
          <FieldError id={ids.codeError} error={errors.code} />
        </div>
        <ApplicationNameField error={errors.name} />
        <div>
          <button type="submit" disabled={navigation.state !== 'idle'}>
            <Icon name="plus" />
            {t('newApplication.submit')}
          </button>
        </div>
      </Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </>
  )
}

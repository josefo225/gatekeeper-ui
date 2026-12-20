import { useState, type FormEvent } from 'react'
import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { t } from '../i18n/t.ts'
import type { applicationAction } from './applicationAction.ts'
import { ApplicationNameField } from './ApplicationNameField.tsx'
import page from '../components/Page.module.css'
import { Icon } from '../components/Icon.tsx'
import type { Application } from './types.ts'

type ApplicationRenameFormProps = {
  application: Application
}

/** Renames the application (the code never changes), sending the version the page loaded. */
export function ApplicationRenameForm({ application }: ApplicationRenameFormProps) {
  // Keyed: the result stays when the form is renewed after the reload.
  const fetcher = useFetcher<typeof applicationAction>({ key: `rename-${application.code}` })
  // The version whose name the admin changed: a new version (the form starts again) has none.
  const [changedVersion, setChangedVersion] = useState<number | null>(null)
  const changed = changedVersion === application.version
  const result = fetcher.data

  // Save is only useful once the name differs from the saved one.
  function handleChange(event: FormEvent<HTMLFormElement>) {
    const differs = new FormData(event.currentTarget).get('name') !== application.name
    setChangedVersion(differs ? application.version : null)
  }

  return (
    <section aria-labelledby={`${application.code}-rename`} className={page.card}>
      <h2 id={`${application.code}-rename`}>
        <Icon name="edit" />
        {t('application.rename.title')}
      </h2>
      {/* A new version (saved here or elsewhere) shows the name as it is now. */}
      <fetcher.Form
        method="post"
        key={application.version}
        onChange={handleChange}
        className={page.inlineForm}
      >
        <input type="hidden" name="intent" value="rename" />
        <input type="hidden" name="version" value={application.version} />
        <ApplicationNameField
          error={result?.status === 'error' ? result.error.fieldErrors.name : undefined}
          initialName={application.name}
        />
        <button type="submit" disabled={!changed || fetcher.state !== 'idle'}>
          <Icon name="save" />
          {t('application.rename.submit')}
        </button>
      </fetcher.Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && <output className={page.saved}>{t('application.rename.saved')}</output>}
    </section>
  )
}

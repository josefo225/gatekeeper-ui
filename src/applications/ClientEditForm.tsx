import { useState, type FormEvent } from 'react'
import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { t } from '../i18n/t.ts'
import type { clientAction } from './clientAction.ts'
import { clientBody, sameClientBody } from './clientForm.ts'
import { ClientFields } from './ClientFields.tsx'
import page from '../components/Page.module.css'
import { Icon } from '../components/Icon.tsx'
import type { Client } from './types.ts'

type ClientEditFormProps = {
  client: Client
}

/** Replaces the client's name, URIs and scopes (no version: the last change wins). */
export function ClientEditForm({ client }: ClientEditFormProps) {
  // Keyed: the result stays when the form is renewed after the reload.
  const fetcher = useFetcher<typeof clientAction>({ key: `client-${client.clientId}` })
  // The saved values, as a key: new saved values (here or elsewhere) renew the form.
  const savedKey = JSON.stringify(client)
  // The saved values the admin changed: new saved values (the form starts again) have none.
  const [changedFrom, setChangedFrom] = useState<string | null>(null)
  const changed = changedFrom === savedKey
  const result = fetcher.data
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}

  // Save is only useful once a value differs from the saved one.
  function handleChange(event: FormEvent<HTMLFormElement>) {
    const differs = !sameClientBody(clientBody(new FormData(event.currentTarget)), client)
    setChangedFrom(differs ? savedKey : null)
  }

  return (
    <section aria-labelledby={`${client.clientId}-edit`} className={page.card}>
      <h2 id={`${client.clientId}-edit`}>
        <Icon name="edit" />
        {t('client.edit.title')}
      </h2>
      <p className={page.hint}>{t('client.edit.hint')}</p>
      <fetcher.Form method="post" key={savedKey} onChange={handleChange} className={page.stackedForm}>
        <input type="hidden" name="intent" value="save" />
        <ClientFields errors={errors} initial={client} />
        <div>
          <button type="submit" disabled={!changed || fetcher.state !== 'idle'}>
            <Icon name="save" />
            {t('client.edit.submit')}
          </button>
        </div>
      </fetcher.Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && <output className={page.saved}>{t('client.edit.saved')}</output>}
    </section>
  )
}

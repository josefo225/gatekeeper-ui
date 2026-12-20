import { useFetcher } from 'react-router'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { t } from '../i18n/t.ts'
import type { applicationAction } from './applicationAction.ts'
import page from '../components/Page.module.css'
import { Icon } from '../components/Icon.tsx'
import type { Application } from './types.ts'

/** The application that is gatekeeper itself: the API refuses to close it. */
const GATEKEEPER = 'gatekeeper'

type ApplicationActiveFormProps = {
  application: Application
}

/** Close (asks first: it stops every client of the application) or reopen the application. */
export function ApplicationActiveForm({ application }: ApplicationActiveFormProps) {
  const fetcher = useFetcher<typeof applicationAction>({ key: `active-${application.code}` })
  const busy = fetcher.state !== 'idle'
  const result = fetcher.data
  const isGatekeeper = application.code === GATEKEEPER

  return (
    <section aria-labelledby={`${application.code}-status`} className={`${page.card} ${page.dangerZone}`}>
      <h2 id={`${application.code}-status`}>
        <Icon name="power" />
        {t('application.statusTitle')}
      </h2>
      {application.active ? (
        <ConfirmButton
          label={t('application.close')}
          icon="power"
          title={t('application.close.title', { name: application.name })}
          message={t('application.close.text', { name: application.name })}
          confirmLabel={t('application.close')}
          disabled={isGatekeeper || busy}
          onConfirm={() =>
            fetcher.submit(
              { intent: 'setActive', active: 'false', version: String(application.version) },
              { method: 'post' },
            )
          }
        />
      ) : (
        <fetcher.Form method="post">
          <input type="hidden" name="intent" value="setActive" />
          <input type="hidden" name="active" value="true" />
          <input type="hidden" name="version" value={application.version} />
          <button type="submit" disabled={busy}>
            <Icon name="power" />
            {t('application.reopen')}
          </button>
        </fetcher.Form>
      )}
      {isGatekeeper && application.active && <p className={page.hint}>{t('application.close.gatekeeper')}</p>}
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && (
        <output className={page.saved}>
          {application.active ? t('application.saved.open') : t('application.saved.closed')}
        </output>
      )}
    </section>
  )
}

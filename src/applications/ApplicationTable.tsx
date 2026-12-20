import { Link, useLocation } from 'react-router'
import { Badge } from '../components/Badge.tsx'
import { backState } from '../components/backTo.ts'
import { SortHeader } from '../components/SortHeader.tsx'
import { formatDateTime } from '../i18n/formatDateTime.ts'
import { t } from '../i18n/t.ts'
import type { Application } from './types.ts'

type ApplicationTableProps = {
  applications: Application[]
  /** The page's heading, which names the table for screen readers. */
  title: string
}

/** The API's default sort for applications. */
const DEFAULT_SORT = 'code'

export function ApplicationTable({ applications, title }: ApplicationTableProps) {
  const location = useLocation()
  return (
    <table aria-label={title}>
      <thead>
        <tr>
          <SortHeader property="code" label={t('applications.column.code')} defaultProperty={DEFAULT_SORT} />
          <SortHeader property="name" label={t('applications.column.name')} defaultProperty={DEFAULT_SORT} />
          <th scope="col">{t('applications.column.status')}</th>
          <SortHeader
            property="createdAt"
            label={t('applications.column.created')}
            defaultProperty={DEFAULT_SORT}
          />
        </tr>
      </thead>
      <tbody>
        {applications.map((application) => (
          <tr key={application.code}>
            <td>
              <Link to={`/applications/${encodeURIComponent(application.code)}`} state={backState(location)}>
                {application.code}
              </Link>
            </td>
            <td>{application.name}</td>
            <td>
              {application.active ? (
                <Badge tone="success">{t('applications.open')}</Badge>
              ) : (
                <Badge tone="neutral">{t('applications.closed')}</Badge>
              )}
            </td>
            <td>
              <time dateTime={application.createdAt}>{formatDateTime(application.createdAt)}</time>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

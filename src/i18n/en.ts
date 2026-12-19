/** English texts shown to the admin: key → message, with `{arg}` placeholders filled by `t`. */
export const en = {
  'app.name': 'gatekeeper admin',
  'app.loading': 'Loading…',
  // TEMPORARY: shown by the placeholder pages until the Users list and Applications features.
  'app.notBuilt': 'This page comes with a later feature.',

  'nav.label': 'Main',
  'nav.skip': 'Skip to content',
  'nav.users': 'Users',
  'nav.applications': 'Applications',
  'nav.waiting': 'Waiting for access ({count})',

  'users.title': 'Users',
  'users.waiting.title': 'Waiting for access',
  'users.views': 'Views',
  'users.view.all': 'All users',
  'users.view.waiting': 'Waiting for access',
  'users.filters': 'Filter users',
  'users.filter.name': 'Name',
  'users.filter.email': 'Email',
  'users.filter.status': 'Status',
  'users.filter.any': 'Any',
  'users.search': 'Search',
  'users.clear': 'Clear filters',
  'users.column.name': 'Name',
  'users.column.email': 'Email',
  'users.column.status': 'Status',
  'users.column.applications': 'Applications and roles',
  'users.column.mustChangePassword': 'Must change password',
  'users.column.created': 'Created',
  'users.active': 'Active',
  'users.inactive': 'Inactive',
  'users.noAccess': 'None',
  'users.yes': 'Yes',
  'users.empty.waiting': 'Nobody is waiting for access.',
  'users.empty.filtered': 'No users match these filters.',

  'pagination.label': 'Pages',
  'pagination.status': 'Page {page} of {pages} · {total} in total',
  'pagination.previous': 'Previous',
  'pagination.next': 'Next',
  'applications.title': 'Applications',

  'dialog.cancel': 'Cancel',

  'auth.logout': 'Log out',
  'auth.login': 'Log in',
  'auth.loggedOut.title': 'You have been logged out',
  'auth.loggedOut.text': 'Your session ended. Log in again to continue.',
  'auth.notAdmin.title': 'Not an admin',
  'auth.notAdmin.text':
    '{email} does not have the ADMIN role in gatekeeper. Log out and log in with an admin account.',

  'error.title': 'Something went wrong',
  'error.loginFailed': 'The login could not be completed. Try again.',
  'error.notFound.title': 'Page not found',
  'error.notFound.text': 'There is no page at this address.',
  'error.tryAgain': 'Try again',
  'error.home': 'Go to the home page',
  'error.id': 'Error id: {id}',

  // API error codes (INTEGRATION.md, Error codes), by `code`.
  'api.request.validation': 'Some fields are not valid: check the messages next to them.',
  'api.request.invalidSort': 'The list cannot be sorted by "{property}".',
  'api.auth.unauthenticated': 'Your session has expired. Log in again.',
  'api.auth.forbidden': 'You need the ADMIN role in gatekeeper to do this.',
  'api.request.invalid': 'gatekeeper refused the request. This is a bug in the admin app.',
  'api.user.notFound': 'This user does not exist (id {id}).',
  'api.application.notFound': 'The application "{id}" does not exist.',
  'api.access.notFound': 'The user has no access to the application "{id}".',
  'api.access.exists': 'The user already has access to "{applicationCode}": change their roles instead.',
  'api.access.lastAdmin':
    'This is the last active admin: give someone else the ADMIN role in gatekeeper first.',
  'api.user.selfDeactivation': 'You cannot deactivate your own account.',
  'api.application.codeTaken': 'An application with the code "{code}" already exists.',
  'api.application.gatekeeperRequired': 'The gatekeeper application cannot be closed.',
  'api.application.inactive': 'The application "{applicationCode}" is closed: it cannot get new clients.',
  'api.client.notFound': 'The client "{id}" does not exist in this application.',
  'api.client.clientIdTaken': 'A client with the id "{clientId}" already exists.',
  'api.client.invalidRedirectUri':
    'The address "{uri}" is not allowed: use https (http only for localhost), with no #fragment.',
  'api.client.invalidScope': 'The scope "{scope}" is not allowed: openid (required), profile, email.',
  'api.conflict.version': 'Someone else changed this. The page now shows the latest data: try again.',
  'api.conflict.data':
    'This conflicts with a change made by someone else. The page now shows the latest data: try again.',
  'api.server.error': 'gatekeeper had an unexpected error. Try again later.',
  // Not from gatekeeper: the request did not reach it.
  'api.network.unavailable': 'gatekeeper could not be reached. Check the connection and try again.',

  // Field rule codes in `request.validation` errors.
  'field.NotBlank': 'Required.',
  'field.NotNull': 'Required.',
  'field.NotEmpty': 'Add at least one.',
  'field.Pattern': 'The format is not valid.',
  'field.Size': 'Must be between {min} and {max} long.',
} satisfies Record<string, string>

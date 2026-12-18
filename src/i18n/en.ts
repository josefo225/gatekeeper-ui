/** English texts shown to the admin: key → message, with `{arg}` placeholders filled by `t`. */
export const en = {
  'app.name': 'gatekeeper admin',
  'app.loading': 'Loading…',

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
} satisfies Record<string, string>

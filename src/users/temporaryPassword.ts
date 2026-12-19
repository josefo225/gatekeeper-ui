/**
 * Reads the temporary password from a form's two password fields (see TemporaryPasswordFields)
 * and clears both, so it never stays on the page. Returns null when the two differ.
 */
export function takeTemporaryPassword(form: HTMLFormElement): string | null {
  const password = passwordInput(form, 'temporaryPassword')
  const confirm = passwordInput(form, 'confirmPassword')
  const value = password.value
  const same = value === confirm.value
  password.value = ''
  confirm.value = ''
  return same ? value : null
}

function passwordInput(form: HTMLFormElement, name: string): HTMLInputElement {
  const input = form.elements.namedItem(name)
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`The form has no ${name} field`)
  }
  return input
}

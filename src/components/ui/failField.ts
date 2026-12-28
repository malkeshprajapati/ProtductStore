/** Marks a field as wrong for a reason that only the app knows. */
export function failField(form: HTMLFormElement, name: string, message: string) {
  const control = form.elements.namedItem(name)
  if (!control || !('setCustomValidity' in control)) return
  const input = control as HTMLInputElement
  input.setCustomValidity(message)
  input.reportValidity()
  // The answer may be to change another field, so let the next attempt be judged afresh.
  const clear = () => {
    input.setCustomValidity('')
    form.removeEventListener('input', clear)
    form.removeEventListener('click', clear)
  }
  form.addEventListener('input', clear)
  form.addEventListener('click', clear)
}

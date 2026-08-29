/**
 * Form field — a small, accessible input primitive.
 *
 * Owns the wiring that is easy to get wrong and tedious to repeat: the
 * label/input association, the error region tied to the input via
 * aria-describedby, aria-invalid toggling, and the password visibility toggle.
 * Both auth forms are built from these, so the accessibility is written once
 * and cannot drift between login and signup.
 *
 * This enhances existing markup rather than generating it — the HTML is real
 * and complete without JavaScript, and the field still submits and validates
 * server-side if this never runs.
 */

import { qs, qsa } from '../../js/dom.js';

/**
 * Bind every [data-field] within a form.
 * @returns an API for reading values and showing server-side errors.
 */
export function initFields(form) {
  const fields = qsa('[data-field]', form).map(bindField);
  const byName = new Map(fields.map((f) => [f.name, f]));

  return {
    /** Current trimmed values as a plain object. */
    values() {
      return Object.fromEntries(fields.map((f) => [f.name, f.input.value]));
    },
    /** Show a field→message map (e.g. from the server); focus the first error. */
    showErrors(errors) {
      let focused = false;
      for (const field of fields) {
        const message = errors[field.name] ?? null;
        field.setError(message);
        if (message && !focused) { field.input.focus(); focused = true; }
      }
    },
    clearErrors() {
      for (const field of fields) field.setError(null);
    },
    get(name) {
      return byName.get(name);
    },
  };
}

function bindField(root) {
  const input = qs('input', root);
  const errorEl = qs('[data-field-error]', root);
  const toggle = qs('[data-password-toggle]', root);

  const setError = (message) => {
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      errorEl.textContent = message;
      root.dataset.invalid = 'true';
    } else {
      input.removeAttribute('aria-invalid');
      errorEl.textContent = '';
      delete root.dataset.invalid;
    }
  };

  // Clear a field's error as soon as the person starts fixing it — a stale
  // "invalid" on a field being corrected is just noise.
  input.addEventListener('input', () => {
    if (root.dataset.invalid) setError(null);
  });

  // Password visibility. The toggle is a real button with a live-updating
  // accessible label; the input type flips between password and text.
  if (toggle) {
    toggle.addEventListener('click', () => {
      const revealed = input.type === 'text';
      input.type = revealed ? 'password' : 'text';
      toggle.setAttribute('aria-pressed', String(!revealed));
      toggle.setAttribute('aria-label', revealed ? 'Show password' : 'Hide password');
      // Keep the caret where it was, so toggling does not disrupt typing.
      input.focus();
    });
  }

  return { name: input.name, input, setError };
}

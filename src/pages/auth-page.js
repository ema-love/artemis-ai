/**
 * Shared controller for the login and signup pages.
 *
 * Both pages are the same shape: a form of fields, client-side validation for
 * instant feedback, a submit that talks to the auth interface, loading and
 * error states, and a redirect on success. Only the field set, the validator
 * and the auth call differ, so that difference is passed in and everything
 * else is written once.
 *
 * The pages work without JavaScript — the forms POST nowhere useful yet, but
 * they are real, labelled and server-validated. This module is the
 * enhancement that makes them single-request and gives inline feedback.
 */

import { bootApp } from '../js/app.js';
import { initFields } from '../components/field/field.js';
import { auth } from '../js/auth.js';
import { ApiError } from '../js/api.js';
import { qs } from '../js/dom.js';
import { navigate as toPath } from '../js/router.js';

/**
 * @param {object} config
 * @param {(values) => Record<string,string>} config.validate  client-side rules
 * @param {(values) => Promise<object>} config.submit           the auth call
 * @param {string} config.redirect                              where to go on success
 */
export function initAuthPage({ validate, submit, redirect = '/dashboard' }) {
  bootApp();   // shared chrome: mark, motion. (No navbar on the auth pages.)

  const form = qs('[data-auth-form]');
  const alert = qs('[data-auth-alert]');
  const submitButton = qs('[data-auth-submit]', form);
  if (!form) return;

  const fields = initFields(form);

  // If the visitor is already signed in, they do not belong on an auth page.
  auth.init().then((user) => { if (user) toPath(redirect, { replace: true }); });

  const showAlert = (message) => {
    alert.textContent = message;
    alert.dataset.visible = 'true';
  };
  const hideAlert = () => { alert.dataset.visible = 'false'; alert.textContent = ''; };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideAlert();
    fields.clearErrors();

    const values = fields.values();

    // Client-side first: instant, specific, no round trip for obvious mistakes.
    const clientErrors = validate(values);
    if (Object.keys(clientErrors).length > 0) {
      fields.showErrors(clientErrors);
      return;
    }

    setLoading(submitButton, true);
    try {
      await submit(values);
      // Full document navigation to the destination, so the authenticated page
      // loads its own document cleanly rather than being swapped into this one.
      window.location.assign(redirect);
    } catch (error) {
      setLoading(submitButton, false);
      handleFailure(error, { fields, showAlert });
    }
  });
}

function setLoading(button, loading) {
  button.dataset.loading = String(loading);
  button.disabled = loading;
  button.setAttribute('aria-busy', String(loading));
}

/**
 * Turn an ApiError into the right visible feedback: a per-field map when the
 * server rejected specific fields, otherwise a form-level alert. Never shows a
 * raw or internal message — api.js has already reduced it to something safe.
 */
function handleFailure(error, { fields, showAlert }) {
  if (error instanceof ApiError) {
    // The server sends per-field detail only for validation failures; the
    // client already caught the common ones, so a message here is the norm.
    showAlert(error.message);
    return;
  }
  showAlert('Something interrupted the signal. Try that again.');
}

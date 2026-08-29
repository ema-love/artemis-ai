/**
 * Login page entry.
 *
 * Wires the shared auth-page controller to the sign-in specifics: validate
 * that both fields are present (never re-check an existing password's
 * strength), and call auth.login.
 */

import { initAuthPage } from '../auth-page.js';
import { auth } from '../../js/auth.js';
import { validateLogin } from '../../js/validators.js';

initAuthPage({
  validate: validateLogin,
  submit: ({ email, password }) => auth.login({ email, password }),
  redirect: '/dashboard',
});

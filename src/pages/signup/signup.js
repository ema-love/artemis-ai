/**
 * Signup page entry.
 *
 * Wires the shared auth-page controller to the create-account specifics:
 * validate name, email and password strength, and call auth.signup.
 */

import { initAuthPage } from '../auth-page.js';
import { auth } from '../../js/auth.js';
import { validateSignup } from '../../js/validators.js';

initAuthPage({
  validate: validateSignup,
  submit: ({ name, email, password }) => auth.signup({ name, email, password }),
  redirect: '/dashboard',
});

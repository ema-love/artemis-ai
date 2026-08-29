/**
 * PENDING DESTINATIONS
 *
 * Phase 01 is the visual system only. Authentication (Phase 02) and the
 * command centre (Phase 03) do not exist yet, so controls that will lead
 * there must not pretend otherwise: no dead links, no fake modal, no
 * simulated sign-in.
 *
 * A control marked data-pending="<phase>" stays fully operable and states
 * plainly what is not built yet, into a live region.
 *
 * DEVELOPMENT BEHAVIOUR — remove this module's binding for a control once its
 * real destination ships.
 */

import { qsa, qs } from '../utils/dom.js';

const MESSAGES = {
  '02': 'Sign-in is not built yet. Authentication ships in Phase 02 — this build is the visual system only.',
  '03': 'The Command Centre is not built yet. It ships in Phase 03.',
};

export function initPending() {
  qsa('[data-pending]').forEach((control) => {
    control.addEventListener('click', (event) => {
      event.preventDefault();
      const phase = control.dataset.pending;
      const status = qs(control.dataset.pendingStatus || '[data-pending-status]');
      if (!status) return;
      status.textContent = MESSAGES[phase] ?? 'This part of Artemis is not built yet.';
      control.dataset.announced = 'true';
    });
  });
}

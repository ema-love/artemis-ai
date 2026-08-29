/**
 * Security Health — the Artemis Safety Check (MP08 §32–35).
 *
 * An educational self-assessment, not a device scan. The user answers a few
 * questions about their own habits; the server scores them transparently (every
 * point traces to an answer) and returns prioritised next steps. Statuses
 * include UNKNOWN — an unanswered question is never assumed safe.
 *
 * The score is computed server-side (securityHealthService) so the logic lives
 * in one place; this view renders the questionnaire and the result.
 */

import { qs, qsa, el } from '../../../js/dom.js';
import { api } from '../../../js/api.js';
import { viewHeader, loading } from '../ui.js';
import { mountGraphics } from '../../../graphics/index.js';

const answers = {};

export async function render(container) {
  ensureStyleOnce();
  Object.keys(answers).forEach((k) => delete answers[k]);

  container.innerHTML = viewHeader({ eyebrow: 'Your space', title: 'Security Health',
    aside: 'A two-minute self-check. Educational — not a device scan or an audit.' })
    + `<div data-body>${loading('Loading the check…')}</div>`;

  let questionnaire = [];
  try { ({ questionnaire } = await api.getSecurityQuestions()); }
  catch { qs('[data-body]', container).innerHTML = '<p class="v-error">Couldn’t load the check just now.</p>'; return; }

  const body = qs('[data-body]', container);
  body.innerHTML = `
    <form class="sec" data-form>
      ${questionnaire.map(questionBlock).join('')}
      <button class="btn btn--primary" type="submit">See my check</button>
    </form>
    <div data-result></div>`;

  qsa('[data-answer]', body).forEach((btn) => btn.addEventListener('click', () => {
    const { check, key } = btn.dataset;
    answers[check] = key;
    qsa(`[data-check="${check}"]`, body).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.key === key)));
  }));

  qs('[data-form]', body).addEventListener('submit', async (e) => {
    e.preventDefault();
    await showResult(container);
  });
}

function questionBlock(q) {
  return `
    <fieldset class="sec__q">
      <legend class="sec__q-title">${q.title}</legend>
      <p class="sec__q-why">${q.why}</p>
      <div class="sec__opts" role="radiogroup" aria-label="${q.title}">
        ${q.options.map((o) => `<button class="sec__opt" type="button" role="radio" aria-checked="false" data-answer data-check="${q.id}" data-key="${o.key}">${o.label}</button>`).join('')}
      </div>
    </fieldset>`;
}

async function showResult(container) {
  const host = qs('[data-result]', container);
  host.innerHTML = loading('Working it out…');
  let result;
  try { ({ result } = await api.runSecurityCheck(answers)); }
  catch { host.innerHTML = '<p class="v-error">Couldn’t run the check just now.</p>'; return; }

  const statusClass = { GOOD: 'is-good', REVIEW: 'is-review', ACTION: 'is-action', UNKNOWN: 'is-unknown' };
  host.innerHTML = `
    <div class="sec-result">
      <div class="sec-result__score">
        <p class="mono mono--sm">${result.label}</p>
        <p class="sec-result__number"><span>${result.score}</span> / ${result.maxScore}</p>
        <p class="sec-result__note">${result.disclaimer}</p>
      </div>

      ${result.actions.length ? `
      <div class="sec-result__actions">
        <p class="sec-result__actions-title">${result.actions.length} thing${result.actions.length > 1 ? 's' : ''} worth doing</p>
        <ol class="sec-actions">
          ${result.actions.map((a, i) => `<li class="sec-action"><span class="sec-action__rank">${i === 0 ? 'Do this first' : i === result.actions.length - 1 ? 'When you have time' : 'Next'}</span><span class="sec-action__title">${a.title}</span><span class="sec-action__next">${a.next}</span></li>`).join('')}
        </ol>
      </div>` : '<p class="prose">Nothing flagged for action right now — good signal.</p>'}

      <div class="sec-findings">
        ${result.findings.map((f) => `
          <div class="sec-finding ${statusClass[f.status]}">
            <span class="sec-finding__status">${f.status}</span>
            <span class="sec-finding__title">${f.title}</span>
            <span class="sec-finding__why">${f.why}</span>
          </div>`).join('')}
      </div>
    </div>`;
  host.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

let styled = false;
function ensureStyleOnce() {
  if (styled) return; styled = true;
  import('./style.js').then((m) => m.ensureStyle('/pages/dashboard/views/security.css'));
}

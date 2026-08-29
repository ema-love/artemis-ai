/**
 * Artemis Safety Check — an educational self-assessment.
 *
 * This is deliberately NOT a device scan or a security audit. Artemis has no
 * way to inspect a user's device, and MP08 is explicit: never show
 * "Your device: 92% secure" unless you actually measured it. So this works the
 * only honest way — from questions the user answers about their own habits.
 *
 * The score is fully transparent: every point traces to a specific answer
 * (see `scoreFor`), and the result returns that breakdown so the UI can show
 * exactly where each point came from. No mystery algorithm.
 *
 * Statuses are GOOD / REVIEW / ACTION / UNKNOWN — and "unknown" is a real,
 * common answer, never assumed to be safe.
 */

/** The checklist. Each question's answers carry points and a resulting status. */
const CHECKS = [
  {
    id: 'mfa',
    area: 'AUTHENTICATION',
    title: 'Multi-factor authentication',
    why: 'A second factor means a stolen password alone is not enough to get in.',
    answers: {
      enabled:  { label: 'On for my important accounts', points: 3, status: 'GOOD' },
      some:     { label: 'On for some', points: 1, status: 'REVIEW' },
      none:     { label: 'Not set up', points: 0, status: 'ACTION' },
      unsure:   { label: 'Not sure', points: 0, status: 'UNKNOWN' },
    },
    next: {
      some: 'Turn on MFA for your primary email first — it is the key to everything else.',
      none: 'Start with your primary email: an authenticator app or a passkey beats SMS.',
      unsure: 'Check your email account’s security settings for "2-step verification".',
    },
  },
  {
    id: 'passwords',
    area: 'ACCOUNT',
    title: 'Password practice',
    why: 'Reusing one password means a single breach unlocks everything at once.',
    answers: {
      unique:   { label: 'Unique passwords, in a manager', points: 3, status: 'GOOD' },
      mixed:    { label: 'A mix — some reused', points: 1, status: 'REVIEW' },
      reused:   { label: 'Mostly the same few', points: 0, status: 'ACTION' },
      unsure:   { label: 'Not sure', points: 0, status: 'UNKNOWN' },
    },
    next: {
      mixed: 'A password manager can generate and remember unique ones so you don’t have to.',
      reused: 'Change the reused password on your email and bank first, then work outward.',
      unsure: 'A password manager will also show you which passwords are reused.',
    },
  },
  {
    id: 'recovery',
    area: 'ACCOUNT',
    title: 'Recovery details',
    why: 'Out-of-date recovery email or phone is how people get locked out — or how attackers get in.',
    answers: {
      reviewed: { label: 'Reviewed recently', points: 2, status: 'GOOD' },
      old:      { label: 'Probably out of date', points: 0, status: 'ACTION' },
      unsure:   { label: 'Not sure', points: 0, status: 'UNKNOWN' },
    },
    next: {
      old: 'Check the recovery email and phone on your main accounts are still yours and current.',
      unsure: 'Open your email account’s security page and confirm the recovery options.',
    },
  },
  {
    id: 'privacy',
    area: 'PRIVACY',
    title: 'Privacy review',
    why: 'Apps accumulate permissions over time — location, contacts, photos — long after you needed them.',
    answers: {
      recent:   { label: 'Reviewed in the last while', points: 2, status: 'GOOD' },
      never:    { label: 'Never really looked', points: 0, status: 'ACTION' },
      unsure:   { label: 'Not sure', points: 0, status: 'UNKNOWN' },
    },
    next: {
      never: 'Skim your phone’s app permissions and turn off anything that doesn’t need what it has.',
      unsure: 'Your phone’s privacy settings list which apps can see location, contacts and photos.',
    },
  },
];

const MAX_POINTS = CHECKS.reduce((sum, c) => sum + Math.max(...Object.values(c.answers).map((a) => a.points)), 0);

/**
 * Score a set of answers. `answers` is { checkId: answerKey }.
 * Unanswered checks count as UNKNOWN (0 points), never as safe.
 */
export function assess(answers = {}) {
  const findings = CHECKS.map((check) => {
    const key = answers[check.id];
    const answer = check.answers[key];
    return {
      id: check.id,
      area: check.area,
      title: check.title,
      why: check.why,
      status: answer?.status ?? 'UNKNOWN',
      points: answer?.points ?? 0,
      answered: Boolean(answer),
      next: (answer && check.next[key]) ? check.next[key] : null,
    };
  });

  const score = findings.reduce((sum, f) => sum + f.points, 0);

  // Prioritised actions: ACTION before REVIEW, then UNKNOWN — MP08 §35.
  const priority = ['ACTION', 'REVIEW', 'UNKNOWN'];
  const actions = findings
    .filter((f) => f.next && priority.includes(f.status))
    .sort((a, b) => priority.indexOf(a.status) - priority.indexOf(b.status))
    .map((f) => ({ title: f.title, status: f.status, next: f.next }));

  return {
    label: 'Artemis Safety Check',
    disclaimer: 'Educational self-check based on your answers — not a device scan or a security audit.',
    score,
    maxScore: MAX_POINTS,
    findings,
    actions,
  };
}

/** The questions, for rendering the form. Excludes scoring internals. */
export function questionnaire() {
  return CHECKS.map((c) => ({
    id: c.id, area: c.area, title: c.title, why: c.why,
    options: Object.entries(c.answers).map(([key, a]) => ({ key, label: a.label })),
  }));
}

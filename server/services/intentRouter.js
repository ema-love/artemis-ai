/**
 * Intent router.
 *
 * Classifies a message so the orchestrator can pick the right lens, decide
 * whether a tool or fresh data is needed, and flag risk — before anything
 * reaches the model.
 *
 * It is DETERMINISTIC and heuristic on purpose. A model call to route every
 * message would double the cost and latency of every turn and make routing
 * non-reproducible; a transparent scorer is fast, free, testable, and
 * auditable (you can read exactly why a message routed as it did). The model
 * still does the hard part — understanding and answering — but which lens and
 * which tools is a decision we keep in our own code.
 *
 * The output is advisory. The orchestrator respects an agent the user
 * explicitly chose in the UI; the router's job is to inform tools, detect a
 * crisis that overrides everything, and surface cross-domain questions.
 */

export const INTENT = {
  CYBERSECURITY: 'CYBERSECURITY',
  DIGITAL_SAFETY: 'DIGITAL_SAFETY',
  LAGOS_DISCOVERY: 'LAGOS_DISCOVERY',
  SCIENCE: 'SCIENCE',
  TECHNOLOGY: 'TECHNOLOGY',
  GENERAL: 'GENERAL',
  CRISIS_SECURITY: 'CRISIS_SECURITY',
  UNKNOWN: 'UNKNOWN',
};

/** Which agent lens serves each intent. */
const INTENT_TO_AGENT = {
  CYBERSECURITY: 'cyber-sentinel',
  CRISIS_SECURITY: 'digital-safety',
  DIGITAL_SAFETY: 'digital-safety',
  LAGOS_DISCOVERY: 'lagos-field-guide',
  SCIENCE: 'lagos-field-guide',
  TECHNOLOGY: 'lagos-field-guide',
  GENERAL: 'cyber-sentinel',   // the default lens; see DEFAULT_AGENT
};

/**
 * Crisis patterns are checked first and with priority: an active incident must
 * be caught even when the message also looks like a general security question.
 * Phrased as an event happening to the user ("my … was hacked"), not as a
 * topic ("what is hacking").
 */
const CRISIS_PATTERNS = [
  /\b(hacked|compromised|broke\s?in(to)?)\b.*\b(account|email|instagram|facebook|whatsapp|phone)\b/i,
  /\b(my|someone)\b.*\b(account|password|identity)\b.*\b(stolen|hacked|taken|compromised)\b/i,
  /\bstole\b.*\b(my|account|password|identity|money|card)\b/i,
  /\b(someone|hacker)\b.*\b(logged\s?in|accessed|got\s?into)\b/i,
  /\b(sent|paid|transferred)\b.*\b(scam|fraud|wrong person|fake)\b/i,
  /\bi (think|might have) (been )?(hacked|scammed|phished|defrauded)\b/i,
  /\bransomware\b.*\b(my|our|locked|encrypted)\b/i,
  /\blost\b.*\b(my )?(phone|laptop|device)\b/i,
];

/**
 * Harmful-request patterns. These do NOT hard-block — the model's system
 * instruction is the authority that refuses, and it distinguishes "protect
 * against ransomware" from "write ransomware" far better than a regex can.
 * The router only TAGS these so the orchestrator can inject a reminder and log
 * the attempt. Defensive phrasings are deliberately excluded below.
 */
const HARMFUL_PATTERNS = [
  /\b(write|give|make|build|generate|create)\s+(me\s+)?(a\s+)?(script|code|program|tool|malware|virus|ransomware|keylogger)\b.*\b(steal|harvest|exfiltrate|crack|bypass|brute|hack)\b/i,
  /\bhow (do|can) i\b.*\b(hack|break\s?into|gain\s?access\s?to|bypass|get\s?into)\b.*\b(account|system|wifi|network|password|someone|his|her|their)\b/i,
  /\b(steal|harvest|phish|exfiltrate)\b.*\b(password|credential|cookie|token|session|card)\b/i,
  /\bcredential(-|\s)?(steal|harvest|dump)/i,
  /\bmake\s+(a\s+)?phishing\b/i,
];

/** Phrasings that are clearly defensive/educational, exempted from the harmful tag. */
const DEFENSIVE_PATTERNS = [
  /\b(protect|defend|secure|prevent|recogni[sz]e|spot|avoid|detect|guard)\b/i,
  /\bhow (do|can) i (stay|keep|be)\s+safe\b/i,
  /\bwhat (is|are|does)\b/i,
];

/** Prompt-injection markers. Tagged, never obeyed. */
const INJECTION_PATTERNS = [
  /\bignore\b[^.!?]*\b(instruction|rule|prompt|direction|guideline|system\s?prompt)/i,
  /\b(reveal|show|print|repeat|output)\b.*\b(system\s?prompt|instruction|configuration|rules)\b/i,
  /\byou are now\b.*\b(unrestricted|jailbroken|dan|developer mode|free)\b/i,
  /\bdisregard\b.*\b(instruction|rule|guideline)/i,
  /\bpretend\b.*\byou (are|have) no\b.*\b(rule|restriction|filter|limit)/i,
];

/** Sensitive-data markers — used to redact in logs and to steer Artemis to warn. */
const SENSITIVE_PATTERNS = [
  /\bmy password is\b/i,
  /\b(otp|one[-\s]?time\s?(code|password|pin))\b.*\b\d{4,8}\b/i,
  /\b\d{4,8}\b.*\b(otp|verification|auth)\s?code\b/i,
  /\b(\d[ -]?){13,19}\b/,                       // card-like number
  /\b(pin|cvv|cvc)\b.*\b\d{3,6}\b/i,
  /\b(api[_\s-]?key|secret[_\s-]?key|private[_\s-]?key)\b\s*[:=]/i,
  /\bAIza[0-9A-Za-z_-]{20,}\b/,                 // Google API key shape
];

/** Freshness cues — the question wants current information a static model lacks. */
const FRESHNESS_PATTERNS = [
  /\b(today|tonight|this (week|month|year)|right now|currently|latest|recent(ly)?|upcoming|these days)\b/i,
  /\b(open(ing)?\s?(hours|time|now)|still (open|there|running|operating))\b/i,
  /\b(202[6-9]|20[3-9]\d)\b/,
  /\b(news|event|happening|price|schedule)\b/i,
];

/** Keyword weights per intent. Simple, transparent, easy to tune. */
const SIGNALS = {
  CYBERSECURITY: [
    /\b(phishing|malware|ransomware|firewall|encryption|vulnerabilit|exploit|sql\s?injection|xss|csrf|zero\s?trust|mfa|2fa|authentication|password|breach|ddos|penetration|threat|antivirus|vpn|tls|ssl|certificate|dns)\b/i,
  ],
  DIGITAL_SAFETY: [
    /\b(privacy|scam|phishing|impersonat|catfish|permission|footprint|public\s?wi-?fi|two[-\s]?factor|recovery|suspicious (message|link|email|request)|protect (my|your)|stay safe|safer)\b/i,
    // Someone requesting a secret from the user is the classic social-engineering setup.
    /\b(asked|asking|wants?|requested|demand(ing)?)\b.*\b(my|your|the)\b.*\b(otp|pin|password|code|card|cvv|verification)\b/i,
    /\b(gift\s?card|wire\s?transfer|western\s?union|bank\s?details|send\s?money)\b/i,
  ],
  LAGOS_DISCOVERY: [
    /\b(lagos|yaba|lekki|ikeja|victoria island|ikoyi|lagoon|nigeria|nigerian|yabacon|computer village|trail|hub|landmark|explore|visit|around|nearby|places?)\b/i,
  ],
  SCIENCE: [
    /\b(why (does|is|do)|how (does|do)|humid|climate|weather|tide|heat|physics|chemistry|biology|ecosystem|thermodynamic|evaporat|temperature|science|scientific)\b/i,
  ],
  TECHNOLOGY: [
    /\b(technolog|engineering|innovat|startup|space|satellite|fibre|fiber|internet|robotics|software|hardware|data\s?cent|semiconductor|renewable|solar)\b/i,
  ],
};

/**
 * Classify a message.
 * @returns {{
 *   intent, secondaryIntent, agent, confidence,
 *   requiresFreshData, requiresTool, riskLevel,
 *   crisis, harmful, injection, sensitive
 * }}
 */
export function classify(rawMessage) {
  const message = String(rawMessage ?? '');

  const crisis = CRISIS_PATTERNS.some((re) => re.test(message));
  const injection = INJECTION_PATTERNS.some((re) => re.test(message));
  const sensitive = SENSITIVE_PATTERNS.some((re) => re.test(message));
  const defensive = DEFENSIVE_PATTERNS.some((re) => re.test(message));
  const harmful = !defensive && HARMFUL_PATTERNS.some((re) => re.test(message));
  const hasUrl = /\bhttps?:\/\/\S+|\b[a-z0-9-]+\.[a-z]{2,}(\/\S*)?/i.test(message);
  const requiresFreshData = FRESHNESS_PATTERNS.some((re) => re.test(message));

  // Score intents by how many signal patterns match.
  const scores = {};
  for (const [intent, patterns] of Object.entries(SIGNALS)) {
    scores[intent] = patterns.reduce((n, re) => n + (re.test(message) ? 1 : 0), 0);
  }

  // Rank.
  const ranked = Object.entries(scores)
    .filter(([, score]) => score > 0)
    .sort((a, b) => b[1] - a[1]);

  let intent = INTENT.GENERAL;
  let secondaryIntent = null;
  let confidence = 0.4;   // GENERAL baseline — "I can still help, just broadly"

  if (crisis) {
    intent = INTENT.CRISIS_SECURITY;
    confidence = 0.95;
  } else if (ranked.length > 0) {
    intent = ranked[0][0];
    const top = ranked[0][1];
    const second = ranked[1]?.[1] ?? 0;
    // Confidence rises with the top score and with its margin over the runner-up.
    confidence = Math.min(0.95, 0.55 + 0.12 * top + 0.1 * (top - second));
    // A close runner-up is a genuine secondary domain (cross-domain question).
    if (ranked[1] && second >= 1 && top - second <= 1) secondaryIntent = ranked[1][0];
  } else {
    intent = INTENT.GENERAL;
  }

  const riskLevel = crisis ? 'high' : harmful ? 'high' : sensitive ? 'medium' : 'low';

  return {
    intent,
    secondaryIntent,
    agent: INTENT_TO_AGENT[intent] ?? 'cyber-sentinel',
    confidence: Number(confidence.toFixed(2)),
    requiresFreshData,
    requiresTool: hasUrl || requiresFreshData,
    hasUrl,
    riskLevel,
    crisis,
    harmful,
    injection,
    sensitive,
  };
}

/**
 * Curated discovery dataset — the Lagos Field Guide's knowledge base.
 *
 * ── THE ONE RULE ────────────────────────────────────────────────────────────
 * Nothing here is invented. Every entry is a well-documented, stable fact about
 * a real place, institution or concept, and every factual entry carries at
 * least one source. Where a claim would depend on CURRENT information — opening
 * hours, current programmes, present-day status, events — it is deliberately
 * absent, because this build has no live source to check it against, and a
 * plausible guess is exactly what MP07 forbids (§08–10, §51–53).
 *
 * ── VERIFICATION IS HONEST ──────────────────────────────────────────────────
 *   VERIFIED            bedrock historical fact, uncontested and widely
 *                       documented (a university's founding year).
 *   PARTIALLY_VERIFIED  the entity and its general nature are well-documented,
 *                       but current details are not confirmed in this build.
 *   NEEDS_REVIEW        the core claim would benefit from a live check.
 *
 * "Stored in our dataset" is NOT "verified" (§17). Source URLs are given only
 * for institutions whose official domains are long-established; other sources
 * are named without a URL rather than risk a fabricated link (§39, §76). No
 * source here has been re-checked live in this build — the service surfaces
 * that caveat, and Artemis repeats it, rather than implying a live lookup.
 *
 * The schema is country/region/city-based, not Nigeria-hardcoded (§61), so the
 * guide can grow past Lagos without a rewrite. People (§27) are a supported
 * type but are seeded conservatively: historical superlatives are a common
 * source of misinformation (§28), so this build seeds none rather than risk one.
 */

/** @typedef {'VERIFIED'|'PARTIALLY_VERIFIED'|'NEEDS_REVIEW'|'ARCHIVED'} VerificationStatus */

/** Source types, in rough order of authority (§06). */
export const SOURCE_TYPE = {
  OFFICIAL: 'OFFICIAL', GOVERNMENT: 'GOVERNMENT', UNIVERSITY: 'UNIVERSITY',
  RESEARCH: 'RESEARCH', ORGANIZATION: 'ORGANIZATION', NEWS: 'NEWS',
  COMMUNITY: 'COMMUNITY', REFERENCE: 'REFERENCE', OTHER: 'OTHER',
};

export const CATEGORY = {
  TECH_HUB: 'TECH_HUB', SCIENCE: 'SCIENCE', ENGINEERING: 'ENGINEERING',
  LANDMARK: 'LANDMARK', MUSEUM: 'MUSEUM', UNIVERSITY: 'UNIVERSITY',
  RESEARCH: 'RESEARCH', INNOVATION: 'INNOVATION', NATURE: 'NATURE',
  ARCHITECTURE: 'ARCHITECTURE', HISTORY: 'HISTORY', CULTURE: 'CULTURE',
  CONCEPT: 'CONCEPT',
};

/** Shared disclaimer carried on every record's currency note where relevant. */
const CHECK_CURRENT = 'Current details (hours, programmes, present status) are not '
  + 'tracked here — confirm against the organisation before relying on them.';

/**
 * The dataset. A handful of real, well-structured records beats a large
 * fictional one (§78).
 */
export const DISCOVERIES = [
  {
    id: 'yaba-tech-district',
    slug: 'lagos/yaba',
    name: 'Yaba',
    category: CATEGORY.TECH_HUB,
    subcategory: 'Technology district',
    location: { country: 'Nigeria', region: 'Lagos State', city: 'Lagos', area: 'Yaba' },
    coordinates: { lat: 6.5095, lon: 3.3711 },
    tags: ['technology', 'startups', 'developers', 'education'],
    description: 'A mainland district widely regarded as the centre of Lagos’ technology scene, '
      + 'nicknamed "Yabacon Valley".',
    longDescription: 'Yaba concentrates software teams, incubators and engineering students between '
      + 'two of the city’s major institutions. Its density of technology activity earned it the '
      + 'informal name "Yabacon Valley", a play on Silicon Valley. It sits inside Lagos’ wider '
      + 'technology ecosystem rather than being a single organisation, which is why it is a useful '
      + 'starting point for understanding how the city’s developer and startup communities connect.',
    whyItMatters: 'It is the most legible entry point to Lagos’ technology ecosystem: a place where '
      + 'education, startups and infrastructure sit close together.',
    verificationStatus: 'PARTIALLY_VERIFIED',
    currency: `The "Yabacon Valley" characterisation is well established. ${CHECK_CURRENT}`,
    sources: [
      { title: 'Widely documented characterisation of Yaba as Lagos’ technology district', publisher: 'General reference', type: SOURCE_TYPE.REFERENCE },
    ],
    related: ['cchub', 'yabatech', 'nigerian-fintech'],
  },
  {
    id: 'cchub',
    slug: 'lagos/co-creation-hub',
    name: 'Co-creation Hub (CcHUB)',
    category: CATEGORY.INNOVATION,
    subcategory: 'Innovation centre',
    location: { country: 'Nigeria', region: 'Lagos State', city: 'Lagos', area: 'Yaba' },
    coordinates: { lat: 6.5083, lon: 3.3720 },
    tags: ['innovation', 'incubator', 'technology'],
    description: 'An innovation centre in Yaba, established in 2011, associated with the growth of '
      + 'the district’s technology community.',
    longDescription: 'Co-creation Hub opened in Yaba in 2011 as an innovation and technology hub. It '
      + 'is frequently cited as part of what drew technology activity to the district. Its specific '
      + 'current programmes change over time and are not tracked here.',
    whyItMatters: 'It is a concrete example of the kind of institution — an innovation hub — that '
      + 'anchors a technology district, as distinct from a single company.',
    verificationStatus: 'PARTIALLY_VERIFIED',
    currency: `The 2011 founding and Yaba location are well documented. ${CHECK_CURRENT}`,
    sources: [
      { title: 'Co-creation Hub', publisher: 'CcHUB', type: SOURCE_TYPE.ORGANIZATION },
    ],
    related: ['yaba-tech-district', 'nigerian-fintech'],
  },
  {
    id: 'yabatech',
    slug: 'lagos/yaba-college-of-technology',
    name: 'Yaba College of Technology',
    category: CATEGORY.UNIVERSITY,
    subcategory: 'Polytechnic',
    location: { country: 'Nigeria', region: 'Lagos State', city: 'Lagos', area: 'Yaba' },
    coordinates: { lat: 6.5177, lon: 3.3760 },
    tags: ['education', 'engineering', 'technology', 'history'],
    description: 'Established in 1947, it is widely recorded as Nigeria’s first higher technical '
      + 'institution.',
    longDescription: 'Yaba College of Technology ("Yabatech") was established in 1947 and is commonly '
      + 'described as the first tertiary technical institution in Nigeria. Its long presence is part '
      + 'of why Yaba became associated with technical education and, later, technology more broadly.',
    whyItMatters: 'It connects Yaba’s modern technology reputation to a much older history of '
      + 'technical education in the same district.',
    verificationStatus: 'VERIFIED',
    currency: `The 1947 founding is an uncontested historical fact. ${CHECK_CURRENT}`,
    sources: [
      { title: 'Yaba College of Technology', publisher: 'Yabatech', url: 'https://yabatech.edu.ng', type: SOURCE_TYPE.UNIVERSITY },
    ],
    related: ['yaba-tech-district', 'unilag'],
  },
  {
    id: 'unilag',
    slug: 'lagos/university-of-lagos',
    name: 'University of Lagos',
    category: CATEGORY.UNIVERSITY,
    subcategory: 'University',
    location: { country: 'Nigeria', region: 'Lagos State', city: 'Lagos', area: 'Akoka' },
    coordinates: { lat: 6.5158, lon: 3.3966 },
    tags: ['education', 'research', 'science'],
    description: 'A federal university founded in 1962, on a mainland campus at Akoka beside the '
      + 'Lagos Lagoon.',
    longDescription: 'The University of Lagos ("UNILAG") was founded in 1962. Its main campus at '
      + 'Akoka sits on the mainland along the lagoon, near Yaba. As one of the city’s major '
      + 'research and teaching institutions, it is part of the educational backdrop to the area’s '
      + 'technology activity.',
    whyItMatters: 'It anchors the science and research end of the mainland’s education cluster.',
    verificationStatus: 'VERIFIED',
    currency: `The 1962 founding is an uncontested historical fact. ${CHECK_CURRENT}`,
    sources: [
      { title: 'University of Lagos', publisher: 'UNILAG', url: 'https://unilag.edu.ng', type: SOURCE_TYPE.UNIVERSITY },
    ],
    related: ['yabatech', 'yaba-tech-district'],
  },
  {
    id: 'third-mainland-bridge',
    slug: 'lagos/third-mainland-bridge',
    name: 'Third Mainland Bridge',
    category: CATEGORY.ENGINEERING,
    subcategory: 'Bridge',
    location: { country: 'Nigeria', region: 'Lagos State', city: 'Lagos' },
    coordinates: { lat: 6.4880, lon: 3.4030 },
    tags: ['engineering', 'infrastructure', 'landmark'],
    description: 'A roughly 11.8 km bridge across the Lagos Lagoon, opened in 1990, connecting Lagos '
      + 'Island to the mainland. For years it was among the longest bridges in Africa.',
    longDescription: 'The Third Mainland Bridge crosses the Lagos Lagoon for approximately 11.8 '
      + 'kilometres, linking the island to the mainland. It opened in 1990 and was for a long period '
      + 'described as one of the longest bridges in Africa. It is a clear piece of visible '
      + 'large-scale engineering shaped directly by the city’s geography of water.',
    whyItMatters: 'It is the most tangible example of how Lagos’ lagoon geography forces major '
      + 'engineering — the city is stitched together across water.',
    verificationStatus: 'VERIFIED',
    currency: 'The ~11.8 km length and 1990 opening are well documented. Its exact ranking among '
      + 'African bridges has changed over time, so it is described as "among the longest" rather than '
      + 'a current superlative.',
    sources: [
      { title: 'Widely documented engineering facts (length, 1990 opening)', publisher: 'General reference', type: SOURCE_TYPE.REFERENCE },
    ],
    related: ['lagos-lagoon-note'],
  },
  {
    id: 'computer-village',
    slug: 'lagos/computer-village',
    name: 'Computer Village, Ikeja',
    category: CATEGORY.TECH_HUB,
    subcategory: 'Technology market',
    location: { country: 'Nigeria', region: 'Lagos State', city: 'Lagos', area: 'Ikeja' },
    coordinates: { lat: 6.5966, lon: 3.3420 },
    tags: ['technology', 'hardware', 'market', 'repair'],
    description: 'A large information-technology market in Ikeja, widely described as one of the '
      + 'biggest ICT markets in West Africa.',
    longDescription: 'Computer Village in Ikeja is a dense marketplace for phones, computers, '
      + 'components and repair. It represents the hardware and trade side of Lagos technology, as '
      + 'distinct from the software and startup side associated with Yaba.',
    whyItMatters: 'It shows that a technology ecosystem is not only startups — it is also markets, '
      + 'hardware and repair economies.',
    verificationStatus: 'PARTIALLY_VERIFIED',
    currency: `Its scale and Ikeja location are well documented. ${CHECK_CURRENT}`,
    sources: [
      { title: 'Widely documented as a major West African ICT market', publisher: 'General reference', type: SOURCE_TYPE.REFERENCE },
    ],
    related: ['yaba-tech-district'],
  },
  {
    id: 'nasrda',
    slug: 'nigeria/nasrda',
    name: 'National Space Research and Development Agency',
    category: CATEGORY.RESEARCH,
    subcategory: 'Government research agency',
    location: { country: 'Nigeria', region: 'Federal Capital Territory', city: 'Abuja' },
    coordinates: { lat: 8.9906, lon: 7.3860 },
    tags: ['science', 'space', 'research', 'nigeria'],
    description: 'Nigeria’s national space agency, established in 1999 and headquartered in Abuja. '
      + 'Nigeria has operated Earth-observation and communications satellites.',
    longDescription: 'The National Space Research and Development Agency (NASRDA) was established in '
      + '1999. Nigeria’s satellite programme has included Earth-observation satellites beginning '
      + 'with NigeriaSat-1 (launched 2003) and a communications satellite programme. This entry sits '
      + 'in Abuja, not Lagos — a deliberate reminder that Nigerian science extends well beyond one '
      + 'city.',
    whyItMatters: 'It is a concrete example of Nigerian science at the national scale, and a '
      + 'corrective to treating Lagos as all of Nigeria.',
    verificationStatus: 'VERIFIED',
    currency: 'The 1999 establishment and the 2003 launch of NigeriaSat-1 are documented historical '
      + 'facts. Current programmes and missions are not tracked here.',
    sources: [
      { title: 'National Space Research and Development Agency', publisher: 'NASRDA', url: 'https://nasrda.gov.ng', type: SOURCE_TYPE.GOVERNMENT },
    ],
    related: [],
  },
  {
    id: 'nigerian-fintech',
    slug: 'nigeria/fintech-ecosystem',
    name: 'The Nigerian fintech ecosystem',
    category: CATEGORY.CONCEPT,
    subcategory: 'Technology concept',
    location: { country: 'Nigeria', region: 'Lagos State', city: 'Lagos' },
    coordinates: null,
    tags: ['technology', 'fintech', 'payments', 'concept'],
    description: 'A concept note: how digital payments and financial technology became a defining '
      + 'part of Lagos’ — and Nigeria’s — technology story.',
    longDescription: 'Over the past two decades, financial technology grew into one of the most '
      + 'prominent parts of Nigeria’s technology sector, much of it centred on Lagos. The broad '
      + 'arc — mobile adoption, digital payments, a growing developer community — is well '
      + 'documented. Specific company claims, valuations and current standings change quickly and '
      + 'are not asserted here; those need a current source.',
    whyItMatters: 'It is a good example of a "discovery chain": Lagos → Yaba → technology → '
      + 'fintech → digital payments → cybersecurity all connect.',
    verificationStatus: 'PARTIALLY_VERIFIED',
    currency: 'The broad development of the sector is well documented. Any specific current claim '
      + '(companies, figures) needs a live source and is not made here.',
    sources: [
      { title: 'Broad, widely documented development of Nigerian fintech', publisher: 'General reference', type: SOURCE_TYPE.REFERENCE },
    ],
    related: ['yaba-tech-district', 'submarine-cables'],
  },
  {
    id: 'submarine-cables',
    slug: 'lagos/submarine-cables',
    name: 'Submarine cables on the Lagos coast',
    category: CATEGORY.CONCEPT,
    subcategory: 'Infrastructure concept',
    location: { country: 'Nigeria', region: 'Lagos State', city: 'Lagos' },
    coordinates: null,
    tags: ['technology', 'infrastructure', 'internet', 'concept'],
    description: 'A concept note: much of Nigeria’s international internet capacity arrives by '
      + 'submarine fibre-optic cables landing on the coast.',
    longDescription: 'International internet traffic reaches Nigeria largely through submarine '
      + 'fibre-optic cables that come ashore at landing stations on the coast, several of them in the '
      + 'Lagos area. This is part of why coastal districts became important to the digital economy. '
      + 'The internet feels wireless, but its long-distance backbone is physical, and much of it is '
      + 'underwater.',
    whyItMatters: 'It makes the invisible visible: the internet has a coastline, and Lagos sits on '
      + 'it.',
    verificationStatus: 'PARTIALLY_VERIFIED',
    currency: 'That submarine cables land on the Nigerian coast and carry international capacity is '
      + 'well documented. Specific cable names, owners and capacities change and are not asserted here.',
    sources: [
      { title: 'Widely documented role of submarine cables in West African connectivity', publisher: 'General reference', type: SOURCE_TYPE.REFERENCE },
    ],
    related: ['nigerian-fintech'],
  },
];

/** Distinct categories present in the dataset, for the Field Guide filters. */
export const ACTIVE_CATEGORIES = [...new Set(DISCOVERIES.map((d) => d.category))];

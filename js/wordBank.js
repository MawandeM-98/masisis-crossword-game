// Implemented in a later phase.
/**
 * wordBank.js
 * The vocabulary for all seven rounds.
 *
 * Rules (checked automatically when a round loads):
 *  - Letters A–Z only, no spaces or hyphens.
 *  - Each round must contain exactly the word count set in gameConfig.js.
 *  - No word may be longer than its round's grid size.
 *  - No word may appear inside another word in the same round (e.g. ATOM and ATOMIC),
 *    otherwise finding one could accidentally find the other.
 *  - Keep the total letters at roughly 70% of the grid's cells or less,
 *    so the generator has room to place everything.
 */
export const WORD_BANK = Object.freeze({
  // Round 1: Matric level (20 words, 13 × 13)
  1: [
    'BOOK', 'RAIN', 'MOON', 'SEED', 'CLOUD',
    'MUSIC', 'OCEAN', 'TIGER', 'BREAD', 'HOUSE',
    'RIVER', 'PLANET', 'GARDEN', 'SCHOOL', 'PENCIL',
    'BRIDGE', 'FOREST', 'TRAVEL', 'HISTORY', 'SCIENCE',
  ],

  // Round 2: University level (25 words, 15 × 15)
  2: [
    'THEORY', 'CAMPUS', 'THESIS', 'SURVEY', 'POLICY',
    'DEGREE', 'ETHICS', 'MARKET', 'VECTOR', 'SYNTAX',
    'ECONOMY', 'ALGEBRA', 'CLIMATE', 'PROTEIN', 'DIALECT',
    'CIRCUIT', 'GENETICS', 'MOLECULE', 'LOGIC', 'ESSAY',
    'ATLAS', 'VIRUS', 'QUOTA', 'AXIOM', 'ORBIT',
  ],

  // Round 3: Honours level (30 words, 17 × 17)
  3: [
    'EMPIRICISM', 'HYPOTHESIS', 'PARADIGM', 'YIELD', 'ENTROPY',
    'ALLELE', 'NEXUS', 'METAPHOR', 'ISOTOPE', 'TROPE',
    'ENZYME', 'NEURON', 'TARIFF', 'CORPUS', 'QUANTUM',
    'DEFICIT', 'IDIOM', 'ONTOLOGY', 'MITOSIS', 'PHONEME',
    'GENOME', 'CAUSALITY', 'OSMOSIS', 'KINETIC', 'FISCAL',
    'ETHOS', 'PRAXIS', 'SCHEMA', 'QUORUM', 'LEMMA',
  ],

  // Round 4: Master's level (35 words, 19 × 19)
  4: [
    'EPISTEMOLOGY', 'HERMENEUTICS', 'STOCHASTIC', 'HEURISTIC', 'OLIGOPOLY',
    'TELEOLOGY', 'AXIOLOGY', 'PROXY', 'SEMIOTICS', 'PHENOTYPE',
    'RIBOSOME', 'MORPHEME', 'LOCUS', 'ENTHALPY', 'BIOME',
    'AGENCY', 'HEGEMONY', 'ARBITRAGE', 'CLADE', 'PROSODY',
    'NONCE', 'DEONTIC', 'CORTEX', 'SYNAPSE', 'TENSOR',
    'MATRIX', 'LEXEME', 'APHASIA', 'CODON', 'MONAD',
    'QUALIA', 'FIAT', 'KERNEL', 'TORQUE', 'ANTIGEN',
  ],

  // Round 5: PhD level (40 words, 20 × 20)
  5: [
    'PHENOMENOLOGY', 'HETEROSKEDASTICITY', 'THERMODYNAMICS', 'SUPERVENIENCE', 'ANAPHORA',
    'ISOTROPY', 'NOESIS', 'PRION', 'FUNCTOR', 'TORUS',
    'BAYESIAN', 'QUASAR', 'GLUON', 'BOSON', 'LEPTON',
    'DEIXIS', 'ERGODIC', 'ATAVISM', 'PROTEOME', 'ANTINOMY',
    'APORIA', 'TELOS', 'NOUMENON', 'CHIRAL', 'ISOGLOSS',
    'MESON', 'AUTARKY', 'AUXIN', 'QUBIT', 'HOLISM',
    'PHONON', 'PLASMID', 'HAPAX', 'DOXA', 'TELIC',
    'NOMOS', 'LIGAND', 'ZYGOTE', 'SEMEME', 'KOINE',
  ],

  // Round 6: Extremely difficult (45 words, 23 × 23)
  6: [
    'INCOMMENSURABILITY', 'SESQUIPEDALIAN', 'PROSOPOPOEIA', 'OBSCURANTISM', 'AUTOPOIESIS',
    'PALIMPSEST', 'PERIPATETIC', 'ANACOLUTHON', 'SYZYGY', 'ZEUGMA',
    'APOPHASIS', 'CHIASMUS', 'LITOTES', 'HENDIADYS', 'ANAMNESIS',
    'KENOSIS', 'APOCOPE', 'QUIDDITY', 'HAECCEITY', 'ENTELECHY',
    'SOPHISM', 'ACEDIA', 'ALETHIC', 'ADIABATIC', 'ISOMER',
    'ZWITTERION', 'PARALLAX', 'CATHEXIS', 'ABSCISSA', 'MANTISSA',
    'ASYMPTOTE', 'QUINCUNX', 'FRACTAL', 'SCHISM', 'GNOMON',
    'TROCHEE', 'DACTYL', 'LACUNA', 'AGNOSIA', 'MIASMA',
    'OXYMORON', 'KITSCH', 'ENNUI', 'PATHOS', 'SYNTAGM',
  ],

  // Round 7: Almost impossible (50 words, 25 × 25)
  7: [
    'INTERSUBJECTIVITY', 'ELECTROENCEPHALOGRAPHY', 'MORPHOPHONOLOGY', 'QUASICRYSTAL', 'HOMEOMORPHISM',
    'NONCOMMUTATIVE', 'PANPSYCHISM', 'METAMATHEMATICS', 'OVERDETERMINATION', 'SUPRASEGMENTAL',
    'ICTUS', 'ANACRUSIS', 'TMESIS', 'KENNING', 'EKPHRASIS',
    'PLEONASM', 'CLITIC', 'ABLAUT', 'UMLAUT', 'SANDHI',
    'ERGATIVE', 'ABLATIVE', 'ELENCHUS', 'AKRASIA', 'ATARAXIA',
    'METIS', 'APEIRON', 'HYLE', 'MEREOLOGY', 'NOETIC',
    'TORSOR', 'FIBRATION', 'SHEAF', 'GROUPOID', 'MONOID',
    'ORDINAL', 'TESSERACT', 'SOLITON', 'SEIGNIORAGE', 'TONTINE',
    'AGIO', 'USUFRUCT', 'NUMERAIRE', 'SPINOR', 'TACHYON',
    'GRAVITON', 'ZYMURGY', 'PHLOGISTON', 'CHELATE', 'XENOLITH',
  ],
});

/** Returns a fresh copy of a round's words. */
export function getWordsForRound(roundNumber) {
  const words = WORD_BANK[roundNumber];
  if (!words) {
    throw new RangeError(`No words exist for round ${roundNumber}.`);
  }
  return [...words];
}
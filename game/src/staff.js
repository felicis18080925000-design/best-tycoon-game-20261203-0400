// The crew: skill speeds service, charm pleases guests, both raise the wage; new applicants daily.

const FIRST_NAMES = ['Ada', 'Bo', 'Cass', 'Dev', 'Esme', 'Fen', 'Gus', 'Hollis', 'Ines', 'Jun', 'Kit', 'Lark', 'Milo', 'Nell', 'Oren', 'Pia', 'Quill', 'Rue', 'Sol', 'Tam', 'Uma', 'Vik', 'Wren', 'Yara', 'Zeke', 'Mags', 'Tobi', 'Lumi'];
const TRAITS = ['Fast hands', 'Never stops smiling', 'Ex-hotel chef', 'Night owl', 'Remembers every regular', 'Juggles skewers', 'Calm under rush', 'Sings while cooking', 'Grew up above a bakery', 'Folds 40 dumplings a minute'];
const HAIR = ['#2b1d16', '#4a2c1a', '#111018', '#7a4a22', '#c9a26b', '#8b8b9a', '#5b2a4a'];
const SKIN = ['#f3d2b3', '#e0b089', '#c68b5e', '#9b6440', '#6e452b'];
const APRON = ['#e2483b', '#2f9e6f', '#3fb8c4', '#f08a24', '#b04ac8', '#3a62d8', '#d9b23a'];

export function wageFor(skill, charm) {
  return 12 + skill * 6 + charm * 4;
}

export function makeApplicant(rng, id) {
  const skill = rng.int(1, 5);
  const charm = rng.int(1, 5);
  return {
    id, name: rng.pick(FIRST_NAMES), trait: rng.pick(TRAITS), skill, charm, wage: wageFor(skill, charm), plot: -1, energy: 1, served: 0,
    look: { hair: rng.pick(HAIR), skin: rng.pick(SKIN), apron: rng.pick(APRON), bun: rng.chance(0.5) },
  };
}

/** Three or four applicants for the morning notice board. */
export function makeApplicants(rng, nextId, count = 4) {
  return Array.from({ length: count }, (_, index) => makeApplicant(rng, nextId + index));
}

/** The starter cook a new stall comes with: modest, cheap, reliable. */
export function makeStarterCook(rng, id) {
  const cook = makeApplicant(rng, id);
  cook.skill = rng.int(2, 3);
  cook.charm = rng.int(1, 3);
  cook.wage = wageFor(cook.skill, cook.charm);
  return cook;
}

/** Tired cooks slow down; energy drains with every second spent serving and refills overnight. */
export function drainEnergy(member, seconds) {
  member.energy = Math.max(0, member.energy - seconds * (0.0085 - member.skill * 0.0009));
}

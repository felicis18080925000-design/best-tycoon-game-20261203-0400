// Lantern Lane: every number the economy, the night clock and the layout run on, in one place.

/** The logical canvas: everything is drawn at this size and scaled to the window. */
export const VIEW = { width: 1280, height: 800 };
export const HUD_HEIGHT = 64;
export const PANEL_X = 960;
export const STEP = 1 / 30;

/** One night runs from 17:00 to midnight; at 1x speed an in-game hour takes this many seconds. */
export const NIGHT = { startHour: 17, endHour: 24, secondsPerHour: 12 };
export const NIGHT_SECONDS = (NIGHT.endHour - NIGHT.startHour) * NIGHT.secondsPerHour;
export const SPEEDS = [0, 1, 2, 4];

/** Win: reach the net worth with a reputation of at least `rep` stars by the last night. */
export const GOAL = { nights: 30, netWorth: 35000, rep: 4 };
export const START = { cash: 1800, supplies: 80, rep: 2.5, bankrupt: -600 };

/** Wholesale supplies: one unit feeds one food sale. Price wanders night to night. */
export const SUPPLIES = { basePrice: 1.6, minPrice: 1.0, maxPrice: 2.8, packs: [50, 200], bulkDiscount: 0.85, autoAt: 25, autoPack: 60, autoPremium: 1.3 };

export const MARKETING = [
  { id: 'flyers', name: 'Paper Flyers', cost: 180, boost: 0.3, text: '+30% guests' },
  { id: 'radio', name: 'Radio Jingle', cost: 650, boost: 0.75, text: '+75% guests' },
];

/** Riverside row: leased all at once. */
export const RIVERSIDE_LEASE = 3200;

/** Buildings. `serve`: seconds per guest (level 1, one cook); `supplies`: units per sale; `appeal`: crowd pull. */
export const STALLS = {
  noodle: { name: 'Moonbeam Noodles', short: 'Noodle Cart', cost: 400, price: 6, serve: 1.1, supplies: 1, upkeep: 14, appeal: 1.0, color: '#e2483b', accent: '#f6efe0', item: 'bowl' },
  dumpling: { name: 'Steam Cloud Dumplings', short: 'Dumpling Steamer', cost: 950, price: 8, serve: 1.3, supplies: 1, upkeep: 30, appeal: 1.4, color: '#2f9e6f', accent: '#e8d8a8', item: 'dumpling' },
  tea: { name: 'Pearl Tide Tea', short: 'Bubble Tea Bar', cost: 1500, price: 7, serve: 0.9, supplies: 1, upkeep: 42, appeal: 1.6, color: '#3fb8c4', accent: '#ffd5e5', item: 'cup' },
  grill: { name: 'Ember Skewers', short: 'Skewer Grill', cost: 2400, price: 12, serve: 1.5, supplies: 2, upkeep: 66, appeal: 2.0, color: '#f08a24', accent: '#3b2418', item: 'skewer' },
  crafts: { name: 'Paper Moon Crafts', short: 'Lantern Shop', cost: 4200, price: 26, serve: 2.2, supplies: 0, upkeep: 95, appeal: 2.6, color: '#b04ac8', accent: '#ffcf5a', item: 'lantern' },
  arcade: { name: 'Lucky Koi Arcade', short: 'Prize Arcade', cost: 6800, price: 15, serve: 1.2, supplies: 0, upkeep: 140, appeal: 3.6, color: '#3a62d8', accent: '#ffe04a', item: 'prize' },
  fountain: { name: 'Koi Fountain', short: 'Koi Fountain', cost: 1600, price: 0, serve: 0, supplies: 0, upkeep: 10, appeal: 3.0, color: '#4a90c8', accent: '#cde8f6', item: null, decor: true },
};
export const STALL_ORDER = ['noodle', 'dumpling', 'tea', 'grill', 'crafts', 'arcade', 'fountain'];

/** Level 1 to 3: an upgrade costs this share of the build price times the current level. */
export const UPGRADE = { maxLevel: 3, costShare: 0.7, appealPer: 0.3, speedPer: 0.25, tolerancePer: 0.14, queueBase: 5, queuePer: 2 };
export const PRICE_STEPS = { min: 0.6, max: 2.0, step: 0.1 };

/** Guests: what each kind likes, carries and puts up with. */
export const GUESTS = {
  student: { label: 'Student', weight: 4, budget: [10, 22], wants: [1, 2], tolerance: 1.0, prefs: { noodle: 1.4, dumpling: 1.0, tea: 1.6, grill: 0.7, crafts: 0.3, arcade: 1.4 } },
  family: { label: 'Family', weight: 3, budget: [25, 60], wants: [2, 3], tolerance: 1.1, prefs: { noodle: 1.0, dumpling: 1.3, tea: 1.0, grill: 1.0, crafts: 0.9, arcade: 1.5 } },
  tourist: { label: 'Tourist', weight: 2, budget: [40, 90], wants: [2, 3], tolerance: 1.35, prefs: { noodle: 0.9, dumpling: 1.2, tea: 0.9, grill: 1.2, crafts: 2.0, arcade: 0.8 } },
  foodie: { label: 'Foodie', weight: 2, budget: [30, 55], wants: [2, 3], tolerance: 1.25, prefs: { noodle: 1.2, dumpling: 1.5, tea: 0.8, grill: 1.7, crafts: 0.3, arcade: 0.4 } },
};

/** How many guests a night draws: base plus appeal, scaled by stars and the night's event. */
export const DEMAND = { base: 22, perAppeal: 10.5, repFloor: 0.45, repPer: 0.21, growthPerNight: 0.012, walkSpeed: 62 };

/** Nights the market might see; tomorrow's is forecast so you can plan for it. */
export const EVENTS = [
  { id: 'clear', name: 'Clear Skies', weight: 6, visitors: 1, mods: {}, tip: 'A calm, ordinary night.' },
  { id: 'drizzle', name: 'Drizzle', weight: 2, visitors: 0.72, mods: { noodle: 1.6, dumpling: 1.3, tea: 0.7, arcade: 1.2 }, tip: 'Hot noodles sell; cold tea does not.' },
  { id: 'heat', name: 'Muggy Heat', weight: 2, visitors: 1.05, mods: { tea: 2.0, noodle: 0.7, grill: 0.8 }, tip: 'Tea demand doubles. Stock up and staff the tea bar.' },
  { id: 'festival', name: 'Lantern Festival', weight: 1.4, visitors: 1.7, mods: { crafts: 2.2, arcade: 1.3 }, tip: 'Huge crowds. Buy supplies before the gates open!' },
  { id: 'critic', name: 'Food Critic Visits', weight: 1.2, visitors: 1, mods: { dumpling: 1.2, grill: 1.2 }, critic: true, tip: 'Reputation swings three times as hard tonight.' },
  { id: 'shortage', name: 'Supply Shortage', weight: 1.2, visitors: 1, mods: {}, supplyPrice: 2.0, tip: 'Wholesale prices double. Buy today, not tomorrow.' },
  { id: 'craze', name: 'Dumpling Craze', weight: 1.2, visitors: 1.12, mods: { dumpling: 2.4 }, tip: 'Everyone wants dumplings. Raise the price?' },
  { id: 'payday', name: 'Payday Weekend', weight: 1.4, visitors: 1.3, mods: {}, budget: 1.3, tip: 'Guests carry fatter wallets: premium prices hold.' },
  { id: 'storm', name: 'Thunderstorm', weight: 0.9, visitors: 0.38, mods: { noodle: 1.5 }, tip: 'Few guests. Do not over-buy supplies.' },
];

/** The layout: 3 rows of 4 plots. Row 3 (riverside) starts locked. */
export const PLOT = { cols: 4, rows: 3, x0: 74, w: 196, h: 138, gap: 22, rowTops: [168, 358, 548] };
export const WALKWAYS = [338, 528, 718];
export const AISLES = [36, 946];
export const GATE = { x: -16 };

import type { BuildingLook, Dye, Held, Looks, UnitLook } from '../../render/looks';
import { own, sized } from '../../render/looks';

const PEOPLE = 'quaternius-animated-characters/', PLANT = 'quaternius-crops/';
/** Lacquer, jade and bronze; the rest is straw, stone and paper with light behind it. */
const MADE: Record<string, string> = {
  Jade: '#3f8a6a', Lacquer: '#7a4c3c', Bronze: '#b5853c', Gold: '#dcae55', Paper: '#f6dfa4', Glow: '#fff0b8', Gravel: '#cfc4a8', Slab: '#a9a396', Stair: '#c2bcae', Dark: '#3a2a28',
  Straw: '#d8b873', Herb: '#5d9440', Sprout: '#8cb552', Petal: '#f3e3e6', Sash: '#e9d5a0', Hair: '#efe9dc', Flesh: '#b98a68', Night: '#5d5048', Pale: '#c4e0d0', Pine: '#2f6a56', Spark: '#ffd84f', Clay: '#a8684a', Ember: '#ff9d3c', Wood: '#8a6244',
};
const made = (name: string, width = 1.95, extras: BuildingLook['extras'] = []): BuildingLook => ({ ...own(`monastery-${name}`, width, [0, 0, 0], MADE), extras });
/** Three stems of bamboo that stand together. */
const grove = (x: number, z: number, size = 0.3) => [[0, 0, 1], [-0.14, 0.1, 0.8], [0.13, 0.12, 0.66]].map(([dx, dz, share], i) => ({ file: `${PLANT}Bamboo_${i === 1 ? 4 : 3}.glb`, dyes: [{ material: /Dark/, to: '#4f8a3e' }, { to: '#86ad4e' }], width: size * share, at: [x + dx, 0.05, z + dz] as [number, number, number], turn: i * 2, triangles: 400 }));
/** Our own parts lie in the frame of the bone, which is that of the body. */
const wears = (part: string, at: string, size = 1, other: Record<string, string> = {}): Held => ({ file: `own/monastery-${part}.gltf`, at, size, dyes: own('', 1, [0, 0, 0], { ...other, ...MADE, ...other }).dyes });
const robed = (other?: Record<string, string>): Held[] => [wears('robe', 'Hips', 1, other), wears('sleeve', 'LowerArm.R', 1, other), wears('sleeve', 'LowerArm.L', 1, other)];

const MAN = { idle: 'Idle', walk: 'Walk', attack: 'SwordSlash', death: 'Death' }, THROWS = { ...MAN, attack: 'Shoot_OneHanded' }, STRIKES = { ...MAN, attack: 'Punch' };
/** Their skin is nearly black in the file, so that only pale colours give a living one. */
const dressed = (skin: string, other: Record<string, string> = {}): Dye[] => Object.entries({ ...other, Skin: skin, Face: '#3a2820', Hair: '#4a3a3a', 'Clothes|Shirt|Vest|Main': 'team', 'Band|Belt|Details|Grey': '#c89a50', Pants: '#5a4030' }).map(([name, to]) => ({ material: new RegExp(`^(${name})$`), to }));
const person = (file: string, height: number, dyes: Dye[], holds: Held[], more: Partial<UnitLook> = {}): UnitLook => ({ file: `${PEOPLE}${file}.gltf`, height, dyes, holds, light: 1.7, clips: MAN, stride: 0.75, ...more });

export const MONASTERY_LOOKS: Looks = {
  units: sized(1.3, {
    gardenNovice: person('Kimono_Female', 0.98, dressed('#e6d0c2', { Band: 'team' }), [...robed({ Cloth: '#eadfc4' }), wears('mantle', 'Torso'), wears('bun', 'Head', 1, { Hair: '#3c3034' }), wears('yoke', 'Torso'), wears('sprig', 'Fist.R')], { clips: THROWS, lands: 0.4, shot: 'leaf' }),
    herbalist: person('Worker_Female', 1.04, dressed('#d6b9a6'), [...robed(), wears('mantle', 'Torso'), wears('strawhat', 'Head'), wears('basket', 'Torso'), wears('sprig', 'Fist.R')], { without: /_4$/, clips: THROWS, lands: 0.4, shot: 'leaf' }),
    staffMonk: person('Kimono_Male', 1.06, dressed('#dcc3b2', { Band: 'team' }), [...robed(), wears('mantle', 'Torso'), wears('topknot', 'Head'), wears('staff', 'Fist.R')], { lands: 0.45 }),
    ironMonk: person('Casual_Bald', 1.16, dressed('#d9b8a0', { Shirt: '#c09a80' }), [wears('robe', 'Hips', 1, { Cloth: '#d89b3c' }), wears('mantle', 'Torso'), wears('headband', 'Head'), wears('shoulders', 'Torso', 1.2), wears('beads', 'Torso', 1.1), wears('gauntlet', 'Fist.R', 1.3), wears('gauntlet', 'Fist.L', 1.3)], { clips: STRIKES, lands: 0.4 }),
    smilingAbbot: person('Casual_Bald', 1.87, dressed('#dcc3b2', { Shirt: '#c09a80' }), [wears('coat', 'Torso'), wears('belly', 'Abdomen'), wears('beard', 'Head'), wears('backhat', 'Torso'), wears('gourd', 'Torso'), wears('ringstaff', 'Fist.R')], { without: /_4$/, lands: 0.45, stride: 0.43, triangles: 5200 }),
    echoMonk: person('Ninja_Male', 1.06, dressed('#dcc3b2', { Main: '#6a5a4c' }), [wears('robe', 'Hips', 1, { Cloth: '#5d5048' }), wears('hood', 'Head'), wears('scarf', 'Torso')], { clips: THROWS, lands: 0.4, shot: 'bolt' }),
    leftEcho: person('Ninja_Male', 1.06, [{ to: '#d4e8dc' }], [wears('rings', 'Hips'), wears('mask', 'Head'), wears('scarf', 'Torso')], { light: 3 }),
    bellThrower: { file: 'quaternius-pirate-kit/Characters_Anne.gltf', without: /Weapon/, height: 1.15, stride: 0.6, clips: { idle: 'Idle', walk: 'Walk', attack: 'Punch', death: 'Death' }, holds: [wears('sash', 'Torso'), wears('pad', 'Head'), wears('backbell', 'Torso'), wears('handbell', 'Index1.R')], lands: 0.4, shot: 'stone' },
    lanternBalloon: { file: 'own/monastery-balloon.gltf', dyes: own('', 1, [0, 0, 0], MADE).dyes, holds: [0, 1, 2].map((i): Held => ({ ...wears('hung', 'part'), upright: [Math.sin((i * Math.PI * 2) / 3) * 0.72, -0.36, Math.cos((i * Math.PI * 2) / 3) * 0.72] })), clips: { walk: { seconds: 2.4, swings: [{ node: 'part', axis: 'x', degrees: [0, 3, 5, 3, 0, -2, -3, -2, 0] }] }, attack: { seconds: 0.9, swings: [{ node: 'part', axis: 'x', degrees: [0, -5, -8, 6, 9, 3, -2, 0] }] } }, height: 1.35, stride: 0.35, aloft: 1.35, lands: 0.5, shot: 'fire' },
    discMaster: person('Elf', 1.12, dressed('#cfb09c'), [...robed(), wears('mantle', 'Torso'), wears('flathat', 'Head'), wears('disc', 'Fist.R')], { without: /_4$/, clips: THROWS, lands: 0.4, shot: 'arrow' }),
  }),
  buildings: {
    castle: { ...made('castle', 4.2), triangles: 9000 },
    treasury: made('treasury', 1.6),
    healingGarden: made('garden', 1.95, grove(0.6, -0.66)),
    teaHouse: made('teahouse'),
    trainingYard: made('yard'),
    thousandSteps: made('steps', 1.95, grove(-0.74, -0.66, 0.26)),
    abbotsStair: { ...made('stair'), triangles: 6000 },
    hallOfEchoes: made('echoes'),
    bellYard: made('bells'),
    lanternDock: made('dock'),
    quietCourt: made('quiet'),
    fireworkTower: { ...made('fireworks'), shot: 'fire' },
    silentHall: { ...made('silent'), shot: 'soul' },
    thunderGong: { ...made('gong'), shot: 'bolt' },
    cometKiln: { ...made('kiln'), shot: 'fire' },
  },
};

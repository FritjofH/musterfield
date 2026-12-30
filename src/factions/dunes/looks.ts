import type { BuildingLook, Dye, Held, Looks, ModelLook, UnitLook } from '../../render/looks';
import { sized } from '../../render/looks';

const DINO = 'quaternius-dinosaurs/', PEOPLE = 'quaternius-animated-characters/', FLYER = 'quaternius-ultimate-monsters/Flying/glTF/', CAMEL = 'quaternius-animated-animals/Alpaca.glb', SNAKE = 'quaternius-easy-enemies/Snake_angry.glb';
const NATURE = 'quaternius-nature/', RUINS = 'quaternius-modular-ruins/';
const clips = (of: string) => ({ idle: `${of}_Idle`, walk: `${of}_Walk`, attack: `${of}_Attack` }), dying = (of: string) => ({ ...clips(of), death: `${of}_Death` });
const SHOOTS = { idle: 'Idle', walk: 'Walk', attack: 'Shoot_OneHanded', death: 'Death' }, FLIES = { idle: 'Flying_Idle', walk: 'Fast_Flying', attack: 'Headbutt', death: 'Death' };

/** Plaster is darker than it looks in the sun, so that light and shade still show on it. */
const STUFF: Record<string, string> = {
  Cloth: 'team', Sash: 'team', Hem: '#f3e6c4', Plaster: '#e6cf9f', Sand: '#d8b26c', Ripple: '#e6c583', Dust: '#ecd29a', Clay: '#b9603a', Tile: '#d27f4c', Rock: '#b98350', Shade: '#4a2c24', Gold: '#e2a22e', Glow: '#ffe28a', Pole: '#a97a4a', Log: '#8d5f3c', Straw: '#d9b45f', Egg: '#f2e4c6', Spine: '#f4e6c2',
  Feather: '#8a5a38', Quill: '#5b3a2a', Skin: '#c98d68', Hair: '#4a2c24', Fur: '#c1905a', Mane: '#8f5f38', Water: '#8be6d2', Shine: '#c4efdc', Leaf: '#7f9a4a',
};
const DYES: Dye[] = Object.entries(STUFF).map(([name, to]) => ({ material: new RegExp(`^${name}$`), to }));
const worn = (part: string, at: string, more: Partial<Held> = {}): Held => ({ file: `own/dunes-${part}.gltf`, at, upright: [0, 0, 0], dyes: DYES, ...more });
const by = (colours: Record<string, string>): Dye[] => Object.entries(colours).map(([name, to]) => ({ material: new RegExp(`^(${name})$`), to }));

const LIZARD = by({ LightBrown: '#f0d9a4', Brown: '#c98f4e', Black: '#5a3a2a' }), DRAGON = by({ LightBrown: '#f0d9a4', DarkBrown: '#bf7443', Brown: '#e8c07c' }), FUR = by({ Main: STUFF.Fur, Main_Light: '#dcb882', Main_Dark: STUFF.Mane, Muzzle: '#6b4732', Hooves: '#5a3d2c' }), SCALES = by({ DarkGreen: '#c4713c', LightGreen: '#f2dca6', Purple: '#7a3f2a' });
const WRAPS = { Main: '#e0c88f', Skin: '#b98058', Hair: '#5a3a2a', Beige: STUFF.Gold, Clothes: '#e0c88f', Belt: STUFF.Clay, Gold: STUFF.Gold, Face: '#f6ecd6' };
/** The round bodies with big eyes become the backs of birds: eyes and beaks go, for they get a neck and a head of their own. */
const bird = (body: string, wings: string): Dye[] => [{ hue: [0.02, 0.15], strong: [0.4, 1], to: STUFF.Gold }, { hue: [0.66, 0.85], strong: [0.25, 1], to: body }, { hue: [0.15, 0.4], strong: [0.3, 1], to: body }, { hue: [0.85, 1.1], strong: [0.1, 1], to: wings }, { to: wings }];

type Extra = NonNullable<BuildingLook['extras']>[number];
const beside = (file: string, width: number, x: number, z: number, more: Partial<ModelLook & { turn: number; y: number }> = {}): Extra => { const { y = 0.04, ...rest } = more; return { file, width, at: [x, y, z], triangles: 500, ...rest }; };
const GREEN: Dye[] = by({ Wood: '#a5744a', Green: '#7f9a4a', DarkGreen: '#5f7f40', LightOrange: '#f2dca6' });
const palm = (kind: number, x: number, z: number, width: number, turn = 0): Extra => beside(`${NATURE}PalmTree_${kind}.glb`, width, x, z, { dyes: GREEN, turn });
const cactus = (kind: number, x: number, z: number, width: number): Extra => beside(`${NATURE}Cactus_${kind}.glb`, width, x, z, { dyes: GREEN });
const pot = (kind: number, x: number, z: number, width: number): Extra => beside(`${RUINS}Pot${kind}.glb`, width, x, z, { dyes: by({ Pot_Main: STUFF.Clay, Pot_Detail: STUFF.Hem }) });
const house = (part: string, extras: Extra[] = [], more: Partial<BuildingLook> = {}): BuildingLook => ({ file: `own/dunes-${part}.gltf`, dyes: DYES, width: 1.95, extras, ...more });

const person = (file: string, height: number, holds: Held[], more: Partial<UnitLook>): UnitLook => ({ file: `${PEOPLE}${file}.gltf`, dyes: by({ ...WRAPS, Details: 'team' }), holds, clips: SHOOTS, height, stride: 0.85, lands: 0.15, ...more });
const flyer = (file: string, height: number, dyes: Dye[], holds: Held[], more: Partial<UnitLook> = {}): UnitLook => ({ file: `${FLYER}${file}.gltf`, dyes, holds, clips: FLIES, height, stride: 0.35, lands: 0.25, aloft: 1.8, ...more });

export const DUNES_LOOKS: Looks = {
  units: sized(1.35, {
    thornLizard: { file: `${DINO}Velociraptor.glb`, dyes: LIZARD, holds: [worn('lizardBack', 'Torso'), worn('lizardTail', 'Tail2'), worn('lizardNeck', 'Neck')], clips: dying('Velociraptor'), height: 0.8, stride: 0.9, lands: 0.45 },
    spineDragon: { file: `${DINO}Stegosaurus.glb`, dyes: DRAGON, holds: [worn('dragonSpears', 'Torso'), worn('dragonTail', 'Tail2')], clips: dying('Stegosaurus'), height: 0.93, stride: 0.7, lands: 0.5 },
    hawkHunter: person('Ninja_Sand', 1.1, [worn('headcloth', 'Head'), worn('shoulderHawk', 'Torso', { upright: [0.66, 0.36, -0.02] }), worn('bow', 'Fist.R', { upright: undefined })], { shot: 'arrow' }),
    sunHunter: person('Ninja_Sand_Female', 1.2, [worn('sunTurban', 'Head'), worn('backSun', 'Torso'), worn('longbow', 'Fist.R', { upright: undefined })], { shot: 'arrow' }),
    cragVulture: flyer('Pigeon', 0.49, bird(STUFF.Feather, 'team'), [worn('cragNeck', 'Head'), worn('cragFingersL', 'Wing4.L'), worn('cragFingersR', 'Wing4.R')], { shot: 'stone' }),
    paintedVulture: flyer('Goleling', 0.63, bird(STUFF.Clay, STUFF.Clay), [worn('paintedNeck', 'Head'), worn('paintL', 'Wing2.L'), worn('paintR', 'Wing2.R')], { shot: 'stone' }),
    queenOfNoon: flyer('Goleling_Evolved', 1.4, bird(STUFF.Gold, '#ffcf60'), [worn('queen', 'Head'), worn('queenWingL', 'Wing2.L'), worn('queenWingR', 'Wing2.R')], { shot: 'fire', triangles: 5200, aloft: 1.9 }),
    noonShade: { file: 'quaternius-fish/Manta_ray.glb', dyes: by({ Top: '#ffcf70', Bottom: '#fff0bd' }), holds: [worn('shadeFire', 'Spine2')], clips: { idle: 'Swim', walk: 'Swim', attack: 'Swim' }, height: 0.14, stride: 0.8, aloft: 1.6 },
    dustWeaver: person('Witch', 1.1, [worn('turban', 'Head'), worn('poncho', 'Torso'), worn('dustRing', 'Hips')], { without: /Cube004_[24]/, shot: 'stone' }),
    stormWeaver: person('Witch', 1.2, [worn('highTurban', 'Head'), worn('stormCloak', 'Torso'), worn('stormRing', 'Hips')], { without: /Cube004_[24]/, shot: 'stone' }),
    ramBearer: { file: CAMEL, dyes: FUR, holds: [worn('hump', 'Torso2'), worn('ram', 'Torso2'), worn('bridle', 'Head')], clips: { idle: 'Idle', walk: 'Walk', attack: 'Attack_Headbutt', death: 'Death' }, height: 1.25, stride: 0.9, lands: 0.25 },
    basilisk: { file: SNAKE, dyes: SCALES, holds: [worn('frill', 'Head'), worn('crestSpines', 'Head')], clips: clips('Snake'), height: 1.15, stride: 0.7, lands: 0.6, shot: 'soul' },
  }),
  buildings: {
    castle: house('castle', [palm(2, -1.05, 1.98, 0.9), palm(3, 1.05, -1.98, 0.9, 2)], { width: 4.24, triangles: 11000, light: 1.35 }),
    treasury: house('treasury'),
    lizardBurrow: house('lizardBurrow', [beside(`${DINO}Velociraptor.glb`, 1.25, 0.06, 0.08, { y: 0.86, dyes: LIZARD, turn: Math.PI / 2 }), cactus(4, -0.75, 0.55, 0.3)]),
    spineBurrow: house('spineBurrow'),
    huntersTent: house('huntersTent', [cactus(1, -0.78, -0.4, 0.3), pot(1, 0.12, 0.72, 0.26)]),
    sunTent: house('sunTent', [pot(2, 0.62, 0.72, 0.26)]),
    vultureCrag: house('vultureCrag'),
    paintedCrag: house('paintedCrag'),
    noonCrag: house('noonCrag'),
    weaversDune: house('weaversDune', [pot(1, -0.62, 0.62, 0.28)]),
    stormDune: house('stormDune'),
    caravanYard: house('caravanYard', [beside(CAMEL, 1.156, 0.02, 0.12, { dyes: FUR, turn: Math.PI / 2 })]),
    basiliskPit: house('basiliskPit', [beside(SNAKE, 0.82, 0, 0, { y: 0.12, dyes: SCALES, triangles: 1400, turn: 0.6 })]),
    boltTower: house('boltTower', [], { shot: 'arrow', aims: true }),
    mirageBasin: house('mirageBasin'),
    coolOasis: house('coolOasis', [palm(1, 0.55, -0.45, 0.95), palm(4, -0.7, 0.2, 0.75, 1)]),
    wallOfSand: house('wallOfSand'),
  },
};

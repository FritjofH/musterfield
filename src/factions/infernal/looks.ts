import type { BuildingLook, Dye, Held, Looks } from '../../render/looks';
import { sized } from '../../render/looks';

const PEOPLE = 'quaternius-animated-characters/', CUTE = 'quaternius-cute-monsters/', MONSTER = 'quaternius-ultimate-monsters/', ROCK = 'quaternius-nature/Rock_';
const IRON = '#403c49', BASALT = '#5d5055', ASH = '#a39aa6', EMBER = '#ff8a1e', GLOW = '#ffd45e', GOLD = '#ecd48e', SILVER = '#cfd3de';
/** What our own parts are made of. Fire stays small, for the red team is not far from it. */
const STUFF: Record<string, string> = { Iron: IRON, Basalt: BASALT, Crust: '#332c33', Ash: ASH, Ember: EMBER, Glow: GLOW, Gold: GOLD, Silver: SILVER, Coin: '#f0b53a', Dark: '#1d1a22', Wine: '#5a1a30', Hem: IRON };
const OWN: Dye[] = [{ material: /^Cloth$/, to: 'team' }, ...Object.entries(STUFF).map(([name, to]) => ({ material: new RegExp(`^${name}$`), to }))];

/** The team's colour takes the brightness of what it covers. Dark skin is therefore made this much brighter, and all else as much darker beforehand. */
const LIFT = 5, dim = (hex: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) / LIFT ** 0.45).toString(16).padStart(2, '0')).join('')}`;
const LIFTED = { light: LIFT, vivid: 0 };

const MAN = { idle: 'Idle', walk: 'Walk', attack: 'SwordSlash', death: 'Death' }, SHOOTS = { ...MAN, attack: 'Shoot_OneHanded' }, BITES = { ...MAN, attack: 'Bite_Front' }, STRIKES = { ...MAN, attack: 'Punch' }, FLIES = { idle: 'Flying_Idle', walk: 'Fast_Flying', attack: 'Headbutt', death: 'Death' };
/** Something of our own at a bone, straight whichever way the bone lies. */
const worn = (part: string, at: string, upright: [number, number, number] = [0, 0, 0], size = 1): Held => ({ file: `own/infernal-${part}.gltf`, at, upright, size, dyes: OWN });
const inHand = (part: string, size = 1): Held => ({ file: `own/infernal-${part}.gltf`, at: 'Fist.R', size, dyes: OWN });
const wearing = (map: Record<string, string>): Dye[] => Object.entries(map).map(([names, to]) => ({ material: new RegExp(`^(${names})$`), to }));
const KNIGHT = { file: `${PEOPLE}Knight_Golden_Male.gltf`, without: /_4$/, triangles: 5200 };

type Extra = NonNullable<BuildingLook['extras']>[number];
const rock = (kind: number, width: number, x: number, z: number, turn = 0): Extra => ({ file: `${ROCK}${kind}.glb`, dyes: [{ to: BASALT }], width, at: [x, 0, z], turn, triangles: 300 });
const built = (name: string, extras: Extra[] = [], width = 2): BuildingLook => ({ file: `own/infernal-${name}.gltf`, dyes: OWN, width, extras });

const IMP: Dye[] = [{ hue: [0.95, 1.05], strong: [0.35, 1], to: BASALT }, { hue: [0.1, 0.16], to: ASH }], BARBS: Dye[] = [{ hue: [0.2, 0.4], to: 'team' }, { part: /002/, bright: [0.3, 1], to: dim(GLOW) }, { to: dim('#4a4553') }];

export const INFERNAL_LOOKS: Looks = {
  units: sized(1.5, {
    cinderImp: { file: `${CUTE}Demon.gltf`, dyes: IMP, holds: [worn('impwings', 'Head', [0, 0.35, -0.45]), worn('flame', 'Head3', [0, 0, 0], 0.75)], clips: BITES, height: 0.6, stride: 1.1, lands: 0.45, shot: 'fire' },
    barbFiend: { file: `${MONSTER}Blob/glTF/GreenSpikyBlob.gltf`, dyes: BARBS, ...LIFTED, clips: BITES, height: 0.85, stride: 0.9, lands: 0.45, shot: 'arrow' },
    mirth: { ...KNIGHT, dyes: wearing({ 'Skin|Armor_Dark': IRON, Armor: GOLD, Detail: EMBER }), holds: [worn('mirthmask', 'Head', [0, 0.55, 0.08]), worn('capup', 'Head'), worn('ruff', 'Torso', [0, 0.45, 0]), worn('coattails', 'Hips'), inHand('marotte', 0.9)], clips: SHOOTS, height: 1.45, stride: 0.56, lands: 0.4, shot: 'fire' },
    grief: { ...KNIGHT, dyes: wearing({ 'Skin|Armor_Dark': '#2b2833', Armor: '#77727f', Detail: EMBER }), holds: [worn('griefmask', 'Head', [0, 0.55, 0.08]), worn('capdown', 'Head'), worn('griefcape', 'Torso', [0, 0.05, -0.1]), inHand('tearblade', 0.92)], clips: MAN, height: 1.55, stride: 0.53, lands: 0.5 },
    ashSoldier: { file: `${PEOPLE}BlueSoldier_Male.gltf`, without: /_[45]$/, dyes: wearing({ 'Skin|Black': IRON, Main: BASALT, Grey: ASH }), holds: [worn('helm', 'Head'), worn('shoulders', 'Torso', [0, 0.1, 0]), inHand('heldblade')], clips: MAN, height: 0.85, stride: 0.95, lands: 0.5 },
    ashCaptain: { file: `${PEOPLE}Cow.gltf`, dyes: wearing({ Skin: IRON, 'Black|Belt': IRON, 'Black_Head|White|Shirt': BASALT, Pink: ASH, 'Face|Details': EMBER }), holds: [worn('bullhorns', 'Head', [0, -0.05, 0]), worn('captain', 'Torso', [0, 0.05, 0]), inHand('axe')], clips: MAN, height: 1, stride: 0.82, lands: 0.5 },
    whisperer: { file: `${PEOPLE}OldClassy_Male.gltf`, without: /_6$/, dyes: wearing({ 'Skin|Hair': IRON, 'Pants|Belt': IRON, 'Shirt|Detail': BASALT, Face: EMBER }), holds: [worn('tallhat', 'Head'), worn('coat', 'Torso'), worn('stillmask', 'Torso', [0, 0.35, 1.45], 0.5)], clips: SHOOTS, height: 0.85, stride: 0.95, lands: 0.4, shot: 'fire' },
    unmadeBrute: { file: `${MONSTER}Big/glTF/Dino.gltf`, dyes: [{ hue: [0.08, 0.2], to: EMBER }, { hue: [0.9, 1], to: BASALT }], holds: [worn('thornback', 'Torso', [0, 0.35, -0.4])], clips: STRIKES, height: 0.95, stride: 0.9, lands: 0.45 },
    unmadeStalker: { file: `${CUTE}GreenDemon.gltf`, dyes: [{ hue: [0.35, 0.5], to: IRON }, { hue: [0.1, 0.2], to: ASH }], holds: [worn('stalker', 'Head', [0, -0.45, 0])], clips: BITES, height: 0.456, stride: 1.2, lands: 0.45 },
    unmadeHowler: { file: `${CUTE}Cyclops.gltf`, dyes: [{ hue: [0.05, 0.2], to: '#7d6a70' }], holds: [worn('frill', 'Head', [0, 0.35, -0.25]), worn('cracks', 'Body')], clips: BITES, height: 0.765, stride: 0.89, lands: 0.45, shot: 'fire' },
    coalwing: { file: `${MONSTER}Flying/glTF/Squidle.gltf`, ...LIFTED, dyes: [{ hue: [0.5, 0.6], strong: [0.3, 1], to: 'team' }, { hue: [0.85, 0.97], to: dim(IRON) }, { hue: [0.05, 0.12], to: dim(EMBER) }, { bright: [0.3, 1], to: dim(ASH) }], holds: [worn('grille', 'Torso')], clips: FLIES, height: 0.836, stride: 0.34, aloft: 1.5, lands: 0.45, shot: 'fire' },
    furnaceGiant: { file: `${MONSTER}Big/glTF/Demon.gltf`, without: /Trident/, triangles: 4600, dyes: [{ hue: [0.94, 1.04], strong: [0.4, 1], to: BASALT }, { strong: [0, 0.05], to: EMBER }], holds: [worn('furnace', 'Torso'), worn('loincloth', 'Hips', [0, 0.1, 0.15])], clips: STRIKES, height: 1.25, stride: 0.7, lands: 0.45 },
  }),
  buildings: {
    castle: { ...built('castle', [rock(2, 0.8, -1.95, -0.1), rock(3, 0.85, 1.95, -0.1, 1)], 4.2), triangles: 11000 },
    treasury: built('pot', [], 1.9),
    impCage: built('impcage', [{ file: `${CUTE}Demon.gltf`, dyes: [{ hue: [0.95, 1.05], strong: [0.35, 1], to: '#8b7780' }, ...IMP], width: 0.95, at: [0, 0.22, 0], triangles: 900 }]),
    barbCage: built('barbcage', [{ file: `${MONSTER}Blob/glTF/GreenSpikyBlob.gltf`, dyes: BARBS, ...LIFTED, width: 0.8, at: [0, 0.22, 0.05], triangles: 1500 }]),
    houseOfMasks: built('masks', [], 2.1),
    ashBarracks: built('barracks', [...[-0.72, 0.72].map((x) => ({ ...built('blade', [], 0.3), at: [x, 0.08, 0.78] as Extra['at'], turn: -0.7 }))]),
    ashBastion: built('bastion', [], 2.1),
    whisperingAltar: built('altar'),
    unmakingPool: built('pool', [], 2.1),
    coalNest: built('nest', [], 2.1),
    furnaceGate: built('furnacegate', [], 2.1),
    emberEye: { ...built('eye', [], 1.8), shot: 'fire' },
    fireRift: built('rift', [], 2.1),
    wheelOfWoe: built('wheel'),
    bloodBasin: built('basin'),
    namelessBell: built('gallows', [], 2.15),
  },
};

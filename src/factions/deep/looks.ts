import type { Dye, Held, Looks } from '../../render/looks';
import { own, stuff, sized } from '../../render/looks';

const EASY = 'quaternius-easy-enemies/', BLOB = 'quaternius-ultimate-monsters/Blob/glTF/', BIG = 'quaternius-ultimate-monsters/Big/glTF/', SPACE = 'quaternius-space-kit/', SEA = 'quaternius-cute-fish/';
const HIDE = '#35b3a3', CORAL = '#f2907c', PEARL = '#f4e8dc';
/** What our own parts are made of. */
const PAINT = { Coral: CORAL, Pearl: PEARL, Hide: HIDE, Throat: '#e0566a', Glow: '#fff3b8', Sand: '#e6d3a6', Mud: '#8f7a58', Silt: '#6b5b46', Rock: '#7c9490', Moss: '#7fb39a', Water: '#4fbfae', Shallow: '#93ddd0', Foam: '#f1fbf6', Weed: '#2f8f6a', Plum: '#75589a', Lilac: '#b79ad6', Dark: '#2d4a4c', Black: '#142a30', Drift: '#7d6650', Gold: '#e6b23a', Spark: '#ffe45c', Glass: '#b5ece2', Stone: '#a9b5a8', Skin: '#7fb58c' };
const made = (name: string, width = 1.95) => own(`deep-${name}`, width, [0, 0, 0], PAINT);
const wear = (part: string, at: string, size: number, upright?: [number, number, number]): Held => ({ file: `own/deep-${part}.gltf`, at, size, upright, dyes: stuff(PAINT) });

const WALKS = { idle: 'Idle', walk: 'Walk', attack: 'Punch', death: 'Death' }, BITES = { ...WALKS, attack: 'Bite_Front' }, SWIMS = { idle: 'Swimming_Normal', walk: 'Swimming_Fast', attack: 'Attack', death: 'Death' };
/** The fish are too blue for the red team's soldiers, so they turn sea green, and their fins take the team's colour. */
const FISH: Dye[] = [{ hue: [0.48, 0.52], strong: [0.5, 1], to: 'team' }, { hue: [0.52, 0.58], strong: [0.5, 1], to: '#62d6c4' }, { hue: [0.08, 0.15], strong: [0.5, 1], to: CORAL }];
const MOUTH: Dye[] = [{ hue: [0.2, 0.3], strong: [0.3, 1], to: '#6fdccb' }];

export const DEEP_LOOKS: Looks = {
  units: sized(1.45, {
    mudskipper: { file: `${EASY}Frog.glb`, dyes: [{ material: /Green/, to: '#8cc79a' }, { material: /Yellow/, to: PEARL }, { material: /Red/, to: CORAL }], holds: [wear('sail', 'Torso', 1, [0, 0.3, -0.1])], clips: { idle: 'Frog_Idle', walk: 'Frog_Jump', attack: 'Frog_Attack', death: 'Frog_Death' }, height: 0.36, stride: 0.69, lands: 0.6, triangles: 2600 },
    reefRaider: { file: `${BLOB}Fish.gltf`, dyes: FISH, holds: [wear('bigsail', 'Head', 1, [0, 1.3, -0.1]), wear('club', 'Head', 1, [-1.35, 0.1, 0.35])], clips: BITES, height: 0.782, stride: 0.87, lands: 0.55 },
    brineSpitter: { file: `${BIG}Frog.gltf`, dyes: [{ hue: [0.08, 0.18], strong: [0.6, 1], to: '#58b893' }, { hue: [0.08, 0.18], to: PEARL }], holds: [wear('throat', 'Neck', 1.2, [0, -0.15, 0.55]), wear('gills', 'Head', 1.5, [0, 0.15, -0.25])], clips: WALKS, height: 0.825, stride: 0.98, lands: 0.5, shot: 'frost' },
    manyMouths: { file: `${SPACE}Enemy_Large.gltf`, triangles: 6000, dyes: MOUTH, holds: [wear('necks', 'Torso', 1, [0, 0.2, 0]), wear('frill', 'Head', 1.35, [0, 0.4, -0.35])], clips: WALKS, height: 1.76, stride: 0.64, lands: 0.5, shot: 'soul' },
    lesserMouth: { file: `${SPACE}Enemy_Small.gltf`, dyes: MOUTH, holds: [wear('frill', 'Head', 1.2, [0, 0.1, -0.35]), wear('slither', 'Torso', 1, [0, 0.4, -0.1])], clips: { idle: 'Flying_Idle', walk: 'Fast_Flying', attack: 'Headbutt', death: 'Death' }, height: 0.8, stride: 0.7, lands: 0.3, shot: 'soul' },
    ribbonEel: { file: `${SEA}Lionfish.glb`, dyes: [{ material: /Fins/, to: 'team' }, { material: /Light/, to: PEARL }, { material: /Main/, to: CORAL }], holds: [wear('ribbonA', 'Main4', 1, [0.1, 0, -1.3])], clips: SWIMS, height: 0.7, stride: 0.4, lands: 0.4, aloft: 1.3, shot: 'bolt' },
    stormEel: { file: `${SEA}Anglerfish.glb`, dyes: [{ material: /Main/, to: '#4fb7b4' }, { material: /_Light/, to: '#7fd6c8' }, { material: /Fins/, to: 'team' }, { material: /Teeth/, to: PEARL }, { material: /^Light/, to: '#fff3b8' }], holds: [wear('ribbonB', 'Main4', 1, [0.1, 0, -0.9]), wear('sail', 'Main1', 1.1, [0, 1.1, -1])], clips: SWIMS, height: 0.615, stride: 0.43, lands: 0.4, aloft: 1.4, shot: 'bolt' },
    tridentGuard: { file: `${BIG}Fish.gltf`, dyes: FISH, holds: [wear('trident', 'Index1.R', 0.8), wear('shield', 'LowerArm.L', 1.3, [0.35, -0.1, 0.25]), wear('pauldrons', 'Torso', 1, [0, 0.35, 0])], clips: WALKS, height: 1.05, stride: 1, lands: 0.55 },
    tideCaptain: { file: 'quaternius-pirate-kit/Characters_Sharky.gltf', without: /Sword/, dyes: [{ hue: [0.55, 0.65], strong: [0.2, 0.36], to: '#4fa79c' }, { hue: [0.55, 0.65], strong: [0.2, 1], to: '#a9dcd0' }, { hue: [0.08, 0.13], strong: [0.45, 1], to: '#e6b23a' }, { hue: [0.08, 0.13], bright: [0, 0.5], to: 'team' }], holds: [wear('shellcrown', 'Head', 0.75, [0, 0.31, -0.02]), wear('mantle', 'Neck', 0.88, [0, -0.02, -0.16]), wear('trident', 'Index1.R', 0.36)], clips: WALKS, height: 1.1, stride: 0.75, lands: 0.55 },
    // The shell and a head of our own hide the long neck of the model.
    stoneTurtle: { file: 'quaternius-dinosaurs/Apatosaurus.glb', dyes: [{ to: '#7cc4a4' }], holds: [wear('turtle', 'Torso', 15, [0, -2, 0]), wear('turtlehead', 'Head', 6.5, [0, -1.5, 1]), ...['FrontLowLeg', 'BackLowLeg'].flatMap((leg, i) => [wear('foot', `${leg}.L`, 4.2, [7, -1.4, i ? -5 : 4]), wear('foot', `${leg}.R`, 4.2, [-7, -1.4, i ? -5 : 4])])], clips: { idle: 'Apatosaurus_Idle', walk: 'Apatosaurus_Walk', attack: 'Apatosaurus_Attack', death: 'Stegosaurus_Death' }, height: 0.36, stride: 1, lands: 0.5, shot: 'stone' },
    undertowSinger: { file: 'quaternius-animated-characters/Ninja_Female.gltf', dyes: [{ material: /Hair/, to: CORAL }, { material: /Skin/, to: '#e9f1ec' }, { material: /Face/, to: '#23404a' }, { to: '#58cdbb' }], light: 1.5, holds: [wear('hair', 'Head', 1, [0, 0, 0]), wear('tail', 'Hips', 1, [0, 0, 0]), wear('pearls', 'Neck', 1, [0, -0.1, 0]), wear('halo', 'Torso', 2.1, [0, -0.35, -0.45])], clips: { ...WALKS, attack: 'Shoot_OneHanded' }, height: 1.05, stride: 0.9, lands: 0.4, shot: 'frost' },
    pincerCrab: { file: 'quaternius-cute-monsters/Crab.gltf', dyes: [{ strong: [0.3, 1], to: '#e2bcb0' }], light: 1.6, holds: [wear('claw', 'Head', 1.5, [-1.05, 0, 0.75]), wear('claw', 'Head', 1, [1.05, 0, 0.75]), wear('carapace', 'Head', 1, [0, 0.95, 0])], clips: BITES, height: 0.5, stride: 1, lands: 0.6 },
  }),
  buildings: {
    castle: { ...made('castle', 4.2), triangles: 9000 }, treasury: made('treasury', 1.85),
    skipperPond: made('skipperPond'), raiderLagoon: made('raiderLagoon'), brineWell: made('brineWell'), bottomlessWell: made('bottomlessWell'), eelFalls: made('eelFalls'), stormFalls: made('stormFalls'), coralGate: made('coralGate'), pearlGate: made('pearlGate'),
    turtleBeach: made('turtleBeach'), singingGrotto: made('singingGrotto'), livingReef: { ...made('livingReef'), shot: 'frost' }, sunkenObelisk: made('sunkenObelisk'), luringConch: made('luringConch'), tideBell: made('tideBell'),
  },
};

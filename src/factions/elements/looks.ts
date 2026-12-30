import type { BuildingLook, Dye, Held, Looks } from '../../render/looks';
import { own, stuff, sized } from '../../render/looks';

const FLYER = 'quaternius-ultimate-monsters/Flying/glTF/', BLOB = 'quaternius-ultimate-monsters/Blob/glTF/', GOLEM = 'shyr-stone-golem/golem.glb', ROCK = 'quaternius-nature/Rock_';
const FLIES = { idle: 'Flying_Idle', walk: 'Fast_Flying', attack: 'Headbutt', death: 'Death' }, HEAD = { idle: 'Idle', walk: 'Walk', attack: 'Bite_Front', death: 'Death' }, HEAVY = { idle: 'Idle', walk: 'Walk', attack: 'Earthquake', death: 'Death' };
const WIND = '#eef4f1', WATER = '#8fe3dc', FLAME = '#ff9a2e', SPARK = '#ffd93d', GRANITE = '#9a988e', MOSS = '#7f8a5e';
const MATTER = { Stone: GRANITE, Pale: '#b7b4a6', Crack: '#5f5b52', Moss: MOSS, Fern: '#66794a', Bark: '#6e5a45', Wind: WIND, Mist: '#c3d3cf', Water: WATER, Deep: '#3fb0b0', Foam: '#f2fbf6', Flame: FLAME, Ember: '#ef7419', Core: '#ffe07a', Spark: SPARK, Hot: '#fffbe6', Hollow: '#33302c' };

const part = (name: string, at: string, size: number, upright: [number, number, number]): Held => ({ file: `own/elements-${name}.gltf`, at, size, upright, dyes: stuff(MATTER) });
/** Our own parts turn once in every clip, however long it is. */
const TURNS = { seconds: 2, swings: [{ node: 'part', axis: 'y' as const, degrees: [0, 90, 180, 270, 360] }] };
/** The root of a file turns one way and its part the other, so that what has one matter keeps still and what has several, such as the five voices, goes round. The tool names every part of ours the same, which leaves no other way. */
const IN_PLACE = [['', -45] as const, ['part', 45] as const].map(([node, by]) => ({ node, axis: 'y' as const, degrees: Array.from({ length: 9 }, (_, i) => i * by) }));
/** The whole body in one light, but for the eyes. */
const lit = (to: string, ...first: Dye[]): Dye[] => [{ bright: [0, 0.2], to: '#2c3f45' }, { hue: [0.6, 0.68], strong: [0.04, 0.2], bright: [0.5, 0.7], to: '#ffffff' }, ...first, { to }];
const BLAZING = lit(FLAME, { hue: [0.98, 1.05], strong: [0.5, 1], to: '#d9501a' }, { strong: [0, 0.05], to: MATTER.Core });
const built = (name: string, extras: BuildingLook['extras'] = [], width = 1.95): BuildingLook => ({ ...own(`elements-${name}`, width, [0, 0, 0], MATTER), extras });
const rock = (kind: number, width: number, x: number, y: number, z: number, turn = 0, to = GRANITE) => ({ file: `${ROCK}${kind}.glb`, dyes: [{ to }], width, at: [x, y, z] as [number, number, number], turn });

export const ELEMENTS_LOOKS: Looks = {
  units: sized(1.45, {
    gust: { file: `${FLYER}Alpaking.gltf`, dyes: lit(WIND), light: 1.35, holds: [part('breeze', 'Torso', 1, [0, -0.3, 0.2])], flaps: TURNS, clips: FLIES, height: 0.629, stride: 0.54, aloft: 1.5, shot: 'frost' },
    squall: { file: `${FLYER}Alpaking_Evolved.gltf`, dyes: lit(WIND), light: 1.35, holds: [part('gale', 'Torso', 1, [0, 0, 0.1]), part('puff', 'Torso', 1, [0, -0.1, -0.35])], triangles: 4600, flaps: TURNS, clips: FLIES, height: 0.988, stride: 0.46, aloft: 1.8, shot: 'frost' },
    rill: { file: `${BLOB}PinkBlob.gltf`, dyes: lit(WATER), holds: [part('crest', 'Head2', 1, [0, 0.1, -0.35]), part('puddle', 'Body', 1, [0, 0.35, 0])], clips: HEAD, height: 0.702, stride: 1 },
    floodling: { file: 'quaternius-cute-monsters/Ghost.gltf', dyes: lit(WATER), holds: [part('fountain', 'Head2', 0.8, [0, 0.08, 0]), part('surge', 'Body', 0.8, [0, 0, 0]), part('puddle', 'Body', 0.82, [0, 0.55, 0])], clips: HEAD, height: 0.759, stride: 1.1 },
    kindling: { file: `${BLOB}Birb.gltf`, dyes: BLAZING, holds: [part('blaze', 'Head3', 1, [0, 0.3, -0.3]), part('pyre', 'Body', 1.15, [0, 0.45, -0.15]), part('firebelt', 'Body', 1, [0, 0.55, 0])], clips: HEAD, height: 0.714, stride: 1.2, shot: 'fire' },
    bonfire: { file: 'quaternius-ultimate-monsters/Big/glTF/Birb.gltf', dyes: BLAZING, holds: [part('inferno', 'Head', 1.2, [0, 0.55, -0.2]), part('firering', 'Torso', 1.08, [0, -0.05, 0.1]), part('pyre', 'Hips', 0.95, [0, 0, 0.1])], clips: { idle: 'Idle', walk: 'Walk', attack: 'Punch', death: 'Death' }, height: 1.06, stride: 0.72, shot: 'fire' },
    sparkling: { file: `${FLYER}Hywirl.gltf`, dyes: lit(SPARK), holds: [part('bolts', 'Torso', 0.74, [0, 0, 0])], flaps: TURNS, clips: FLIES, height: 0.924, stride: 0.6, aloft: 0.15, shot: 'bolt' },
    cairnling: { file: GOLEM, dyes: [{ to: GRANITE }], holds: [part('yoke', 'Body', 275, [20, 260, 0]), part('chest', 'Body', 235, [60, 260, 0]), part('stack', 'Head', 210, [20, 90, 0])], clips: HEAVY, height: 1.14, stride: 0.63, turns: 0, lands: 0.5 },
    landslide: { file: GOLEM, dyes: [{ material: /Chest/, to: MOSS }, { to: GRANITE }], holds: [part('yoke', 'Body', 345, [30, 230, 0]), part('shoulder', 'UpperArm_L', 230, [0, 60, 0]), part('shoulder', 'UpperArm_R', 230, [0, 60, 0]), part('hill', 'Body', 260, [-190, 420, 0]), part('pine', 'Body', 330, [-200, 560, -110]), part('stack', 'Head', 230, [40, 90, 0])], clips: HEAVY, height: 1.2, stride: 0.58, turns: 0, lands: 0.5 },
    fifthVoice: { file: 'own/elements-voice.gltf', dyes: stuff({ Stone: '#b9b5a7' }), holds: [part('voicelight', 'part', 1, [0, 0, 0]), part('voicedark', 'part', 1, [0, 0, 0]), part('voicecloth', 'part', 1, [0, 0, 0]), part('voices', 'part', 1, [0, 0, 0])], clips: { walk: { seconds: 4, swings: IN_PLACE }, attack: { seconds: 1.2, swings: IN_PLACE } }, height: 1.6, stride: 0.25, aloft: 0.15, shot: 'bolt', triangles: 5200 },
  }),
  buildings: {
    castle: { ...built('terrace', [own('elements-giants', 3.6, [0, 0.55, 0], MATTER), own('elements-streams', 2.6, [0, 0.62, 0], MATTER), rock(6, 1.25, 0, 0.6, 0, 0.4), own('elements-world', 2.2, [0, 2.75, 0], MATTER)], 4.2), triangles: 11000 },
    treasury: built('geode'),
    windCage: built('windcage'), windTemple: built('windtemple'), springBasin: built('springbasin'), deepBasin: built('deepbasin'), fireBowl: built('firebowl'), fireCrown: built('firecrown'), hallOfVoices: { ...built('hall'), triangles: 7000 }, stormPillar: built('stormpillar'),
    smallCairn: built('smallcairn'), greatCairn: built('greatcairn', [own('elements-pine', 0.4, [0.42, 0.62, -0.3], MATTER)]), standingStone: { ...built('standingstone'), shot: 'bolt' },
    fourSprings: built('foursprings'), rainCaller: built('raincaller'), starSieve: built('starsieve'), leyLine: built('leyline'), sharedHeart: built('heart'),
  },
};

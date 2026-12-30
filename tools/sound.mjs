// Makes the sounds that the game loads out of the recordings: `npm run sound -- <raw folder>`. Needs ffmpeg.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const raw = process.argv.slice(2).find((a) => a !== '--'), out = 'public/sound', RATE = 24000, LOUD = -15, OVERLAP = 3;
const ffmpeg = (args) => {
  const { status, stderr, stdout } = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', ...args], { maxBuffer: 2 ** 28 });
  if (status !== 0) throw new Error(`${args.join(' ')}\n${stderr.toString().slice(-600)}`);
  return { said: stderr.toString(), stdout };
};

/** From FreePD, which has closed: its public domain music is kept by the Internet Archive. */
const free = (...titles) => titles.map((t) => `freepd/${t}.mp3`);

/** Every piece, from one or more recordings that flow into each other. */
const MUSIC = {
  title: ['beautiful-forest-orchestra/beautiful_forest_16bit_44.1khz_1.ogg'],
  'kingdom-calm': ['medieval-exploration/Exploration_0.mp3'], 'kingdom-battle': ['medieval-battle/battle_8.mp3'],
  'undead-calm': ['dark-shrine-loop/qubodup-yd-DarkShrineLoop-OpenGameArt.flac', 'dark-forest-theme/GameMusic_ForestTheme_24_0.mp3'], 'undead-battle': ['evil-approach/Evil_Approach.wav', 'evil-awaits/evil_awaits.mp3'],
  'northern-calm': ['viking-tales/vikings_at_shore.wav', 'viking-tales/something_approaches.wav', 'viking-tales/ditty_at_the_camp.wav'], 'northern-battle': ['viking-march/viking-march.ogg', ['war-theme/war_theme_ver_2_0.ogg', 100]],
  'forest-calm': ['forest-whisper-theme/forest_whisper_theme_files/Forest Whisper Theme/Forest Whisper.wav'], 'forest-battle': ['determined-pursuit-epic-orchestra-loop/determined_pursuit_loop.wav'],
  'clans-calm': free('Ambient Bongos', 'Experimental Test Subject'), 'clans-battle': free('Battle Ready', 'Strength of the Titans'),
  'infernal-calm': free('Lonely Mountain'), 'infernal-battle': free('Evil Incoming', 'Night Attack'),
  'deep-calm': free('Aquatic City Vanished', 'Aquarium'), 'deep-battle': free('Go On Without Me'),
  'elements-calm': free('Ice and Snow'), 'elements-battle': free('Video Game Blockbuster'),
  'elves-calm': free('Painting Room', 'Connecting Rainbows'), 'elves-battle': free('Heroic Adventure'),
  'beasts-calm': free('Jungle Mission'), 'beasts-battle': free('Rulers of Our Lands'),
  'blight-calm': free('Satin Danger', 'Witch Waltz'), 'blight-battle': free('Guerilla Tactics', 'Dawn of the Apocalypse'),
  'dunes-calm': free('Desert Fox'), 'dunes-battle': free('Desert Conflict', 'Breaking Bollywood'),
  'monastery-calm': free('Midnight in the Green House'), 'monastery-battle': free('Dragon Dance'),
  'foundry-calm': free('Blacksmith'), 'foundry-battle': free('Release the Hybrids'),
  victory: ['medieval-victory-theme/victory_0.mp3'], defeat: ['medieval-defeat-theme/defeat_0.mp3'],
};

/** Brings a recording to the common loudness, so that no piece jumps out. */
function even(file, most, to) {
  const { said } = ffmpeg(['-i', file, ...(most ? ['-t', String(most)] : []), '-af', 'ebur128', '-f', 'null', '-']), loud = Number(said.slice(said.lastIndexOf('Summary')).match(/I:\s+(-?[\d.]+)/)[1]);
  ffmpeg(['-i', file, ...(most ? ['-t', String(most)] : []), '-af', `volume=${LOUD - loud}dB,alimiter=limit=0.85:level=false,aresample=44100`, '-ac', '2', to]);
}

function piece(name, parts) {
  const files = parts.map((part, i) => { const [file, most] = [part].flat(), to = join(out, `${name}-${i}.wav`); even(join(raw, file), most, to); return to; });
  const inputs = files.flatMap((f) => ['-i', f]), joined = files.slice(1).map((_, i) => `[${i === 0 ? '0' : `m${i}`}][${i + 1}]acrossfade=d=${OVERLAP}:c1=qsin:c2=qsin[m${i + 1}]`).join(';');
  ffmpeg([...inputs, ...(joined ? ['-filter_complex', joined, '-map', `[m${files.length - 1}]`] : []), '-map_metadata', '-1', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', join(out, `${name}.m4a`)]);
  for (const f of files) rmSync(f);
}

const STAR = '20-sword-sound-effects-attacks-and-clashes/sword_clash_-_starninjas_0_files/sword_clash.', FISTS = 'punch/qubodupPunch_files/qubodupPunch/qubodupPunch0', HITS = 'impact/qubodupImpact_files/qubodupImpact/qubodupImpact';
/** Short recordings, by what they are. Steel is cut before it rings out: a long ring sounds like a bell. */
const CLIPS = {
  steel: { files: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `${STAR}${n}.ogg`), filter: 'highpass=f=300,lowpass=f=5200', seconds: 0.2 },
  body: { files: [1, 2, 3, 4, 5].map((n) => `${FISTS}${n}.flac`), filter: 'highpass=f=70,lowpass=f=4200,equalizer=f=260:t=o:w=1.4:g=6', seconds: 0.34 },
  flesh: { files: [1, 2].map((n) => `${HITS}Meat0${n}.flac`), filter: 'lowpass=f=5000', seconds: 0.3 },
  metal: { files: [`${HITS}Metal.flac`], filter: 'lowpass=f=5000', seconds: 0.3 }, stone: { files: [`${HITS}Stone.flac`], filter: 'highpass=f=60,equalizer=f=300:t=o:w=1.5:g=5', seconds: 0.45 }, wood: { files: [`${HITS}Wood.flac`], filter: 'anull', seconds: 0.3 },
};

function clip(file, { filter, seconds }) {
  const cut = `silenceremove=start_periods=1:start_threshold=-38dB,${filter},atrim=0:${seconds},afade=t=out:st=${seconds * 0.35}:d=${seconds * 0.65}:curve=exp`;
  const { stdout } = ffmpeg(['-i', join(raw, file), '-af', cut, '-ac', '1', '-ar', String(RATE), '-f', 's16le', '-']), pcm = new Int16Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.byteLength)), most = pcm.reduce((a, b) => Math.max(a, Math.abs(b)), 1);
  return pcm.map((v) => (v / most) * 29000);
}

function clips() {
  const places = {}, all = [];
  let at = 0;
  for (const [name, recipe] of Object.entries(CLIPS)) places[name] = recipe.files.map((f) => { const pcm = clip(f, recipe), from = at; all.push(Buffer.from(pcm.buffer)); at += pcm.length; return [Number((from / RATE).toFixed(4)), Number((pcm.length / RATE).toFixed(4))]; });
  const body = Buffer.concat(all), head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + body.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(body.length, 40);
  writeFileSync(join(out, 'hits.wav'), Buffer.concat([head, body]));
  writeFileSync('src/audio/clips.json', `${JSON.stringify(places)}\n`);
}

mkdirSync(out, { recursive: true });
clips();
for (const [name, parts] of Object.entries(MUSIC)) piece(name, parts);
console.log(Object.keys(MUSIC).map((n) => `${n} ${Math.round(readFileSync(join(out, `${n}.m4a`)).length / 1024)} KB`).join('\n'), `\nhits ${Math.round(readFileSync(join(out, 'hits.wav')).length / 1024)} KB`);

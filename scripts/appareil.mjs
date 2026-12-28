#!/usr/bin/env node
// Pilote l'appareil Android virtuel et le serveur de développement : c'est ainsi qu'on regarde
// l'application telle qu'elle tourne dans Expo Go, et non dans un navigateur.
//
//   node scripts/appareil.mjs demarrer                  démarre l'appareil virtuel et le serveur s'ils ne tournent pas
//   node scripts/appareil.mjs ouvrir [/chemin?x=1]      ouvre l'application (ou une de ses adresses) dans Expo Go
//   node scripts/appareil.mjs recharger [/chemin]       ferme Expo Go puis rouvre l'application
//   node scripts/appareil.mjs capture sortie.png        photographie l'écran
//   node scripts/appareil.mjs toucher x y               touche un point
//   node scripts/appareil.mjs glisser x1 y1 x2 y2 [ms]  glisse le doigt (300 ms par défaut)
//   node scripts/appareil.mjs appui x y [ms]            appui long (700 ms par défaut)
//   node scripts/appareil.mjs ecrire "texte"            tape du texte dans le champ actif
//   node scripts/appareil.mjs touche retour|entree      touche du système
//   node scripts/appareil.mjs film sortie.mp4 secondes [geste ...]
//        filme l'écran pendant que les gestes se jouent ; un geste s'écrit
//        toucher:x,y   glisser:x1,y1,x2,y2,ms   appui:x,y,ms   attendre:ms
//   node scripts/appareil.mjs planche film.mp4 sortie.jpg [images par seconde] [début] [durée]
//        range les images d'un film côte à côte pour les lire d'un coup d'œil
//   node scripts/appareil.mjs images vider|lire         statistiques d'images du système (fluidité)
//   node scripts/appareil.mjs journal [vider]           erreurs et avertissements du serveur et de l'appareil
//   node scripts/appareil.mjs taille [largeur hauteur]  donne à l'écran les dimensions d'un autre téléphone, en points
//        390 844 pour un iPhone courant, 375 667 pour un petit ; sans argument, l'écran reprend les siennes
//   node scripts/appareil.mjs arreter                   arrête ce que `demarrer` a lancé
//
// Les coordonnées sont en points d'affichage (ceux des styles React Native) : l'écran fait 411 × 914.
//
// Pour travailler à deux en même temps, chacun dans sa copie du projet, le second prend l'autre appareil :
//   APPAREIL=demo_pixel_2 SERIE=emulator-5556 PORT_METRO=8091 node scripts/appareil.mjs demarrer

import { execFileSync, spawn } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sdk = process.env.ANDROID_HOME ?? join(homedir(), 'Android', 'Sdk');
const adb = join(sdk, 'platform-tools', 'adb');
const emulateur = join(sdk, 'emulator', 'emulator');
const APPAREIL = process.env.APPAREIL ?? 'demo_pixel';
const SERIE = process.env.SERIE ?? 'emulator-5554';
const PORT = Number(process.env.PORT_METRO ?? 8090);
const EXPO_GO = 'host.exp.exponent';
const etat = join(racine, '.expo', 'appareil');
const journalServeur = join(etat, 'serveur.log');
const journalAppareil = join(etat, 'appareil.log');
const repere = join(etat, 'repere.json');
// `adb` lit lui-même ANDROID_SERIAL : toutes les commandes visent cet appareil, et lui seul.
process.env.ANDROID_SERIAL = SERIE;
const environnement = { ...process.env, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk, EXPO_NO_TELEMETRY: '1', BROWSER: 'none', NODE_OPTIONS: '--max-old-space-size=4096' };

const sh = (commande, args, options = {}) => execFileSync(commande, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options });
const shell = (...args) => sh(adb, ['shell', ...args]);
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
const tente = (f, defaut = '') => {
  try {
    return f();
  } catch {
    return defaut;
  }
};

function connecte() {
  return new RegExp(`^${SERIE}\\s+device$`, 'm').test(tente(() => sh(adb, ['devices'])));
}
function pret() {
  return connecte() && tente(() => shell('getprop', 'sys.boot_completed')).trim() === '1';
}
function ecoute(port) {
  return tente(() => sh('ss', ['-ltn'])).includes(`:${port} `);
}
function detacher(commande, args, sortie) {
  mkdirSync(etat, { recursive: true });
  const fichier = openSync(sortie, 'a');
  const enfant = spawn(commande, args, { cwd: racine, env: environnement, detached: true, stdio: ['ignore', fichier, fichier] });
  enfant.unref();
  closeSync(fichier);
  return enfant.pid;
}
function lirePids() {
  return tente(() => JSON.parse(readFileSync(join(etat, 'pids.json'), 'utf8')), {});
}
function noterPid(nom, pid) {
  mkdirSync(etat, { recursive: true });
  writeFileSync(join(etat, 'pids.json'), JSON.stringify({ ...lirePids(), [nom]: pid }));
}

/** Densité de l'écran : les gestes se donnent en points, le système les attend en pixels. */
let echelleConnue = 0;
function echelle() {
  if (!echelleConnue) {
    // Une densité imposée par `taille` s'affiche après celle d'origine : c'est elle qui compte.
    const lue = shell('wm', 'density');
    echelleConnue = Number((/Override density: (\d+)/.exec(lue) ?? /(\d+)/.exec(lue))?.[1] ?? 420) / 160;
  }
  return echelleConnue;
}
const px = (v) => String(Math.round(Number(v) * echelle()));

/** Donne à l'écran les dimensions d'un autre téléphone, en points ; sans argument, il reprend les siennes. */
function taille(largeur, hauteur) {
  if (!largeur || !hauteur) {
    shell('wm', 'size', 'reset');
    shell('wm', 'density', 'reset');
    console.log("écran : dimensions d'origine");
    return;
  }
  const [, pixels] = /Physical size: (\d+)x\d+/.exec(shell('wm', 'size')) ?? [];
  if (!pixels) throw new Error("écran : taille d'origine illisible");
  const densite = Math.round((Number(pixels) / Number(largeur)) * 160);
  shell('wm', 'size', `${pixels}x${Math.round((Number(hauteur) * densite) / 160)}`);
  shell('wm', 'density', String(densite));
  console.log(`écran : ${largeur} × ${hauteur} points`);
}

async function demarrer() {
  if (!connecte()) {
    rmSync(journalAppareil, { force: true });
    noterPid('appareil', detacher(emulateur, ['-avd', APPAREIL, '-port', SERIE.replace('emulator-', ''), '-no-window', '-gpu', 'host', '-no-audio', '-no-boot-anim', '-no-snapshot', '-no-metrics'], journalAppareil));
    console.log('appareil virtuel : démarrage…');
  }
  for (let i = 0; i < 90 && !pret(); i += 1) await dormir(2000);
  if (!pret()) throw new Error('appareil virtuel : pas prêt après 3 minutes (voir .expo/appareil/appareil.log)');
  console.log('appareil virtuel : prêt');
  sh(adb, ['reverse', `tcp:${PORT}`, `tcp:${PORT}`]);
  if (!ecoute(PORT)) {
    rmSync(journalServeur, { force: true });
    noterPid('serveur', detacher('npx', ['expo', 'start', '--port', String(PORT)], journalServeur));
    for (let i = 0; i < 60 && !ecoute(PORT); i += 1) await dormir(1000);
    if (!ecoute(PORT)) throw new Error('serveur : pas prêt après une minute (voir .expo/appareil/serveur.log)');
    console.log(`serveur de développement : lancé sur le port ${PORT}`);
  } else console.log(`serveur de développement : déjà sur le port ${PORT}`);
}

/** Les trois réglages en fin d'adresse sont ceux qu'Expo ajoute lui-même : pas de menu d'accueil ni de bouton flottant par-dessus l'application. */
function adresse(chemin = '') {
  const suite = chemin.replace(/^\//, '');
  const reglages = '__expo_disable_fab=1&__expo_disable_auto_launch=1&__expo_disable_onboarding=1';
  return `exp://127.0.0.1:${PORT}${suite ? `/--/${suite}` : ''}${suite.includes('?') ? '&' : '?'}${reglages}`;
}
function ouvrir(chemin) {
  if (!tente(() => shell('pm', 'list', 'packages', EXPO_GO)).includes(EXPO_GO)) {
    throw new Error("Expo Go n'est pas installé sur cet appareil virtuel : `adb -s " + SERIE + ' install <paquet Expo Go>`, ou lancer une fois `npx expo start --port ' + PORT + ' --android`.');
  }
  sh(adb, ['reverse', `tcp:${PORT}`, `tcp:${PORT}`]);
  // L'adresse passe entre apostrophes : sans elles, le shell de l'appareil couperait à la première esperluette.
  shell('am', 'start', '-a', 'android.intent.action.VIEW', '-d', `'${adresse(chemin)}'`, EXPO_GO);
}
async function recharger(chemin) {
  shell('am', 'force-stop', EXPO_GO);
  await dormir(600);
  ouvrir(chemin);
}

function geste(nom, valeurs) {
  const [a, b, c, d, e] = valeurs;
  if (nom === 'toucher') shell('input', 'tap', px(a), px(b));
  else if (nom === 'glisser') shell('input', 'swipe', px(a), px(b), px(c), px(d), String(e ?? 300));
  else if (nom === 'appui') shell('input', 'swipe', px(a), px(b), px(a), px(b), String(c ?? 700));
  else throw new Error(`geste inconnu : ${nom}`);
}

async function film(sortie, secondes, gestes) {
  const duree = Math.min(170, Math.max(1, Math.ceil(Number(secondes))));
  const distant = '/sdcard/film-appareil.mp4';
  const prise = spawn(adb, ['shell', 'screenrecord', '--time-limit', String(duree), '--bit-rate', '12000000', distant], { stdio: 'ignore' });
  const fini = new Promise((ok) => prise.on('exit', ok));
  await dormir(900);
  for (const g of gestes) {
    const [nom, suite = ''] = g.split(':');
    const valeurs = suite.split(',').filter(Boolean);
    if (nom === 'attendre') await dormir(Number(valeurs[0] ?? 500));
    else geste(nom, valeurs);
  }
  await fini;
  await dormir(400);
  sh(adb, ['pull', distant, resolve(sortie)]);
  shell('rm', '-f', distant);
  console.log(`film : ${resolve(sortie)}`);
}

function planche(source, sortie, parSeconde = '4', debut = '0', duree = '') {
  const colonnes = 6;
  const totale = Number(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', resolve(source)]).trim()) || 1;
  const vue = Math.max(0.2, duree ? Number(duree) : totale - Number(debut));
  const lignes = Math.max(1, Math.ceil((vue * Number(parSeconde)) / colonnes));
  const args = ['-loglevel', 'error', '-y', '-ss', debut];
  if (duree) args.push('-t', duree);
  args.push('-i', resolve(source), '-vf', `fps=${parSeconde},scale=240:-1,tile=${colonnes}x${lignes}:padding=6:color=white`, '-frames:v', '1', '-q:v', '4', resolve(sortie));
  sh('ffmpeg', args);
  console.log(`planche : ${resolve(sortie)} (${parSeconde} images par seconde, lues de gauche à droite puis de haut en bas)`);
}

function images(action) {
  if (action === 'vider') {
    shell('dumpsys', 'gfxinfo', EXPO_GO, 'reset');
    console.log('statistiques remises à zéro');
    return;
  }
  const brut = shell('dumpsys', 'gfxinfo', EXPO_GO);
  const lire = (motif) => motif.exec(brut)?.[1] ?? '?';
  console.log(
    [
      `images dessinées : ${lire(/Total frames rendered: (\d+)/)}`,
      `images en retard : ${lire(/Janky frames: (\d+ \([\d.]+%\))/)}`,
      `durée d'une image : médiane ${lire(/50th percentile: (\d+)ms/)} ms, 90 % sous ${lire(/90th percentile: (\d+)ms/)} ms, 95 % sous ${lire(/95th percentile: (\d+)ms/)} ms, 99 % sous ${lire(/99th percentile: (\d+)ms/)} ms`,
      "(appareil virtuel : ces chiffres servent à comparer deux versions entre elles, pas à prédire un vrai téléphone)",
    ].join('\n'),
  );
}

function journal(action) {
  mkdirSync(etat, { recursive: true });
  if (action === 'vider') {
    writeFileSync(repere, JSON.stringify({ serveur: existsSync(journalServeur) ? statSync(journalServeur).size : 0 }));
    tente(() => sh(adb, ['logcat', '-c']));
    console.log('journal : repère posé');
    return;
  }
  const depuis = tente(() => JSON.parse(readFileSync(repere, 'utf8')).serveur, 0);
  const texte = existsSync(journalServeur) ? readFileSync(journalServeur).subarray(depuis).toString('utf8') : '';
  // eslint-disable-next-line no-control-regex
  const propre = texte.replace(/\u001b\[[0-9;]*m/g, '');
  const blocs = propre.split(/\n(?=\s*(?:WARN|ERROR|LOG|INFO|DEBUG|Android Bundl|Web Bundl|iOS Bundl))/);
  const graves = blocs.filter((b) => /^\s*(WARN|ERROR)/.test(b) || /Bundling failed|SyntaxError|Unable to resolve/.test(b));
  const compte = new Map();
  for (const b of graves) {
    const cle = b.trim().split('\n').slice(0, 14).join('\n');
    compte.set(cle, (compte.get(cle) ?? 0) + 1);
  }
  console.log(`serveur : ${graves.length} erreur(s) ou avertissement(s) depuis le repère`);
  for (const [bloc, n] of compte) console.log(`--- ${n} fois\n${bloc}`);
  // Une erreur levée dans le fil d'affichage n'arrive pas au serveur : elle n'existe que dans le journal du système,
  // sous l'étiquette « unknown:ReactNative », que les filtres de logcat ne savent pas nommer.
  const natif = tente(() => sh(adb, ['logcat', '-d', '-v', 'brief', '*:W'], { maxBuffer: 64 * 1024 * 1024 }))
    .split('\n')
    .filter((l) => /^(E|F)\/(AndroidRuntime|ReactNative|unknown:ReactNative)|^[WEF]\/ReactNativeJS/.test(l));
  console.log(`appareil : ${natif.length} ligne(s) d'erreur`);
  if (natif.length) console.log(natif.slice(-40).join('\n'));
}

function arreter() {
  const pids = lirePids();
  for (const nom of ['serveur', 'appareil']) {
    if (!pids[nom]) continue;
    if (nom === 'appareil') tente(() => sh(adb, ['emu', 'kill']));
    tente(() => process.kill(-pids[nom]));
    tente(() => process.kill(pids[nom]));
    console.log(`${nom} : arrêté`);
  }
  rmSync(join(etat, 'pids.json'), { force: true });
}

const [commande, ...args] = process.argv.slice(2);
try {
  if (commande === 'demarrer') await demarrer();
  else if (commande === 'taille') taille(args[0], args[1]);
  else if (commande === 'ouvrir') ouvrir(args[0]);
  else if (commande === 'recharger') await recharger(args[0]);
  else if (commande === 'capture') {
    writeFileSync(resolve(args[0] ?? 'capture.png'), execFileSync(adb, ['exec-out', 'screencap', '-p'], { maxBuffer: 64 * 1024 * 1024 }));
    console.log(`capture : ${resolve(args[0] ?? 'capture.png')}`);
  } else if (commande === 'toucher' || commande === 'glisser' || commande === 'appui') geste(commande, args);
  else if (commande === 'ecrire') shell('input', 'text', `'${(args[0] ?? '').replace(/ /g, '%s').replace(/'/g, '')}'`);
  else if (commande === 'touche') shell('input', 'keyevent', args[0] === 'entree' ? '66' : '4');
  else if (commande === 'film') await film(args[0], args[1], args.slice(2));
  else if (commande === 'planche') planche(args[0], args[1], args[2], args[3], args[4]);
  else if (commande === 'images') images(args[0]);
  else if (commande === 'journal') journal(args[0]);
  else if (commande === 'arreter') arreter();
  else {
    console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 24).join('\n').replace(/^\/\/ ?/gm, ''));
    process.exitCode = commande ? 1 : 0;
  }
} catch (erreur) {
  console.error(String(erreur?.stderr || erreur?.message || erreur).trim());
  process.exitCode = 1;
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { vibrer } from '@/composants/vibrer';
import { borner, doux, partie, rebond, sortieDouce } from '@/dessin/calculs';
import { PANNEAU_NUIT, niveauDuQuai, type Marges } from '@/dessin/gare/miseEnPage';
import { caseEn, enLettres } from '@/dessin/gare/palettes';
import { libelleLong, majoration, nuitsAVenir } from '@/domaine/calendrier';
import { DESTINATIONS, type Ville } from '@/domaine/destinations';
import { VOYAGEURS_MAX } from '@/domaine/etapes';
import { heure } from '@/domaine/heures';
import { phaseDeLaLune } from '@/domaine/lune';
import { euros, prixDuVoyage } from '@/domaine/tarifs';
import { aujourdhui } from '@/etat/aujourdhui';
import { useParcours } from '@/etat/parcours';
import { couleurs, voile } from '@/theme/couleurs';
import { corps, textes } from '@/theme/textes';

import type { Passage, ProprietesDeScene } from './contrat';
import { Envol } from './nuit/Envol';
import { Gare } from './nuit/Gare';
import { Reglette } from './nuit/Reglette';
import { Rideau } from './nuit/Rideau';
import { ARRIVEE, arrivee } from './nuit/temps';

export const PASSAGE: Passage = ARRIVEE;

const VOIES: Record<Ville, number> = { vienne: 7, berlin: 4, venise: 9, rome: 2, barcelone: 5, copenhague: 3, prague: 6 };
/** Le temps qu'il faut à la toile du quai pour paraître après son montage, en millisecondes. */
const ATTENTE = 120;
const MARCHE = { duration: 1900, easing: Easing.linear, reduceMotion: ReduceMotion.Never } as const;

/**
 * La scène se monte en trois temps : le rideau d'abord, si léger qu'il part avec le doigt, puis le quai, puis les commandes.
 * Au retour de la voiture, tout est là d'emblée.
 */
export function Nuit(proprietes: ProprietesDeScene) {
  const { entree, sortie, active, largeur, hauteur, reduit } = proprietes;
  const marges = useSafeAreaInsets();
  const [auRetour] = useState(() => sortie.get() > 0);
  const [pret, setPret] = useState(auRetour);
  // Monter le quai fige l'écran un instant : on attend que le rideau soit presque en place, où cela ne se voit pas.
  useEffect(() => {
    const attente = setTimeout(() => setPret(true), 220);
    return () => clearTimeout(attente);
  }, []);
  return (
    <View style={styles.plein} pointerEvents={active ? 'auto' : 'none'} collapsable={false}>
      <Rideau entree={entree} largeur={largeur} horizon={niveauDuQuai(hauteur, marges) - 12} reduit={reduit} />
      {pret ? <SurLeQuai {...proprietes} marges={marges} auRetour={auRetour} /> : null}
      {auRetour || reduit ? null : <Envol largeur={largeur} horizon={niveauDuQuai(hauteur, marges)} />}
    </View>
  );
}

function SurLeQuai({ entree: passage, sortie, active, largeur, hauteur, ville, reduit, continuer, revenir, marges, auRetour }: ProprietesDeScene & { marges: Marges; auRetour: boolean }) {
  // Le quai compte son arrivée à partir du moment où il est monté : un téléphone lent n'en perd pas le début.
  const propre = useSharedValue(auRetour ? 1 : 0);
  const entree = useDerivedValue(() => Math.min(propre.get(), passage.get()));
  useEffect(() => {
    if (!auRetour) propre.set(withDelay(ATTENTE, withTiming(1, { duration: 1000 * PASSAGE.aller, easing: Easing.linear, reduceMotion: ReduceMotion.Never }), ReduceMotion.Never));
  }, [auRetour, propre]);
  const destination = DESTINATIONS[ville];
  const cle = useParcours((p) => p.nuit);
  const voyageurs = useParcours((p) => p.voyageurs);
  const confort = useParcours((p) => p.confort);
  const { choisirNuit, changerVoyageurs } = useParcours.getState();

  const nuits = useMemo(() => nuitsAVenir(aujourdhui()), []);
  const choisie = Math.max(0, nuits.findIndex((n) => n.cle === cle));
  const nuit = nuits[choisie];
  useEffect(() => {
    // Une nuit passée ou trop lointaine (adresse ancienne) devient la première à venir.
    if (nuit && nuit.cle !== cle) choisirNuit(nuit.cle);
  }, [choisirNuit, cle, nuit]);

  // Le confort se choisit à l'étape suivante : le tableau annonce le prix du siège.
  const prixDuSiege = (n: number, voy: number) => {
    const date = nuits[n];
    return prixDuVoyage({ base: destination.prix.siege, voyageurs: voy, majoration: date ? majoration(date) : 1, options: [] }).total;
  };
  const prix = nuits.map((_, i) => prixDuSiege(i, 1));
  /** Le tableau pour chaque nuit et chaque nombre de voyageurs : le fil d'affichage n'a plus qu'à lire. */
  const affiches = useMemo(() => {
    const [h, m] = [Math.floor(destination.depart / 60), destination.depart % 60];
    const ligne = caseEn(destination.nom, 10) + caseEn(`${h}:${String(m).padStart(2, '0')}`, 5) + VOIES[ville];
    return nuits.map((n) => {
      const mois = n.nomDuMois === 'juillet' ? 'JUL' : n.nomDuMois === 'juin' ? 'JUN' : caseEn(n.nomDuMois, 3);
      const date = `${caseEn(n.jourCourt, 3)} ${String(n.jour).padStart(2, '0')} ${mois}`;
      return Array.from({ length: VOYAGEURS_MAX }, (_, i) => {
        const { total } = prixDuVoyage({ base: destination.prix.siege, voyageurs: i + 1, majoration: majoration(n), options: [] });
        return enLettres(ligne + date + caseEn(`${total} €`, 5, true) + (i + 1));
      });
    });
  }, [destination, nuits, ville]);

  const [commande, setCommande] = useState(auRetour);
  useEffect(() => {
    const attente = setTimeout(() => setCommande(true), 550);
    return () => clearTimeout(attente);
  }, []);

  const position = useSharedValue(choisie);
  const veillee = useSharedValue(0);
  const combien = useSharedValue(voyageurs);
  const texte = useSharedValue<number[] | null>(null);
  const derniere = nuits.length - 1;
  useAnimatedReaction(
    () => (auRetour || entree.get() > 0.55 ? 10 * Math.round(borner(position.get(), 0, derniere)) + combien.get() : -1),
    (code, avant) => {
      if (code === avant || code < 0) return;
      texte.set(affiches[Math.floor(code / 10)]?.[(code % 10) - 1] ?? null);
      if (avant !== null && avant >= 0) scheduleOnRN(vibrer, 'leger');
    },
  );

  const [p0, p1, p2, p3] = [useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const [s0, s1, s2, s3] = [useSharedValue(1), useSharedValue(1), useSharedValue(1), useSharedValue(1)];
  // eslint-disable-next-line react-hooks/exhaustive-deps -- des valeurs partagées : toujours les mêmes
  const [presences, sens] = useMemo(() => [[p0, p1, p2, p3], [s0, s1, s2, s3]] as const, []);
  const faireVenir = useCallback(
    (de: number, vers: number, attente: number) => {
      for (let i = Math.min(de, vers); i < Math.max(de, vers); i += 1) {
        const vient = vers > de;
        const presence = presences[i];
        if (!presence) continue;
        sens[i]?.set(withTiming(vient ? 1 : -1, { duration: 160, reduceMotion: ReduceMotion.Never }));
        const chemin = Math.abs((vient ? 1 : 0) - presence.get());
        // Celui qui attend loin sur le quai marche plus longtemps ; tous vont du même pas.
        const duree = MARCHE.duration * chemin * (1.12 - 0.16 * i);
        presence.set(withDelay(attente + (i - Math.min(de, vers)) * 260, withTiming(vient ? 1 : 0, { ...MARCHE, duration: duree }), ReduceMotion.Never));
      }
    },
    [presences, sens],
  );
  useEffect(() => {
    const n = useParcours.getState().voyageurs;
    if (auRetour) for (let i = 0; i < n; i += 1) presences[i]?.set(1);
    else faireVenir(0, n, ATTENTE + 850);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois, à l'arrivée sur le quai
  }, []);

  const changer = (pas: 1 | -1) => {
    // Le magasin, pas le dernier rendu : deux touchers rapprochés partiraient sinon du même nombre.
    const avant = useParcours.getState().voyageurs;
    const n = avant + pas;
    if (n < 1 || n > VOYAGEURS_MAX) return;
    faireVenir(avant, n, 0);
    combien.set(n);
    vibrer('leger');
    changerVoyageurs(n);
  };
  const choisir = useCallback(
    (rang: number) => {
      const n = nuits[rang];
      if (n && n.cle !== useParcours.getState().nuit) choisirNuit(n.cle);
    },
    [choisirNuit, nuits],
  );

  const panneau = useAnimatedStyle(() => {
    const arrive = reduit ? entree.get() : sortieDouce(arrivee(entree.get(), 0.85, 1.4));
    // Dès qu'on monte à bord, les commandes s'en vont : tout l'écran est au soir qui tombe.
    const part = doux(partie(sortie.get(), 0.01, 0.13));
    return { opacity: reduit ? arrive * (1 - sortie.get()) : 1, transform: [{ translateY: reduit ? 0 : (1 - arrive + part) * (PANNEAU_NUIT + marges.bottom + 20) }] };
  });
  const entete = useAnimatedStyle(() => {
    const t = reduit ? entree.get() : arrivee(entree.get(), 0.6, 1.1);
    return { opacity: t * (1 - partie(sortie.get(), 0.02, 0.12)), transform: [{ translateX: -50 * (1 - rebond(t, 0.6)) }] };
  });

  const lune = nuit ? phaseDeLaLune(nuit.annee, nuit.mois, nuit.jour).nom : '';
  const total = nuit ? prixDuSiege(choisie, voyageurs) : 0;
  return (
    <>
      <Gare
        largeur={largeur}
        hauteur={hauteur}
        marges={marges}
        reduit={reduit}
        nuits={nuits}
        confort={confort}
        depart={destination.depart}
        dejaEcrit={auRetour}
        passage={passage}
        entree={entree}
        sortie={sortie}
        position={position}
        veillee={veillee}
        texte={texte}
        presences={presences}
        sens={sens}
      />
      <View
        accessible
        accessibilityLabel={`Départ pour ${destination.nom} à ${heure(destination.depart)}, voie ${VOIES[ville]}. ${nuit ? libelleLong(nuit) : ''}, ${voyageurs} voyageur${voyageurs > 1 ? 's' : ''}, dès ${euros(total)}.`}
        pointerEvents="none"
        style={[styles.lecture, { top: marges.top + 60 }]}
      />

      <Animated.View style={[styles.entete, { top: marges.top + 6 }, entete]}>
        <Pressable onPress={revenir} accessibilityRole="button" accessibilityLabel="Revenir à la destination" style={styles.rond}>
          <View style={styles.chevron} />
        </Pressable>
        <Text style={[largeur < 370 ? corps('titre', 17) : textes.sousTitre, styles.clair, styles.titre]} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
          Quelle nuit partez-vous ?
        </Text>
      </Animated.View>

      {commande ? (
      <Animated.View style={[styles.panneau, { height: PANNEAU_NUIT + marges.bottom, paddingBottom: marges.bottom + 14 }, panneau]}>
        <View style={styles.commandes}>
          <Text style={[textes.petit, styles.legende]} numberOfLines={1} maxFontSizeMultiplier={1.15}>
            {nuit ? `Nuit du ${libelleLong(nuit)} · ${lune}` : ''}
          </Text>
          <Reglette nuits={nuits} prix={prix} choisie={choisie} largeur={largeur} position={position} veillee={veillee} active={active} choisir={choisir} />
          <View style={styles.voyageurs}>
            <Bouton signe="moins" nom="Retirer un voyageur" inactif={voyageurs <= 1} presser={() => changer(-1)} />
            <Text style={[textes.bouton, styles.clair, styles.combien]} accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.2}>
              {voyageurs} voyageur{voyageurs > 1 ? 's' : ''}
            </Text>
            <Bouton signe="plus" nom="Ajouter un voyageur" inactif={voyageurs >= VOYAGEURS_MAX} presser={() => changer(1)} />
          </View>
          <Pressable
            style={styles.bouton}
            onPress={() => {
              vibrer('net');
              scheduleOnUI(continuer);
            }}
            accessibilityRole="button"
            accessibilityLabel="Monter à bord"
          >
            <Text style={[textes.bouton, styles.sombre]} maxFontSizeMultiplier={1.2}>
              Monter à bord
            </Text>
          </Pressable>
        </View>
      </Animated.View>
      ) : null}
    </>
  );
}

function Bouton({ signe, nom, inactif, presser }: { signe: 'plus' | 'moins'; nom: string; inactif: boolean; presser: () => void }) {
  return (
    <Pressable
      onPress={presser}
      disabled={inactif}
      accessibilityRole="button"
      accessibilityLabel={nom}
      accessibilityState={{ disabled: inactif }}
      style={({ pressed }) => [styles.signe, inactif && styles.eteint, pressed && styles.presse]}
    >
      <View style={styles.barre} />
      {signe === 'plus' ? <View style={[styles.barre, styles.debout]} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  plein: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  lecture: { position: 'absolute', left: 14, right: 14, height: 120 },
  entete: { position: 'absolute', left: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rond: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: voile(couleurs.nuit, 0.6), borderWidth: 1, borderColor: voile(couleurs.acier, 0.5) },
  chevron: { width: 12, height: 12, marginLeft: 5, borderLeftWidth: 2.4, borderBottomWidth: 2.4, borderColor: couleurs.creme, transform: [{ rotate: '45deg' }] },
  titre: { flexShrink: 1, paddingHorizontal: 4 },
  clair: { color: couleurs.creme },
  sombre: { color: couleurs.nuit },
  panneau: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#111736', borderTopLeftRadius: 26, borderTopRightRadius: 26, borderTopWidth: 1, borderColor: voile(couleurs.acier, 0.35) },
  commandes: { flex: 1, justifyContent: 'space-between', paddingTop: 12 },
  legende: { color: couleurs.acier, textAlign: 'center', paddingHorizontal: 16 },
  voyageurs: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  combien: { minWidth: 122, textAlign: 'center' },
  signe: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1.6, borderColor: couleurs.or },
  eteint: { opacity: 0.35 },
  presse: { backgroundColor: voile(couleurs.or, 0.25) },
  barre: { position: 'absolute', width: 18, height: 2.6, borderRadius: 2, backgroundColor: couleurs.or },
  debout: { transform: [{ rotate: '90deg' }] },
  bouton: { minHeight: 56, marginHorizontal: 20, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.or },
});

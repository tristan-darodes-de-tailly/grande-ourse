import { Canvas, Circle, Group, Path, Skia } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';

import type { Billet } from '@/domaine/billets';
import { couleurs, voile } from '@/theme/couleurs';
import { corps } from '@/theme/textes';

import { detailler } from './contenu';
import { CHARIOT, ETOILES, GABARIT, GUILLOCHE, hauteurDuBillet, papier, PERFORATION, POINTILLES } from './papier';

const MARGE = 8;
/** Vu de dos, le contour du papier s'inverse : le poinçon passe de l'autre côté. */
const DE_DOS = [{ translateX: GABARIT.largeur }, { scaleX: -1 }];
const BANDE = Skia.Path.Rect(Skia.XYWHRect(0, 0, GABARIT.largeur, 44));

/** Le verso d'un billet composté : le compte ligne à ligne, et les arrêts de la nuit. Son contenu change sans que rien se recrée. */
export const VersoDuBillet = memo(function VersoDuBillet({ billet, largeur }: { billet: Billet; largeur: number }) {
  const k = largeur / GABARIT.largeur;
  const detail = useMemo(() => detailler(billet), [billet]);
  const forme = papier(true);
  const t = (famille: 'titre' | 'titreFort' | 'texte' | 'texteFort' | 'chiffre', taille: number, couleur: string = couleurs.encre): TextStyle => ({ ...corps(famille, taille * k, 1.3), color: couleur });
  const pas = (GABARIT.hauteur - PERFORATION - 38) / Math.max(1, detail.arrets.length - 1);
  // Le filigrane occupe ce que le compte laisse libre, sans jamais passer dessous.
  const sousLeCompte = 92 + 27 * detail.compte.length;
  const ampleur = Math.max(0, Math.min(3.2, (PERFORATION - sousLeCompte) / 40));
  return (
    <View
      style={{ width: largeur, height: hauteurDuBillet(largeur) }}
      accessible
      accessibilityLabel={`Détail du billet ${billet.numero}, émis le ${detail.emis}. ${detail.compte.map((l) => `${l.nom} ${l.montant}`).join(', ')}. Total ${detail.total}. Arrêts : ${detail.arrets.map((a) => `${a.nom} ${a.heure}`).join(', ')}`}
    >
      <Canvas style={{ position: 'absolute', left: -MARGE * k, right: -MARGE * k, top: -MARGE * k, bottom: -MARGE * k }} pointerEvents="none">
        <Group transform={[{ scale: k }, { translateX: MARGE }, { translateY: MARGE }]}>
          <Group transform={DE_DOS}>
            <Group transform={[{ translateY: 5 }]}>
              <Path path={forme} color={voile('#05070F', 0.38)} />
            </Group>
            <Path path={forme} color="#F1E6CD" />
            <Group clip={forme}>
              <Path path={GUILLOCHE} style="stroke" strokeWidth={0.6} color="#DFCDA9" />
              <Path path={BANDE} color={couleurs.prune} />
            </Group>
          </Group>
          <Group transform={[{ translateX: GABARIT.largeur / 2 - 45 * ampleur }, { translateY: sousLeCompte + (PERFORATION - sousLeCompte) / 2 - 30 * ampleur }, { scale: ampleur }]}>
            <Path path={CHARIOT} style="stroke" strokeWidth={0.7} color="#D9C59A" />
            <Path path={ETOILES} color="#D9C59A" />
          </Group>
          <Group transform={[{ translateX: 212 }, { translateY: -4 }, { scale: 0.86 }]}>
            <Path path={CHARIOT} style="stroke" strokeWidth={1} color={voile(couleurs.or, 0.6)} />
            <Path path={ETOILES} color={couleurs.or} />
          </Group>
          <Path path={POINTILLES} color="#B9A684" />
          <Group transform={[{ translateX: 27 }, { translateY: PERFORATION + 19 }]}>
            <Path path={`M0 0V${pas * (detail.arrets.length - 1)}`} style="stroke" strokeWidth={2} color={couleurs.signal} />
            {detail.arrets.map((a, i) => (
              <Circle key={a.nom} cx={0} cy={i * pas} r={i === 0 || i === detail.arrets.length - 1 ? 5 : 3.4} color={couleurs.signal} />
            ))}
          </Group>
        </Group>
      </Canvas>

      <View style={[styles.tete, { left: 14 * k, height: 44 * k }]}>
        <Text style={[t('titre', 17, couleurs.creme), styles.serif]} maxFontSizeMultiplier={1}>Le détail</Text>
      </View>
      <View style={[styles.bloc, { left: 18 * k, right: 18 * k, top: 56 * k, gap: 7 * k }]}>
        <View style={styles.rangee}>
          <Text style={t('texte', 11, couleurs.encrePale)} maxFontSizeMultiplier={1}>Billet {billet.numero}</Text>
          <Text style={t('texte', 11, couleurs.encrePale)} maxFontSizeMultiplier={1}>émis le {detail.emis}</Text>
        </View>
        {detail.compte.map((l) => (
          <View key={l.nom} style={[styles.rangee, styles.filet]}>
            <Text style={t('texteFort', 13)} maxFontSizeMultiplier={1}>{l.nom}</Text>
            <Text style={t('chiffre', 13)} maxFontSizeMultiplier={1}>{l.montant}</Text>
          </View>
        ))}
        <View style={styles.rangee}>
          <Text style={[t('titre', 17), styles.serif, styles.retrait]} maxFontSizeMultiplier={1}>Total</Text>
          <Text style={[t('titreFort', 22), styles.serif, styles.retrait]} maxFontSizeMultiplier={1}>{detail.total}</Text>
        </View>
      </View>
      {detail.arrets.map((a, i) => (
        <View key={a.nom} style={[styles.arret, { left: 44 * k, right: 18 * k, top: (PERFORATION + 19 + i * pas - 9) * k }]}>
          <Text style={t('texteFort', 11.5)} maxFontSizeMultiplier={1}>{a.nom}</Text>
          <Text style={t('chiffre', 11.5)} maxFontSizeMultiplier={1}>{a.heure}</Text>
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  tete: { position: 'absolute', justifyContent: 'center' },
  serif: { paddingHorizontal: 4 },
  bloc: { position: 'absolute' },
  rangee: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  filet: { borderBottomWidth: 1, borderBottomColor: '#D8C6A0' },
  retrait: { marginHorizontal: -4 },
  arret: { position: 'absolute', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});

import { Group, Path } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { borner } from '@/dessin/calculs';
import { ToileFixe } from '@/dessin/ToileFixe';
import { texteDuCode, type Billet } from '@/domaine/billets';
import { couleurs, voile } from '@/theme/couleurs';
import { corps, corpsPourTenir } from '@/theme/textes';

import { imprimer } from './contenu';
import { casesDuCode, CHARIOT, CODE, ATTENTE, BANDEAU, ETOILES, FOND_DU_CODE, GABARIT, GUILLOCHE, hauteurDuBillet, papier, POINTILLES, TAMPON } from './papier';

interface Props {
  billet: Billet;
  /** La hauteur en découle : voir `hauteurDuBillet`. */
  largeur: number;
  /** Composté : trou en étoile, tampon dateur et code à scanner. Sinon, la souche attend son passage dans la machine. */
  composte: boolean;
  /** Frappe du tampon, de 0 (encore en l'air) à 1 (posé). Absente, le tampon est posé. */
  frappe?: SharedValue<number>;
  /** Faux : le papier, le bandeau et le trajet seulement, vite montés, pour un billet dont le reste est encore caché. */
  entier?: boolean;
  /** Ce que fait un lecteur d'écran en activant le billet, et le nom de cette action. La fonction doit rester la même d'un rendu à l'autre. */
  activer?: () => void;
  action?: string;
}

/** Marge de la toile autour du papier : l'ombre portée y déborde. */
const MARGE = 8;

/**
 * Le recto d'un billet : le trajet, la place, le total, et la souche avec son code. Il ne sait rien de la scène qui le montre ;
 * on le déplace, l'incline ou le retourne en l'enveloppant dans une vue animée.
 */
export const BilletImprime = memo(function BilletImprime({ billet, largeur, composte, frappe, entier = true, activer, action }: Props) {
  const k = largeur / GABARIT.largeur;
  const texte = useMemo(() => imprimer(billet), [billet]);
  const code = useMemo(() => (entier ? casesDuCode(texteDuCode(billet)) : null), [billet, entier]);
  const forme = papier(composte);
  const t = (famille: 'titre' | 'titreFort' | 'texte' | 'texteFort' | 'chiffre', taille: number, couleur: string = couleurs.encre): TextStyle => ({ ...corps(famille, taille * k, 1.3), color: couleur });
  const nomDeVille = corpsPourTenir(texte.ville, 128, 25);
  const lu = `Billet ${billet.numero}, de Paris à ${texte.ville}, ${texte.date}, départ ${texte.depart}, arrivée ${texte.arrivee}, voiture ${texte.voiture}, ${texte.places}, options : ${texte.options}, total ${texte.total}${composte ? ', composté' : ''}`;

  return (
    <View style={{ width: largeur, height: hauteurDuBillet(largeur) }} accessible accessibilityLabel={lu} accessibilityActions={activer ? [{ name: 'activate', label: action }] : undefined} onAccessibilityAction={activer}>
      <ToileFixe style={{ position: 'absolute', left: -MARGE * k, right: -MARGE * k, top: -MARGE * k, bottom: -MARGE * k }} pointerEvents="none">
        <Group transform={[{ scale: k }, { translateX: MARGE }, { translateY: MARGE }]}>
          <Group transform={[{ translateY: 5 }]}>
            <Path path={forme} color={voile('#05070F', 0.38)} />
          </Group>
          <Path path={forme} color={couleurs.creme} />
          <Group clip={forme}>
            <Path path={GUILLOCHE} style="stroke" strokeWidth={0.6} color="#E6D6B8" />
            <Path path={BANDEAU} color={couleurs.indigo} />
            <Path path={CHARIOT} style="stroke" strokeWidth={1} color={voile(couleurs.or, 0.6)} />
            <Path path={ETOILES} color={couleurs.or} />
          </Group>
          <Path path={POINTILLES} color="#B9A684" />
          {!code ? null : composte ? (
            <>
              <Path path={FOND_DU_CODE} color="#FFFDF6" />
              <Path path={code} color={couleurs.encre} antiAlias={false} />
            </>
          ) : (
            <Path path={ATTENTE} style="stroke" strokeWidth={1.4} color="#C9B793" />
          )}
        </Group>
      </ToileFixe>

      <Pose k={k} x={86} y={11}>
        <Text style={[t('titre', 18, couleurs.creme), styles.serif]} maxFontSizeMultiplier={1}>Grande Ourse</Text>
        <Text style={[t('texte', 10.5, couleurs.or), styles.serif]} maxFontSizeMultiplier={1}>trains de nuit</Text>
      </Pose>
      <Pose k={k} droite={16} y={22}>
        <Text style={t('chiffre', 11, couleurs.creme)} maxFontSizeMultiplier={1}>{billet.numero}</Text>
      </Pose>

      <Pose k={k} x={12} y={70}>
        <Text style={[t('titreFort', 25), styles.serif]} maxFontSizeMultiplier={1}>Paris</Text>
        <Text style={[t('chiffre', 14), styles.serif]} maxFontSizeMultiplier={1}>{texte.depart}</Text>
      </Pose>
      <View style={[styles.fleche, { left: 102 * k, top: 85 * k, width: 34 * k }]}>
        <View style={styles.hampe} />
        <View style={styles.pointe} />
      </View>
      <Pose k={k} droite={12} y={70} alignee>
        <Text style={[t('titreFort', nomDeVille), { lineHeight: Math.ceil(25 * k * 1.3) }, styles.serif]} maxFontSizeMultiplier={1}>{texte.ville}</Text>
        <Text style={[t('chiffre', 14), styles.serif]} maxFontSizeMultiplier={1}>{texte.arrivee}</Text>
      </Pose>

      {!entier ? null : <View style={[styles.lignes, { left: 16 * k, right: 16 * k, top: 137 * k, gap: 13 * k }]}>
        <View style={styles.rangee}>
          <Case nom="Nuit du" valeur={texte.date} t={t} />
          <Case nom="Voyageurs" valeur={texte.voyageurs} t={t} aDroite />
        </View>
        <View style={styles.rangee}>
          <Case nom="Places" valeur={texte.places} t={t} />
          <Case nom="Voiture" valeur={texte.voiture} t={t} aDroite />
        </View>
        <View style={styles.rangee}>
          <View style={styles.souple}>
            <Text style={t('texte', 10, couleurs.encrePale)} maxFontSizeMultiplier={1}>Options</Text>
            <Text style={t('texteFort', 11.5)} numberOfLines={2} maxFontSizeMultiplier={1}>{texte.options}</Text>
          </View>
          <View style={styles.aDroite}>
            <Text style={t('texte', 10, couleurs.encrePale)} maxFontSizeMultiplier={1}>Total</Text>
            <Text style={[t('titreFort', 25), styles.serif, styles.total]} maxFontSizeMultiplier={1}>{texte.total}</Text>
          </View>
        </View>
      </View>}

      {!entier ? null : composte ? (
        <Tampon k={k} date={texte.dateCourte} frappe={frappe} t={t} />
      ) : (
        <View style={[styles.attente, { left: CODE.x * k, top: CODE.y * k, width: CODE.cote * k, height: CODE.cote * k }]}>
          <Text style={[t('chiffre', 11, '#8C7A58'), styles.centre]} maxFontSizeMultiplier={1}>{'À\ncomposter'}</Text>
        </View>
      )}
      <Pose k={k} droite={14} y={GABARIT.hauteur - 19}>
        <Text style={t('texte', 8.5, couleurs.encrePale)} maxFontSizeMultiplier={1}>Compagnie fictive</Text>
      </Pose>
    </View>
  );
});

type Ecriture = (famille: 'titre' | 'titreFort' | 'texte' | 'texteFort' | 'chiffre', taille: number, couleur?: string) => TextStyle;

/** Pose un bloc de texte à un endroit du gabarit. */
function Pose({ k, x, droite, y, alignee, children }: { k: number; x?: number; droite?: number; y: number; alignee?: boolean; children: React.ReactNode }) {
  return <View style={[styles.pose, { top: y * k }, x === undefined ? { right: (droite ?? 0) * k } : { left: x * k }, alignee && styles.aDroite]}>{children}</View>;
}

function Case({ nom, valeur, t, aDroite }: { nom: string; valeur: string; t: Ecriture; aDroite?: boolean }) {
  return (
    <View style={aDroite ? styles.aDroite : styles.souple}>
      <Text style={t('texte', 10, couleurs.encrePale)} maxFontSizeMultiplier={1}>{nom}</Text>
      <Text style={t('chiffre', 13)} maxFontSizeMultiplier={1}>{valeur}</Text>
    </View>
  );
}

function Tampon({ k, date, frappe, t }: { k: number; date: string; frappe?: SharedValue<number>; t: Ecriture }) {
  const d = TAMPON.diametre * k;
  const style = useAnimatedStyle(() => {
    const f = frappe ? frappe.get() : 1;
    return { opacity: 0.88 * borner(f * 3), transform: [{ rotate: '-14deg' }, { scale: 2.6 - 1.6 * f }] };
  });
  return (
    <Animated.View style={[styles.tampon, { left: TAMPON.x * k - d / 2, top: TAMPON.y * k - d / 2, width: d, height: d, borderRadius: d / 2, borderWidth: 3 * k }, style]}>
      <View style={[styles.anneau, { width: d - 12 * k, height: d - 12 * k, borderRadius: d / 2, borderWidth: k }]}>
        <Text style={t('texteFort', 9.5, couleurs.signal)} maxFontSizeMultiplier={1}>PARIS</Text>
        <View style={[styles.barrette, { borderTopWidth: 1.4 * k, borderBottomWidth: 1.4 * k, paddingVertical: k, marginVertical: 2 * k }]}>
          <Text style={[t('chiffre', 10.2, couleurs.signal), styles.centre]} numberOfLines={1} maxFontSizeMultiplier={1}>{date}</Text>
        </View>
        <Text style={t('texteFort', 9.5, couleurs.signal)} maxFontSizeMultiplier={1}>COMPOSTÉ</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pose: { position: 'absolute' },
  serif: { paddingHorizontal: 4 },
  fleche: { position: 'absolute', justifyContent: 'center' },
  hampe: { height: 2, backgroundColor: couleurs.signal },
  pointe: { position: 'absolute', right: 1, width: 9, height: 9, borderTopWidth: 2, borderRightWidth: 2, borderColor: couleurs.signal, transform: [{ rotate: '45deg' }] },
  lignes: { position: 'absolute' },
  rangee: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  souple: { flex: 1 },
  aDroite: { alignItems: 'flex-end' },
  total: { marginTop: -4, marginRight: -4 },
  attente: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  centre: { textAlign: 'center' },
  tampon: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderColor: couleurs.signal },
  anneau: { alignItems: 'center', justifyContent: 'center', borderColor: couleurs.signal },
  barrette: { alignSelf: 'stretch', borderColor: couleurs.signal },
});

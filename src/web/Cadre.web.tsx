import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { couleurs, voile } from '@/theme/couleurs';
import { corps, textes } from '@/theme/textes';

import { Decor, Embleme } from './Decor';
import { essayer, GESTES } from './gestes';
import { COQUE, presenter } from './presentation';

interface Props {
  pret: boolean;
  children: React.ReactNode;
}

/**
 * Dans un navigateur : sur un écran étroit, l'application occupe tout ; sur un écran large, elle se tient dans un téléphone
 * dessiné, à côté d'un court texte. L'arbre garde la même forme dans les deux cas : redimensionner la fenêtre ne relance pas le parcours.
 */
export function Cadre({ pret, children }: Props) {
  const fenetre = useWindowDimensions();
  const p = presenter(fenetre.width, fenetre.height);
  const cadre = p.mode === 'cadre' ? p : null;
  const encadre = cadre !== null;
  const reelles = useSafeAreaInsets();
  const grand = (cadre?.hauteur ?? 0) >= 720;
  // L'écran dessiné a ses zones réservées, comme un vrai : la pastille de la caméra et la barre du bas.
  const marges = useMemo(() => (encadre ? { top: grand ? 42 : 28, bottom: grand ? 16 : 8, left: 0, right: 0 } : reelles), [encadre, grand, reelles]);
  return (
    <View style={styles.page}>
      {cadre ? <Decor /> : null}
      <View style={cadre ? styles.scene : styles.plein}>
        {cadre?.texte ? <Propos pret={pret} court={fenetre.height < 700} serre={fenetre.width < 960} /> : null}
        <View style={cadre ? [styles.coque, { width: cadre.largeur + 2 * COQUE, height: cadre.hauteur + 2 * COQUE }] : styles.plein}>
          {cadre ? (
            <>
              <View style={[styles.touche, { left: -3, top: '19%', height: 28 }]} />
              <View style={[styles.touche, { left: -3, top: '26%', height: 52 }]} />
              <View style={[styles.touche, { left: -3, top: '34%', height: 52 }]} />
              <View style={[styles.touche, { right: -3, top: '28%', height: 84 }]} />
            </>
          ) : null}
          <View style={cadre ? [styles.ecran, { width: cadre.largeur, height: cadre.hauteur }] : styles.plein}>
            <SafeAreaInsetsContext.Provider value={marges}>{children}</SafeAreaInsetsContext.Provider>
          </View>
          {cadre ? (
            <>
              <View style={[styles.pastille, grand ? { top: COQUE + 10, width: 96, height: 26 } : { top: COQUE + 7, width: 72, height: 17 }]} pointerEvents="none" />
              <View style={[styles.barre, { bottom: COQUE + (grand ? 6 : 3) }]} pointerEvents="none" />
            </>
          ) : null}
        </View>
      </View>
      {p.mode === 'couche' && pret ? (
        <View style={styles.couche}>
          <Embleme largeur={120} />
          <Text style={[textes.sousTitre, styles.creme, styles.centre]}>Cette démonstration se regarde en hauteur</Text>
          <Text style={[textes.courant, styles.pale, styles.centre]}>Tournez votre téléphone, ou agrandissez la fenêtre.</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Sa place est prise avant que les polices arrivent : le téléphone ne se décale pas quand le texte apparaît. */
function Propos({ pret, court, serre }: { pret: boolean; court: boolean; serre: boolean }) {
  return (
    <View style={[styles.propos, serre && styles.proposSerre, { opacity: pret ? 1 : 0, gap: court ? 14 : 20 }]}>
      <View>
        {court ? null : <Embleme largeur={132} />}
        <Text style={[corps('titreFort', serre ? 40 : 58, 1.25), styles.creme, styles.serif]} accessibilityRole="header">
          Grande Ourse
        </Text>
        <Text style={[corps('titre', serre ? 18 : 22, 1.35), styles.or, styles.serif]}>{'Réserver un train de nuit,\nde la carte au billet'}</Text>
      </View>
      <Text style={[corps('texte', serre ? 14.5 : 16, 1.55), styles.pale]}>
        Une application de démonstration. La compagnie est fictive : aucun train ne part, rien n’est vendu, le paiement est simulé.
      </Text>
      <View style={styles.gestes}>
        <Text style={[textes.etiquette, styles.or, styles.serif]}>Trois gestes à essayer</Text>
        {GESTES.map((g, i) => (
          <Pressable key={g.nom} onPress={() => essayer(g)} accessibilityRole="button" style={styles.geste} {...{ className: 'go-geste' }}>
            <View style={styles.numero}>
              <Text style={[corps('titreFort', 17, 1.3), styles.or]}>{i + 1}</Text>
            </View>
            <View style={styles.souple}>
              <Text style={[corps('texteFort', 15.5), styles.creme]}>{g.nom}</Text>
              {court ? null : <Text style={[corps('texte', 13.5, 1.4), styles.acier]}>{g.reponse}</Text>}
            </View>
          </Pressable>
        ))}
        <Text style={[textes.petit, styles.acier, styles.serif]}>Un clic sur un geste mène le téléphone à sa scène.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: couleurs.nuit, overflow: 'hidden' },
  plein: { flex: 1 },
  scene: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: '7%', paddingHorizontal: 28 },
  coque: {
    padding: COQUE,
    borderRadius: 58,
    flexShrink: 0,
    backgroundColor: '#05070F',
    boxShadow: `0 0 0 1.5px #4A5684, 0 0 0 4px #161C38, 0 40px 90px rgba(0,0,0,.6), 0 0 160px ${voile(couleurs.or, 0.16)}`,
  },
  // Coupe net tout ce qui dépasse, y compris les pages annexes posées par-dessus.
  ecran: { borderRadius: 47, overflow: 'hidden', backgroundColor: couleurs.nuit, userSelect: 'none' },
  touche: { position: 'absolute', width: 4, borderRadius: 2, backgroundColor: '#4A5684' },
  pastille: { position: 'absolute', alignSelf: 'center', borderRadius: 14, backgroundColor: '#000000' },
  barre: { position: 'absolute', alignSelf: 'center', width: 122, height: 4, borderRadius: 2, backgroundColor: voile(couleurs.creme, 0.55) },
  propos: { width: 440, flexShrink: 1 },
  proposSerre: { width: 330 },
  gestes: { gap: 9 },
  geste: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: voile(couleurs.acier, 0.28), backgroundColor: voile(couleurs.nuit, 0.55) },
  numero: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: voile(couleurs.or, 0.7) },
  souple: { flex: 1 },
  couche: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24, backgroundColor: couleurs.nuit },
  serif: { paddingHorizontal: 4 },
  centre: { textAlign: 'center' },
  creme: { color: couleurs.creme },
  or: { color: couleurs.or },
  pale: { color: voile(couleurs.creme, 0.82), paddingHorizontal: 4 },
  acier: { color: couleurs.acier },
});

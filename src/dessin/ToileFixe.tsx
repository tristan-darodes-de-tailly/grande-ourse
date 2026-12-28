import { Canvas, Group, type CanvasProps } from '@shopify/react-native-skia';
import { useSharedValue } from 'react-native-reanimated';

/**
 * Une toile dont le dessin ne bouge pas. React livre le dessin à Skia après avoir créé la vue ; s'il arrive pendant que le téléphone
 * affiche la première image, encore vide, sa demande d'affichage est effacée avec celle en cours, et la toile reste vide pour de bon.
 * Une toile qui lit une valeur partagée se redessine en plus depuis le fil d'affichage, juste après la livraison, où rien ne peut
 * l'effacer : celle-ci en lit donc une, qui ne change jamais.
 */
export function ToileFixe({ children, ...proprietes }: CanvasProps) {
  const pleine = useSharedValue(1);
  return (
    <Canvas {...proprietes}>
      <Group opacity={pleine}>{children}</Group>
    </Canvas>
  );
}

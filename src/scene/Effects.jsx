import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { store } from '../store';

/* Desktop only: ambient occlusion in the creases, soft focus away from the active object,
   a glow on the lamp and screens, a light vignette, and neutral tone mapping. */
export default function Effects() {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.55} distanceFalloff={0.9} intensity={2.3} color="#2d2420" quality="medium" halfRes />
      <DepthOfField target={store.focusPoint} worldFocusRange={2.6} bokehScale={2.2} resolutionScale={0.5} />
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.15} intensity={0.55} radius={0.72} />
      <Vignette offset={0.34} darkness={0.4} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <SMAA />
    </EffectComposer>
  );
}

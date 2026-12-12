// Puente ESM moderno para Three.js r174 (WebGL2 moderno + soporte WebGPU listo en lib/three/three.webgpu.min.js)
// Se carga con <script type="module"> antes de los <script defer> para mantener el orden exacto de arranque.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';
import { LuminosityHighPassShader } from 'three/addons/shaders/LuminosityHighPassShader.js';

// Mantener exactamente la paleta de color e iluminación calibrada de CalFight
if (THREE.ColorManagement) {
  THREE.ColorManagement.enabled = false;
}

const THREE_GLOBAL = Object.assign({}, THREE, {
  EffectComposer,
  RenderPass,
  UnrealBloomPass,
  ShaderPass,
  CopyShader,
  LuminosityHighPassShader,
  // Compatibilidad con alias legados eliminados en r144-r152
  LuminanceFormat: THREE.RedFormat,
  PlaneBufferGeometry: THREE.PlaneGeometry,
  BoxBufferGeometry: THREE.BoxGeometry,
  SphereBufferGeometry: THREE.SphereGeometry,
  CylinderBufferGeometry: THREE.CylinderGeometry,
  CircleBufferGeometry: THREE.CircleGeometry,
  RingBufferGeometry: THREE.RingGeometry,
  ConeBufferGeometry: THREE.ConeGeometry,
  TorusBufferGeometry: THREE.TorusGeometry,
  IcosahedronBufferGeometry: THREE.IcosahedronGeometry,
  DodecahedronBufferGeometry: THREE.DodecahedronGeometry,
  OctahedronBufferGeometry: THREE.OctahedronGeometry,
});

window.THREE = THREE_GLOBAL;
window.CF_THREE_INFO = {
  revision: THREE.REVISION,
  webgpuSupported: typeof navigator !== 'undefined' && !!navigator.gpu,
};

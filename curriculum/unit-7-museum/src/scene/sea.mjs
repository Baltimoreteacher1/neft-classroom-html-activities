// Sea level: the sheet of water that marks 0 around the tower.
import * as THREE from "three";

export function createSea() {
  const geometry = new THREE.RingGeometry(0.05, 90, 120, 60);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vAt;
      void main() {
        vec3 p = position;
        float r = length(p.xz);
        p.y += (sin(p.x * 0.55 + uTime * 1.3) * cos(p.z * 0.45 - uTime) * 0.16) * smoothstep(5.0, 9.0, r);
        vAt = p;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vAt;
      void main() {
        float r = length(vAt.xz);
        float sonar = pow(max(0.5 + 0.5 * sin(r * 1.25 - uTime * 1.6), 0.0), 14.0);
        float glint = pow(max(sin(vAt.x * 1.7 + uTime) * sin(vAt.z * 2.1 - uTime * 0.7), 0.0), 9.0);
        float shore = exp(-pow((r - 5.25) * 3.2, 2.0));
        float far = smoothstep(8.0, 48.0, r);
        vec3 color = mix(vec3(0.006, 0.07, 0.11), vec3(0.04, 0.27, 0.37), far);
        color += vec3(0.1, 0.75, 0.85) * (sonar * 0.16 * (1.0 - far) + glint * 0.3) + vec3(0.25, 1.5, 1.6) * shore;
        float alpha = (mix(0.3, 0.68, far) + shore * 0.55 + glint * 0.1) * (1.0 - smoothstep(58.0, 90.0, r));
        gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.92));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const sea = new THREE.Mesh(geometry, material);
  sea.position.y = -0.04;
  sea.renderOrder = 1;
  return sea;
}

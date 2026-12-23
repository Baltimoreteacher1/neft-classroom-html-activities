// The instrument beside the map: thrust bars, hull strain gauge or tether reel. It shows the
// student's own settings only.
import * as THREE from "three";
import { neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { add, group, metal } from "./arena-sea.js";
import { M_HULL, M_TETHER, S_GAUGE, S_TX, S_TY } from "./render.js";

const angle = (v) => Math.PI - (v / 10) * Math.PI;

export function createPanel(host, root) {
  const g = group(root);
  add(g, roundedBox(8.6, 11.4, 0.4, 0.5), metal(0x0d1830, { roughness: 0.6 }), 0, 0, -0.4);
  const rim = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(7.9, 10.7)),
    new THREE.LineBasicMaterial({ color: 0x46c2b8 }),
  );
  rim.position.z = -0.14;
  g.add(rim);

  const thrust = group(g);
  add(thrust, new THREE.BoxGeometry(7.2, 0.5, 0.15), metal(0x1c2a45), 0, 2, -0.1);
  add(thrust, new THREE.BoxGeometry(0.5, 6, 0.15), metal(0x1c2a45), 0, -2.7, -0.1);
  const barX = add(thrust, new THREE.BoxGeometry(1, 0.46, 0.2), neon(0xffd166, 1.2));
  const barY = add(thrust, new THREE.BoxGeometry(0.46, 1, 0.2), neon(0x8fc7ff, 1.2));
  add(thrust, new THREE.BoxGeometry(0.08, 0.8, 0.25), neon(0xe8eefc, 1), 0, 2, 0);
  add(thrust, new THREE.BoxGeometry(0.8, 0.08, 0.25), neon(0xe8eefc, 1), 0, -2.7, 0);

  const gauge = group(g);
  gauge.position.y = -1.2;
  for (const [a, b, color] of [[0, 5, 0x7bdc8f], [5, 8, 0xf2b45a], [8, 10, 0xff6b6b]])
    add(gauge, new THREE.RingGeometry(2.8, 3.35, 32, 1, angle(b), angle(a) - angle(b)), neon(color, 0.95));
  const needle = group(gauge);
  add(needle, new THREE.BoxGeometry(2.6, 0.14, 0.14), neon(0xffffff, 1.3), 1.3, 0, 0.2);
  add(gauge, new THREE.SphereGeometry(0.35, 18, 12), metal(0xe8eefc));
  const given = add(gauge, new THREE.SphereGeometry(0.24, 14, 10), neon(0xffd166, 1.8));
  const scale = [0, 2, 4, 6, 8, 10].map(() => host.tag("ad-num"));

  const reel = group(g);
  reel.position.y = -1;
  const wheel = group(reel);
  add(wheel, new THREE.TorusGeometry(2.4, 0.22, 12, 48), metal(0xa9b6d3));
  for (let i = 0; i < 3; i++)
    add(wheel, roundedBox(4.6, 0.16, 0.16, 0.06), metal(0xa9b6d3)).rotation.z = (i * Math.PI) / 3;
  add(wheel, new THREE.SphereGeometry(0.5, 18, 12), metal(0xf2b45a, { emissive: 0x4a2a06 }));

  const title = host.tag("ad-title");
  const first = host.tag();
  const second = host.tag();
  return {
    group: g,
    pose(game, calm) {
      const { labels, m, q } = game;
      const at = calm ? game.springs.target : game.springs.pos;
      const { x, y } = g.position;
      const s = g.scale.x;
      const place = (tag, dy, text, on = true) => {
        tag.at.set(x, y + dy * s, 0.2);
        tag.set(text).show(on && Boolean(text));
      };
      thrust.visible = m !== M_HULL && m !== M_TETHER;
      gauge.visible = m === M_HULL;
      reel.visible = m === M_TETHER;
      place(title, 4.9, labels.mode);
      place(first, 3.4, labels.p1);
      place(second, thrust.visible ? 0.6 : -4.2, gauge.visible ? labels.strain : labels.p2, !reel.visible);
      if (thrust.visible) {
        const tx = at[S_TX] * 0.36;
        const ty = at[S_TY] * 0.3;
        barX.scale.x = Math.max(0.001, Math.abs(tx));
        barX.position.set(tx / 2, 2, 0.05);
        barY.scale.y = Math.max(0.001, Math.abs(ty));
        barY.position.set(0, -2.7 + ty / 2, 0.05);
      }
      needle.rotation.z = angle(Math.min(10.5, Math.max(0, at[S_GAUGE])));
      scale.forEach((tag, i) => {
        const a = angle(i * 2);
        tag.at.set(x + Math.cos(a) * 2.25 * s, y + (-1.2 + Math.sin(a) * 2.25) * s, 0.2);
        tag.set(String(i * 2)).show(gauge.visible);
      });
      given.visible = gauge.visible && q.variant === "match";
      if (given.visible) {
        const a = angle(Math.abs(q.given));
        given.position.set(Math.cos(a) * 3.75, Math.sin(a) * 3.75, 0.1);
      }
      wheel.rotation.z = -at[S_TX] * 0.5;
    },
  };
}

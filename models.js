// The diver, the thing in the dark, and the bell that takes you home. All face along +x.
import { ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, SphereGeometry, TorusGeometry, mergeGeometries } from './vendor/three.js';
import { joint, loft, mesh, tint } from './kit.js';

const join = (...g) => mergeGeometries(g.map((x) => (x.index ? x.toNonIndexed() : x)));
const ball = (r, c, x, y, z, d = 1) => tint(new IcosahedronGeometry(r, d), c).translate(x, y, z);

export function makeDiver() {
  const root = new Group(), SUIT = '#2b5f74', TRIM = '#ffb02e', SKIN = '#f0bd97';
  root.add(mesh(join(
    loft([[-0.34, 0, 0, 0.1, 0.13, SUIT], [-0.1, 0, 0, 0.13, 0.17, SUIT], [0.16, 0.01, 0, 0.14, 0.2, SUIT], [0.3, 0.02, 0, 0.09, 0.11, SUIT]], 8),
    ball(0.13, SUIT, 0.42, 0.05, 0), loft([[0.44, 0.03, 0, 0.09, 0.11, '#9df4ff'], [0.555, 0.02, 0, 0.07, 0.09, '#d8fdff']], 8),
    tint(new CylinderGeometry(0.085, 0.085, 0.46, 9), TRIM).rotateZ(Math.PI / 2).translate(-0.02, 0.2, 0.09), tint(new CylinderGeometry(0.085, 0.085, 0.46, 9), TRIM).rotateZ(Math.PI / 2).translate(-0.02, 0.2, -0.09),
    ball(0.085, TRIM, 0.21, 0.2, 0.09), ball(0.085, TRIM, 0.21, 0.2, -0.09),
  ), undefined, false));
  const limb = (z, side) => { const hip = joint(-0.32, -0.02, z), knee = joint(-0.3, 0, 0); hip.add(mesh(loft([[0.02, 0, 0, 0.075, 0.075, SUIT], [-0.32, 0, 0, 0.055, 0.055, SUIT]], 6), undefined, false), knee); knee.add(mesh(join(loft([[0.02, 0, 0, 0.055, 0.055, SUIT], [-0.2, 0, 0, 0.045, 0.045, SUIT]], 6), loft([[-0.17, 0, 0, 0.03, 0.06, TRIM], [-0.46, 0, side * 0.03, 0.012, 0.13, TRIM]], 6)), undefined, false)); return { hip, knee }; };
  const legs = [limb(0.08, 1), limb(-0.08, -1)];
  const arm = (side) => { const j = joint(0.2, 0, 0.17 * side, mesh(join(loft([[0, 0, 0, 0.055, 0.055, SUIT], [0.16, -0.04, side * 0.09, 0.05, 0.05, SUIT], [0.38, -0.05, side * 0.02, 0.04, 0.04, SUIT]], 6), ball(0.05, SKIN, 0.42, -0.05, side * 0.02)), undefined, false)); return j; };
  const arms = [arm(1), arm(-1)];
  root.add(...legs.map((l) => l.hip), ...arms);
  return { root, legs, arms };
}

export function makeBeast() {
  const root = new Group(), HIDE = '#3a1220', PALE = '#8d2c34', TOOTH = '#fff3d8';
  const teeth = (y, dir, r) => Array.from({ length: 9 }, (_, i) => { const a = -1.15 + (i / 8) * 2.3; return tint(new ConeGeometry(0.035, 0.2 + (i % 2) * 0.09, 4), TOOTH).rotateX(dir > 0 ? 0 : Math.PI).translate(Math.cos(a) * r, y + dir * 0.09, Math.sin(a) * r); });
  const top = join(
    loft([[-1.05, 0.05, 0, 0.09, 0.05, HIDE], [-0.75, 0.05, 0, 0.26, 0.2, HIDE], [-0.35, 0.08, 0, 0.5, 0.42, HIDE], [0.05, 0.12, 0, 0.56, 0.52, HIDE], [0.35, 0.22, 0, 0.36, 0.48, PALE], [0.56, 0.25, 0, 0.16, 0.34, PALE]], 9),
    ...teeth(0.12, -1, 0.42).map((g) => g.translate(0.14, 0, 0)), ball(0.075, '#ffe08a', 0.4, 0.5, 0.26), ball(0.075, '#ffe08a', 0.4, 0.5, -0.26), ball(0.035, '#120508', 0.455, 0.52, 0.285), ball(0.035, '#120508', 0.455, 0.52, -0.285),
    ...[-0.5, -0.25, 0, 0.2].map((x, i) => tint(new ConeGeometry(0.07, 0.36 - i * 0.03, 4), PALE).rotateZ(0.5).translate(x, 0.6 + (i === 1 || i === 2 ? 0.08 : 0), 0)),
    loft([[-0.2, 0.1, 0.4, 0.2, 0.03, PALE], [-0.55, 0.02, 0.78, 0.26, 0.02, PALE]], 6), loft([[-0.2, 0.1, -0.4, 0.2, 0.03, PALE], [-0.55, 0.02, -0.78, 0.26, 0.02, PALE]], 6),
    loft([[0.18, 0.62, 0, 0.035, 0.035, HIDE], [0.3, 1.0, 0, 0.026, 0.026, HIDE], [0.72, 1.12, 0, 0.018, 0.018, HIDE], [0.95, 0.92, 0, 0.014, 0.014, HIDE]], 5),
  );
  const jaw = joint(-0.12, -0.1, 0, mesh(join(loft([[-0.2, -0.12, 0, 0.2, 0.32, HIDE], [0.2, -0.22, 0, 0.17, 0.46, HIDE], [0.52, -0.16, 0, 0.12, 0.42, PALE], [0.72, -0.08, 0, 0.05, 0.26, PALE]], 9), ...teeth(-0.06, 1, 0.42).map((g) => g.translate(0.25, 0, 0))), undefined, false));
  const tail = joint(-1.0, 0.05, 0, mesh(loft([[0.05, 0, 0, 0.09, 0.04, HIDE], [-0.22, 0, 0, 0.14, 0.03, HIDE], [-0.6, 0, 0, 0.42, 0.015, PALE]], 6), undefined, false));
  const lure = ball(0.09, '#bff7ff', 0.95, 0.86, 0);
  root.add(mesh(top, undefined, false), jaw, tail);
  return { root, jaw, tail, lure };
}

export function makeBell() {
  const g = [
    tint(new SphereGeometry(0.85, 14, 8, 0, 6.2832, 0, 1.75), '#ffffff').translate(0, 0.75, 0), tint(new TorusGeometry(0.85, 0.09, 6, 20), '#ffffff').rotateX(Math.PI / 2).translate(0, 0.62, 0), tint(new TorusGeometry(0.78, 0.06, 6, 20), '#ffffff').rotateX(Math.PI / 2).translate(0, 0.32, 0),
    tint(new TorusGeometry(0.26, 0.06, 6, 14), '#ffffff').translate(0, 1.02, 0.78), tint(new TorusGeometry(0.26, 0.06, 6, 14), '#ffffff').rotateY(Math.PI / 2).translate(0.78, 1.02, 0), tint(new CylinderGeometry(0.03, 0.03, 7, 5), '#ffffff').translate(0, 5.1, 0), tint(new TorusGeometry(0.14, 0.04, 5, 10), '#ffffff').translate(0, 1.72, 0),
  ];
  return join(...g);
}

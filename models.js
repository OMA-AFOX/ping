// The fox, the thing in the dark, and the bell that takes you home. All face along +x.
import { ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, SphereGeometry, TorusGeometry, mergeGeometries } from './vendor/three.js';
import { joint, loft, mesh, tint } from './kit.js';

const join = (...g) => mergeGeometries(g.map((x) => (x.index ? x.toNonIndexed() : x)));
const ball = (r, c, x, y, z, d = 1) => tint(new IcosahedronGeometry(r, d), c).translate(x, y, z);

/** A fox in a stripy swimsuit, with goggles, flippers and one tank of air */
export function makeDiver() {
  const root = new Group(), FUR = '#ff7a26', DARK = '#d9601c', CREAM = '#fff1dc', SOCK = '#43262b', RED = '#e8374a', WHITE = '#fff6ea', TRIM = '#ffd23f', GLASS = '#7df0ff';
  const stripes = [-0.34, -0.25, -0.16, -0.07, 0.02, 0.11, 0.2], hip = (x) => [0.115 + 0.035 * Math.sin((x + 0.34) * 3.4), 0.15 + 0.06 * Math.sin((x + 0.34) * 3.6)];
  const suit = stripes.slice(0, -1).flatMap((x, i) => { const c = i % 2 ? WHITE : RED, [a, b] = hip(x), [p, q] = hip(stripes[i + 1]); return [[x + 0.001, 0, 0, a, b, c], [stripes[i + 1], 0, 0, p, q, c]]; });
  const ear = (z) => { const side = Math.sign(z), set = (g) => g.rotateZ(0.95).rotateX(side * 0.62).translate(0.37, 0.13, z); return join(set(tint(new ConeGeometry(0.115, 0.3, 6), FUR).scale(0.5, 1, 1).translate(0, 0.14, 0)), set(tint(new ConeGeometry(0.05, 0.13, 6), SOCK).scale(0.62, 1, 1).translate(0, 0.235, 0)), set(tint(new ConeGeometry(0.06, 0.17, 6), CREAM).scale(0.3, 1, 1).translate(0.045, 0.1, 0))); };
  root.add(mesh(join(
    loft(suit, 10), loft([[0.2, 0, 0, 0.14, 0.17, FUR], [0.31, 0.03, 0, 0.09, 0.1, FUR]], 10),
    loft([[0.29, 0.05, 0, 0.09, 0.1, FUR], [0.38, 0.06, 0, 0.165, 0.215, FUR], [0.5, 0.05, 0, 0.145, 0.19, FUR], [0.61, 0.03, 0, 0.078, 0.09, FUR]], 10), loft([[0.59, 0.03, 0, 0.066, 0.075, CREAM], [0.71, 0.01, 0, 0.04, 0.045, CREAM]], 8), ball(0.044, '#24161c', 0.725, 0.03, 0),
    ball(0.09, CREAM, 0.47, -0.01, 0.155), ball(0.09, CREAM, 0.47, -0.01, -0.155), ear(0.135), ear(-0.135),
    ball(0.062, TRIM, 0.545, 0.135, 0.092), ball(0.062, TRIM, 0.545, 0.135, -0.092), ball(0.05, GLASS, 0.57, 0.155, 0.095), ball(0.05, GLASS, 0.57, 0.155, -0.095), tint(new TorusGeometry(0.152, 0.02, 5, 18), TRIM).scale(1.32, 1, 1).rotateY(Math.PI / 2).translate(0.47, 0.055, 0),
    tint(new CylinderGeometry(0.075, 0.075, 0.36, 9), TRIM).rotateZ(Math.PI / 2).translate(-0.03, 0.2, 0), ball(0.075, TRIM, 0.15, 0.2, 0), ball(0.075, TRIM, -0.21, 0.2, 0), tint(new CylinderGeometry(0.03, 0.03, 0.09, 6), SOCK).rotateZ(Math.PI / 2).translate(0.24, 0.2, 0),
  ), undefined, false));
  // The tail bends in two places
  const tail = joint(-0.33, 0.05, 0), tip = joint(-0.34, 0, 0); tail.add(mesh(loft([[0.04, 0, 0, 0.045, 0.045, DARK], [-0.1, 0.01, 0, 0.09, 0.1, FUR], [-0.34, 0.02, 0, 0.15, 0.17, FUR], [-0.42, 0.02, 0, 0.09, 0.1, FUR]], 9), undefined, false), tip); tip.add(mesh(join(loft([[0.14, 0.02, 0, 0.08, 0.09, FUR], [0.04, 0.02, 0, 0.152, 0.172, FUR], [-0.14, 0.02, 0, 0.145, 0.165, FUR]], 9), loft([[-0.08, 0.02, 0, 0.1, 0.1, CREAM], [-0.13, 0.02, 0, 0.15, 0.17, CREAM], [-0.26, 0.02, 0, 0.1, 0.11, CREAM], [-0.4, 0.02, 0, 0.012, 0.012, CREAM]], 9)), undefined, false)); root.add(tail);
  const limb = (z, side) => { const j = joint(-0.32, -0.04, z), knee = joint(-0.24, 0, 0); j.add(mesh(loft([[0.02, 0, 0, 0.07, 0.07, FUR], [-0.26, 0, 0, 0.05, 0.05, FUR]], 6), undefined, false), knee); knee.add(mesh(join(loft([[0.02, 0, 0, 0.05, 0.05, SOCK], [-0.17, 0, 0, 0.042, 0.042, SOCK]], 6), loft([[-0.14, 0, 0, 0.03, 0.055, '#19b5a5'], [-0.42, 0, side * 0.03, 0.012, 0.125, '#19b5a5']], 6)), undefined, false)); return { hip: j, knee }; };
  const legs = [limb(0.13, 1), limb(-0.13, -1)];
  const arm = (side) => joint(0.17, 0, 0.17 * side, mesh(join(loft([[0, 0, 0, 0.052, 0.052, FUR], [0.15, -0.04, side * 0.09, 0.048, 0.048, FUR]], 6), loft([[0.15, -0.04, side * 0.09, 0.048, 0.048, SOCK], [0.36, -0.05, side * 0.02, 0.04, 0.04, SOCK]], 6), ball(0.052, SOCK, 0.385, -0.05, side * 0.02)), undefined, false));
  const arms = [arm(1), arm(-1)];
  root.add(...legs.map((l) => l.hip), ...arms);
  return { root, legs, arms, tail, tip };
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

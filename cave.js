// Makes a cave: random noise smoothed into chambers, keeping only the largest connected space.
export const COLS = 64, ROWS = 44;

export function makeCave(rand = Math.random) {
  for (let attempt = 0; attempt < 60; attempt++) {
    let map = Array.from({ length: ROWS }, (_, y) => Array.from({ length: COLS }, (_, x) =>
      x < 2 || y < 2 || x > COLS - 3 || y > ROWS - 3 || rand() < 0.44 ? 1 : 0));
    for (let pass = 0; pass < 5; pass++) {
      map = map.map((row, y) => row.map((_, x) => {
        let walls = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) walls += map[y + dy]?.[x + dx] ?? 1;
        return walls >= 5 ? 1 : 0;
      }));
    }
    const from = largest(map);
    if (from.length < COLS * ROWS * 0.3) continue;
    const open = new Set(from.map(([x, y]) => y * COLS + x));
    map = map.map((row, y) => row.map((_, x) => (open.has(y * COLS + x) ? 0 : 1)));
    // Start and exit are the two points furthest apart by swimming distance, with room around them
    const roomy = ([x, y]) => [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => !map[y + dy][x + dx]));
    const spots = from.filter(roomy);
    if (spots.length < 40) continue;
    const start = furthest(map, spots[0], roomy), exit = furthest(map, start, roomy);
    return { map, start, exit, spots };
  }
  throw new Error('No cave found');
}

/** How solid the rock is at a point, from 0 (open water) to 1. Blends between cells, which rounds off the walls. */
export function rock(map, x, y) {
  const fx = x - 0.5, fy = y - 0.5, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy;
  const at = (cx, cy) => map[cy]?.[cx] ?? 1;
  return (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v;
}

export function distances(map, [sx, sy]) {
  const dist = Array.from({ length: ROWS }, () => Array(COLS).fill(-1)), queue = [[sx, sy]];
  dist[sy][sx] = 0;
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (map[ny]?.[nx] === 0 && dist[ny][nx] < 0) { dist[ny][nx] = dist[y][x] + 1; queue.push([nx, ny]); }
    }
  }
  return dist;
}

function furthest(map, from, ok) {
  const dist = distances(map, from);
  let best = from, far = -1;
  dist.forEach((row, y) => row.forEach((d, x) => { if (d > far && ok([x, y])) { far = d; best = [x, y]; } }));
  return best;
}

function largest(map) {
  const seen = new Set(); let best = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (map[y][x] || seen.has(y * COLS + x)) continue;
    const group = [];
    distances(map, [x, y]).forEach((row, yy) => row.forEach((d, xx) => { if (d >= 0) { seen.add(yy * COLS + xx); group.push([xx, yy]); } }));
    if (group.length > best.length) best = group;
  }
  return best;
}

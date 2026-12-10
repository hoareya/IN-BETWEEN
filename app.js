'use strict';

// Position, width, and distance from the camera at the opening view.
const slots = [
  [-.13, .22, .118, .40], [.08, .19, .103, .48], [.26, .23, .204, .88],
  [.49, .17, .091, .30], [.64, .25, .142, .72], [.82, .18, .079, .20],
  [1.01, .24, .170, .66],
  [-.04, .44, .159, .66], [.15, .44, .066, .17], [.35, .47, .117, .46],
  [.52, .41, .101, .43], [.74, .48, .184, .89], [.93, .44, .103, .29],
  [1.14, .48, .134, .75],
  [-.13, .69, .106, .34], [.06, .67, .138, .53], [.23, .72, .088, .31],
  [.43, .67, .166, .88], [.63, .74, .117, .27], [.84, .68, .160, .74],
  [1.04, .72, .095, .28],
  [-.04, .91, .120, .23], [.14, .94, .130, .57], [.33, .91, .083, .19],
  [.51, .96, .157, .59], [.71, .96, .130, .38], [.92, .91, .19, .97],
  [1.13, .94, .131, .51],
  [-.04, -.05, .115, .38], [.15, -.04, .088, .24], [.34, -.02, .122, .55],
  [.54, -.06, .160, .65], [.75, .00, .106, .33], [.93, -.07, .139, .55],
  [1.13, -.02, .162, .68],
  [.22, 1.14, .140, .50], [.50, 1.20, .095, .28], [.77, 1.16, .142, .72],
];
const mobileSlots = [
  [-.22, .21], [.10, .19], [.41, .23], [.71, .17], [1.03, .22], [1.32, .18],
  [.81, .03],
  [-.13, .41], [.18, .38], [.49, .42], [.79, .38], [1.11, .44], [1.39, .39],
  [.17, -.03],
  [-.24, .60], [.06, .57], [.36, .62], [.67, .59], [.98, .64], [1.28, .59],
  [.49, .00],
  [-.14, .82], [.17, .78], [.48, .81], [.79, .83], [1.10, .78], [1.39, .82],
  [1.12, -.02],
  [-.24, 1.00], [.07, .97], [.37, 1.01], [.68, .99], [.99, 1.00], [1.30, .98],
  [-.13, -.05],
  [.18, 1.17], [.51, 1.20], [.84, 1.16],
];
const fieldSpacing = 1.15;

const field = document.querySelector('#field');
const photos = document.querySelector('#photos');
const back = document.querySelector('#step-back');
const picker = document.querySelector('#files');
const importButton = document.querySelector('#import');
const status = document.querySelector('#status');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const camera = { x: 0, y: 0, scale: 1, approach: 0 };
const target = { ...camera };
const historyKey = 'inbetween-traces-v2';
const previousHistoryKey = 'inbetween-traces-v1';
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const visits = new Map();
let wear = {};
try {
  const saved = JSON.parse(localStorage.getItem(historyKey));
  wear = saved?.wear || JSON.parse(localStorage.getItem(previousHistoryKey))?.wear || {};
} catch { /* The field also works without browser storage. */ }

let width = 0;
let height = 0;
let mobile = false;
let cards = [];
let focused = null;
let activeVisit = null;
const pointers = new Map();
let gesture = null;
let motion = null;
const liquid = document.createElement('canvas');
liquid.className = 'liquid';
liquid.hidden = true;
liquid.setAttribute('aria-hidden', 'true');
const liquidPen = liquid.getContext('2d');
const liquidSource = document.createElement('canvas');
const liquidSourcePen = liquidSource.getContext('2d');
let liquidSourceCard = null;
let suppressClick = false;
let centerFrame = 0;
let uploadOrder = 0;

function saveHistory() {
  try { localStorage.setItem(historyKey, JSON.stringify({ wear })); } catch { /* Session state remains active. */ }
}

function makeImage(source, className) {
  const image = new Image();
  image.className = className;
  image.alt = '';
  image.draggable = false;
  image.src = source;
  return image;
}

function memoryRandom(id) {
  let seed = 2166136261;
  for (const character of id) seed = Math.imul(seed ^ character.codePointAt(0), 16777619);
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}

function drawMemoryMask(card) {
  const mask = document.createElement('canvas');
  mask.width = 1024;
  mask.height = Math.round(mask.width / card.ratio);
  const brush = mask.getContext('2d');
  brush.fillStyle = '#fff';
  brush.filter = 'blur(' + Math.min(mask.width, mask.height) * .065 + 'px)';
  for (const region of card.memoryRegions) {
    const points = region.outline.map((radius, index) => {
      const angle = index / region.outline.length * Math.PI * 2;
      const x = Math.cos(angle) * region.rx * radius;
      const y = Math.sin(angle) * region.ry * radius;
      return {
        x: (region.x + x * Math.cos(region.angle) - y * Math.sin(region.angle)) * mask.width,
        y: (region.y + x * Math.sin(region.angle) + y * Math.cos(region.angle)) * mask.height,
      };
    });
    const first = points[0];
    const last = points[points.length - 1];
    brush.beginPath();
    brush.moveTo((first.x + last.x) / 2, (first.y + last.y) / 2);
    points.forEach((point, index) => {
      const next = points[(index + 1) % points.length];
      brush.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
    });
    brush.closePath();
    brush.fill();
  }
  const source = 'url(' + mask.toDataURL('image/png') + ')';
  card.memory.style.maskImage = source;
  card.memory.style.webkitMaskImage = source;
}

function addMemoryRegion(card) {
  const random = memoryRandom(card.id + '-' + activeVisit);
  let center = { x: .16 + random() * .68, y: .16 + random() * .68 };
  let spacing = -1;
  // Prefer new areas while leaving earlier patches in place.
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = { x: .12 + random() * .76, y: .12 + random() * .76 };
    const distance = Math.min(1, ...card.memoryRegions.map(region =>
      Math.hypot(candidate.x - region.x, candidate.y - region.y)));
    if (distance > spacing) {
      center = candidate;
      spacing = distance;
    }
  }
  card.memoryRegions.push({
    ...center,
    rx: .18 + random() * .10,
    ry: .18 + random() * .14,
    angle: random() * Math.PI,
    outline: Array.from({ length: 9 }, () => .76 + random() * .45),
  });
  drawMemoryMask(card);
}

function addCard(source, id, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'photo';
  button.setAttribute('aria-label', 'Approach photograph ' + label);
  button.setAttribute('aria-pressed', 'false');
  const frame = document.createElement('span');
  frame.className = 'frame';
  const image = makeImage(source, 'color');
  const duotone = document.createElement('span');
  duotone.className = 'duotone';
  duotone.append(makeImage(source, 'duotone-image'));
  const memory = document.createElement('span');
  memory.className = 'memory';
  memory.append(makeImage(source, 'memory-image'));
  frame.append(image, duotone, memory);
  button.append(frame);
  photos.append(button);

  const card = { id, button, frame, image, memory, memoryRegions: [], selection: 0, index: cards.length, ratio: 4 / 3, x: 0, y: 0 };
  cards.push(card);
  const finish = () => {
    if (!image.naturalWidth) return;
    card.ratio = image.naturalWidth / image.naturalHeight;
    button.style.setProperty('--ratio', card.ratio);
    if (card.memoryRegions.length) drawMemoryMask(card);
    if (focused === card) aimAt(card);
  };
  if (image.complete) finish();
  else image.addEventListener('load', finish, { once: true });
  button.addEventListener('focus', () => {
    const visible = card.x > 0 && card.x < width && card.y > 0 && card.y < height;
    if (!visible && button.matches(':focus-visible')) {
      releaseFocus();
      const position = placement(card);
      target.x = position.x;
      target.y = position.y;
    }
  });
  button.addEventListener('click', event => {
    if (!suppressClick || event.detail === 0) {
      if (focused === card) stepBack();
      else approach(card);
    }
  });
  return card;
}

function placement(card) {
  const i = card.index;
  if (i >= slots.length) {
    const n = i - slots.length;
    const angle = n * 2.39996 + .45;
    const distance = 1 + Math.sqrt(n) * .28;
    return {
      x: Math.cos(angle) * width * .62 * distance * fieldSpacing,
      y: Math.sin(angle) * height * .58 * distance * fieldSpacing,
      size: Math.min(width * (mobile ? .32 : .17), height * .29),
      depth: .56 + (n % 4) * .09,
    };
  }
  const [desktopX, desktopY, size, depth] = slots[i];
  const [x, y] = mobile ? mobileSlots[i] : [desktopX, desktopY];
  return {
    x: (x - .5) * width * fieldSpacing,
    y: (y - .5) * height * fieldSpacing,
    size: Math.min(width * size * (mobile ? 1.8 : 1), height * (mobile ? .22 : .37)),
    depth,
  };
}

function depthScale(depth, scale) {
  return 1 + (scale - 1) * (.67 + depth * .44);
}

function aimAt(card) {
  const position = placement(card);
  const desired = Math.min(width * (mobile ? .80 : .49), height * .72 * card.ratio);
  target.x = position.x;
  target.y = position.y;
  target.approach = 1;
  target.scale = clamp(1 + (desired / position.size - 1) / (.67 + position.depth * .44), 1.15, 8);
}

function approach(card, recordVisit = true) {
  if (focused) focused.button.setAttribute('aria-pressed', 'false');
  focused = card;
  clearMotion();
  card.button.setAttribute('aria-pressed', 'true');
  activeVisit = recordVisit ? (visits.get(card.id) || 0) + 1 : null;
  back.hidden = false;
  aimAt(card);
  if (!recordVisit) return;
  visits.set(card.id, activeVisit);
  if (activeVisit > 1) addMemoryRegion(card);
  const origin = placement(card);
  for (const other of cards) {
    if (other === card) continue;
    const point = placement(other);
    const distance = Math.hypot((point.x - origin.x) / width, (point.y - origin.y) / height);
    wear[other.id] = Math.min(1, (wear[other.id] || 0) + (distance < .44 ? .16 : .085));
  }
  saveHistory();
}

function releaseFocus() {
  if (focused) {
    focused.button.setAttribute('aria-pressed', 'false');
    focused = null;
    activeVisit = null;
    clearMotion();
    target.approach = 0;
    target.scale = Math.min(target.scale, 1.85);
  }
}

function stepBack() {
  releaseFocus();
  Object.assign(target, { x: 0, y: 0, scale: 1 });
  back.hidden = true;
}

function startDrift() {
  clearMotion();
  if (focused) releaseFocus();
  back.hidden = false;
}

function move(dx, dy) {
  const range = 1.2 + Math.sqrt(Math.max(0, cards.length - slots.length)) * .22;
  target.x = clamp(target.x + dx, -width * range, width * range);
  target.y = clamp(target.y + dy, -height * range, height * range);
}

function resize() {
  const oldWidth = width;
  const oldHeight = height;
  width = field.clientWidth;
  height = field.clientHeight;
  if (!width || !height) return;
  if (oldWidth && oldHeight) {
    for (const position of [target, camera]) {
      position.x *= width / oldWidth;
      position.y *= height / oldHeight;
    }
  }
  mobile = width <= 650;
  if (focused) aimAt(focused);
}

function clearMotion() {
  motion = null;
  liquid.hidden = true;
}

function followPointer(card, point) {
  if (!card || card !== focused || activeVisit === null || !card.image.naturalWidth || reduced.matches) {
    releaseLiquid();
    return;
  }
  const rect = card.frame.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return;
  const x = (point.x - rect.left) / rect.width;
  const y = (point.y - rect.top) / rect.height;
  if (x < 0 || x > 1 || y < 0 || y > 1) {
    releaseLiquid();
    return;
  }
  if (motion?.card !== card) {
    motion = { card, x, y, pullX: 0, pullY: 0 };
    card.frame.append(liquid);
  }
  motion.targetX = x;
  motion.targetY = y;
  motion.inside = true;
}

function releaseLiquid() {
  if (motion) motion.inside = false;
}

function mapTriangle(x, y, ax, ay, bx, by, c, a, b) {
  const u = a.x - c.x;
  const v = a.y - c.y;
  const p = b.x - c.x;
  const q = b.y - c.y;
  const determinant = u * q - v * p;
  if (Math.abs(determinant) < .01) return;
  const m11 = (ax * q - bx * v) / determinant;
  const m12 = (ay * q - by * v) / determinant;
  const m21 = (bx * u - ax * p) / determinant;
  const m22 = (by * u - ay * p) / determinant;

  // Overlap shared edges by a fraction of a pixel to cover raster seams.
  const centerX = x + (ax + bx) / 3;
  const centerY = y + (ay + by) / 3;
  const overlap = 1 + .7 / Math.max(1, Math.hypot(ax, ay), Math.hypot(bx, by));
  liquidPen.save();
  liquidPen.beginPath();
  liquidPen.moveTo(centerX + (x - centerX) * overlap, centerY + (y - centerY) * overlap);
  liquidPen.lineTo(centerX + (x + ax - centerX) * overlap, centerY + (y + ay - centerY) * overlap);
  liquidPen.lineTo(centerX + (x + bx - centerX) * overlap, centerY + (y + by - centerY) * overlap);
  liquidPen.closePath();
  liquidPen.clip();
  liquidPen.setTransform(m11, m12, m21, m22, x - m11 * c.x - m21 * c.y, y - m12 * c.x - m22 * c.y);
  liquidPen.drawImage(liquidSource, 0, 0);
  liquidPen.restore();
}

function paintLiquid(elapsed) {
  if (!motion) return;
  if (reduced.matches) {
    clearMotion();
    return;
  }
  const { card, targetX, targetY, inside } = motion;
  const rect = card.frame.getBoundingClientRect();
  const displayWidth = Math.max(rect.width, Math.min(width * (mobile ? .80 : .49), height * .72 * card.ratio));
  const density = Math.min(devicePixelRatio || 1, 3);
  const w = Math.max(1, Math.min(card.image.naturalWidth, Math.ceil(displayWidth * density)));
  const h = Math.max(1, Math.round(w / card.ratio));
  const radius = Math.min(w, h) * .24;
  const follow = 1 - Math.exp(-elapsed / 29);
  const settle = 1 - Math.exp(-elapsed / 55);
  const dx = inside ? (targetX - motion.x) * w : 0;
  const dy = inside ? (targetY - motion.y) * h : 0;
  const length = Math.hypot(dx, dy);
  const gain = length ? Math.min(1.08, radius * .29 / length) : 0;
  motion.x += (targetX - motion.x) * follow;
  motion.y += (targetY - motion.y) * follow;
  motion.pullX += (dx * gain - motion.pullX) * settle;
  motion.pullY += (dy * gain - motion.pullY) * settle;
  if (length < .25 && Math.hypot(motion.pullX, motion.pullY) < .25) {
    liquid.hidden = true;
    if (!inside) clearMotion();
    return;
  }

  if (liquidSourceCard !== card || liquid.width !== w || liquid.height !== h) {
    liquidSourceCard = card;
    liquid.width = liquidSource.width = w;
    liquid.height = liquidSource.height = h;
    liquidPen.imageSmoothingEnabled = true;
    liquidPen.imageSmoothingQuality = 'high';
    liquidSourcePen.imageSmoothingEnabled = true;
    liquidSourcePen.imageSmoothingQuality = 'high';
    const image = card.image;
    const crop = Math.min(image.naturalWidth / w, image.naturalHeight / h);
    liquidSourcePen.drawImage(image, (image.naturalWidth - w * crop) / 2,
      (image.naturalHeight - h * crop) / 2, w * crop, h * crop, 0, 0, w, h);
  }

  const centerX = motion.x * w;
  const centerY = motion.y * h;
  const left = Math.max(0, Math.floor(centerX - radius));
  const top = Math.max(0, Math.floor(centerY - radius));
  const right = Math.min(w, Math.ceil(centerX + radius));
  const bottom = Math.min(h, Math.ceil(centerY + radius));
  const step = Math.max(6, radius / 14);
  const sample = (x, y) => {
    const distance = Math.hypot(x - centerX, y - centerY) / radius;
    const weight = Math.max(0, 1 - distance * distance) ** 2;
    const edge = Math.min(1, x / step, (w - x) / step, y / step, (h - y) / step);
    return { x: x - motion.pullX * weight * edge, y: y - motion.pullY * weight * edge };
  };

  // Replace the affected pixels with a single warped image. The mesh joins the original at its edges.
  liquid.hidden = false;
  liquidPen.clearRect(0, 0, w, h);
  liquidPen.drawImage(liquidSource, left, top, right - left, bottom - top, left, top, right - left, bottom - top);
  for (let y = top; y < bottom; y += step) {
    const height = Math.min(step, bottom - y);
    for (let x = left; x < right; x += step) {
      const width = Math.min(step, right - x);
      const upperLeft = sample(x, y);
      const upperRight = sample(x + width, y);
      const lowerLeft = sample(x, y + height);
      const lowerRight = sample(x + width, y + height);
      mapTriangle(x, y, width, 0, 0, height, upperLeft, upperRight, lowerLeft);
      mapTriangle(x + width, y + height, -width, 0, 0, -height, lowerRight, lowerLeft, upperRight);
    }
  }
}

function render(time) {
  if (!width || !height) {
    requestAnimationFrame(render);
    return;
  }
  updatePinch();
  const elapsed = centerFrame ? Math.min(time - centerFrame, 40) : 16;
  centerFrame = time;
  const ease = reduced.matches ? 1 : 1 - Math.pow(.88, elapsed / 16);
  for (const key of ['x', 'y', 'scale', 'approach']) camera[key] += (target[key] - camera[key]) * ease;
  // Restore overlap blending only once the focused view has receded.
  photos.classList.toggle('is-focused', Boolean(focused) || camera.approach > .01);

  for (const card of cards) {
    const position = placement(card);
    const selected = card === focused;
    card.selection += ((selected ? 1 : 0) - card.selection) * ease;
    const selection = card.selection;
    const accumulatedWear = wear[card.id] || 0;
    const returns = selected && activeVisit ? activeVisit - 1 : 0;
    const normalScale = depthScale(position.depth, camera.scale);
    const recession = camera.approach * (1 - selection);
    const turn = 1 - selection;
    const restingProjection = .69 + .31 * position.depth;
    // Near photos travel farther as the camera moves across the field.
    const cameraParallax = restingProjection + (.37 * position.depth - .23) * turn;
    const rawX = position.x * restingProjection - camera.x * cameraParallax;
    const rawY = position.y * restingProjection - camera.y * cameraParallax;
    // The visible cards follow the tangent of a shallow curved wall.
    const angle = Math.atan2(rawX, width * .54);
    const verticalAngle = Math.atan2(rawY, height * .71);
    const offsetX = rawX * normalScale * (.77 + .23 * Math.cos(angle));
    const arc = (1 - Math.cos(angle)) * height * .22;
    const offsetY = (rawY + arc * turn) * normalScale;
    // Position and size share one projection, retaining the field's radial depth and neighbors.
    const viewDistance = Math.hypot(offsetX / width, offsetY / height);
    const depth = recession * ((1 - position.depth) * .6 + viewDistance * 1.5);
    const perspective = 1 / (1 + depth);
    const drift = reduced.matches ? 0 : Math.sin(time / 4000 + card.index * 1.8) * (1 + position.depth * 2) * turn;
    card.x = width / 2 + offsetX * perspective;
    card.y = height / 2 + offsetY * perspective + drift;
    const yaw = angle * 42 * turn;
    const pitch = -verticalAngle * 18 * turn;
    const roll = angle * verticalAngle * -13 * turn;
    const light = selection;
    const style = card.button.style;
    const renderedWidth = position.size * normalScale * perspective;
    style.width = renderedWidth + 'px';
    style.zIndex = selected ? 30 : Math.round(position.depth * 20);
    style.transform = 'translate3d(' + (card.x - renderedWidth / 2) + 'px,' +
      (card.y - renderedWidth / card.ratio / 2) + 'px,0) perspective(' + Math.max(340, width * .64) +
      'px) rotateY(' + yaw + 'deg) rotateX(' + pitch + 'deg) rotate(' + roll + 'deg)';
    const visibility = 1 - recession * (.62 + (1 - position.depth) * .10);
    const base = (.72 + position.depth * .27 - accumulatedWear * .07) * visibility;
    style.opacity = clamp(base + (1 - base) * light, .18, 1);
    style.setProperty('--blur', recession * (.2 + (1 - position.depth) * .6) + 'px');
    style.setProperty('--duotone', recession);
    style.setProperty('--memory-opacity', returns ? 1 : 0);
    if (returns) style.setProperty('--memory-blur', '26px');
  }
  paintLiquid(elapsed);
  requestAnimationFrame(render);
}

function zoomAt(multiplier, x, y) {
  const previous = target.scale;
  target.scale = clamp(previous * multiplier, .58, 4.6);
  const delta = 1 / previous - 1 / target.scale;
  move((x - width / 2) * delta, (y - height / 2) * delta);
}

function pinchGeometry() {
  const [a, b] = pointers.values();
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.hypot(a.x - b.x, a.y - b.y) };
}

function updatePinch() {
  if (!gesture?.pinch || !gesture.pinchChanged || pointers.size < 2) return;
  const next = pinchGeometry();
  const previous = gesture.pinch;
  move((previous.x - next.x) / target.scale, (previous.y - next.y) / target.scale);
  zoomAt(next.span / Math.max(1, previous.span), next.x, next.y);
  gesture.pinch = next;
  gesture.pinchChanged = false;
}

field.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  const point = { x: event.clientX, y: event.clientY };
  pointers.set(event.pointerId, point);
  if (pointers.size === 2) {
    startDrift();
    gesture = { dragging: true, pinch: pinchGeometry() };
    suppressClick = true;
    field.classList.add('dragging');
    for (const pointerId of pointers.keys()) field.setPointerCapture(pointerId);
    return;
  }
  if (pointers.size > 2) return;
  suppressClick = false;
  const touchLens = event.pointerType !== 'mouse' && focused?.button.contains(event.target);
  gesture = { id: event.pointerId, ...point, dragging: false, touchLens };
  if (touchLens) followPointer(focused, point);
});

field.addEventListener('pointermove', event => {
  const point = { x: event.clientX, y: event.clientY };
  if (!gesture && event.pointerType === 'mouse') {
    followPointer(focused?.button === event.target ? focused : null, point);
  }
  if (!pointers.has(event.pointerId) || !gesture) return;
  pointers.set(event.pointerId, point);
  if (gesture.pinch && pointers.size >= 2) {
    gesture.pinchChanged = true;
    return;
  }
  if (gesture.id !== event.pointerId) return;
  const dx = point.x - gesture.x;
  const dy = point.y - gesture.y;
  if (gesture.touchLens) {
    if (Math.hypot(dx, dy) >= 6) suppressClick = true;
    followPointer(focused, point);
    return;
  }
  if (!gesture.dragging && Math.hypot(dx, dy) < 6) return;
  if (!gesture.dragging) {
    gesture.dragging = true;
    suppressClick = true;
    startDrift();
    field.setPointerCapture(event.pointerId);
    field.classList.add('dragging');
  }
  move(-dx / target.scale, -dy / target.scale);
  Object.assign(gesture, point);
});

function endGesture(event) {
  if (!pointers.has(event.pointerId)) return;
  updatePinch();
  pointers.delete(event.pointerId);
  if (event.pointerType !== 'mouse') releaseLiquid();
  if (pointers.size === 1 && gesture?.pinch) {
    const [id, point] = pointers.entries().next().value;
    gesture = { id, ...point, dragging: true };
    return;
  }
  if (pointers.size > 0) return;
  gesture = null;
  field.classList.remove('dragging');
}

field.addEventListener('pointerleave', releaseLiquid);
window.addEventListener('blur', clearMotion);
window.addEventListener('pointerup', endGesture);
window.addEventListener('pointercancel', endGesture);
field.addEventListener('lostpointercapture', endGesture);
field.addEventListener('wheel', event => {
  event.preventDefault();
  startDrift();
  const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
  if (event.ctrlKey) {
    zoomAt(Math.exp(-event.deltaY * units * .009), event.clientX, event.clientY);
  } else {
    move(event.deltaX * units / target.scale, event.deltaY * units / target.scale);
  }
}, { passive: false });

window.addEventListener('keydown', event => {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'Escape') {
    stepBack();
    return;
  }
  const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!direction) return;
  event.preventDefault();
  startDrift();
  move(direction[0] * width * .095 / target.scale, direction[1] * height * .095 / target.scale);
});
back.addEventListener('click', stepBack);

function openArchive() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('inbetween-photos', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('photos', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function accessArchive(mode, operation) {
  const database = await openArchive();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('photos', mode);
      const request = operation(transaction.objectStore('photos'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

function displayUpload(record) {
  const source = URL.createObjectURL(record.blob);
  return addCard(source, record.id, record.name);
}

async function prepareUpload(file) {
  const source = URL.createObjectURL(file);
  try {
    const image = makeImage(source, '');
    await image.decode();
    const scale = Math.min(1, 2400 / Math.max(image.naturalWidth, image.naturalHeight));
    const copy = document.createElement('canvas');
    copy.width = Math.max(1, Math.round(image.naturalWidth * scale));
    copy.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = copy.getContext('2d');
    context.fillStyle = '#e6ede1';
    context.fillRect(0, 0, copy.width, copy.height);
    context.drawImage(image, 0, 0, copy.width, copy.height);
    const blob = await new Promise(resolve => copy.toBlob(resolve, 'image/jpeg', .91));
    if (!blob) throw new Error('Photo could not be rendered');
    uploadOrder += 1;
    return {
      id: 'personal-' + (globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2)),
      blob,
      name: file.name,
      order: uploadOrder,
    };
  } finally {
    URL.revokeObjectURL(source);
  }
}

const archiveReady = accessArchive('readonly', store => store.getAll()).then(records => {
  records.sort((a, b) => a.order - b.order);
  for (const record of records) {
    displayUpload(record);
    uploadOrder = Math.max(uploadOrder, record.order);
  }
}).catch(() => { /* Import remains available for the current visit. */ });

async function importPhotos(files) {
  if (!files.length || importButton.disabled) return;
  importButton.disabled = true;
  status.textContent = 'Importing photos.';
  let first = null;
  let added = 0;
  let skipped = 0;
  let unsaved = 0;
  try {
    await archiveReady;
    for (const file of files) {
      let record;
      try { record = await prepareUpload(file); } catch {
        skipped += 1;
        continue;
      }
      try { await accessArchive('readwrite', store => store.put(record)); }
      catch { unsaved += 1; }
      const card = displayUpload(record);
      first ||= card;
      added += 1;
    }
    if (first) approach(first, false);
    const importNotice = [
      added ? added + (added === 1 ? ' photo added.' : ' photos added.') : '',
      skipped ? skipped + (skipped === 1 ? ' file could not open.' : ' files could not open.') + ' Try JPEG or PNG.' : '',
      unsaved ? 'Some photos are available for this visit only.' : '',
    ].filter(Boolean).join(' ');
    status.textContent = importNotice;
    if (skipped || unsaved) importButton.title = importNotice;
    else importButton.removeAttribute('title');
    importButton.querySelector('.import-symbol').textContent = skipped || unsaved ? '!' : '+';
  } finally {
    importButton.disabled = false;
  }
}

importButton.addEventListener('click', () => picker.click());
picker.addEventListener('change', () => {
  const files = Array.from(picker.files);
  picker.value = '';
  void importPhotos(files);
});
field.addEventListener('dragover', event => {
  if (event.dataTransfer.types.includes('Files')) event.preventDefault();
});
field.addEventListener('drop', event => {
  event.preventDefault();
  void importPhotos(Array.from(event.dataTransfer.files));
});

const shuffledPhotos = [...samples];
for (let i = shuffledPhotos.length - 1; i > 0; i -= 1) {
  const j = Math.floor(Math.random() * (i + 1));
  [shuffledPhotos[i], shuffledPhotos[j]] = [shuffledPhotos[j], shuffledPhotos[i]];
}
for (const photo of shuffledPhotos) addCard(photo.source, photo.id, photo.label);
saveHistory();
resize();
new ResizeObserver(resize).observe(field);
requestAnimationFrame(render);

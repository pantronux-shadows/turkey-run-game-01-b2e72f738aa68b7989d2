// Shared drawing helpers: rounded boxes, cached gradients, letter-spaced display text and the
// little flat-shading tricks the art is built from. Every shape in the game is drawn from these,
// so the whole look stays consistent and no image is ever loaded.

/** A rounded rectangle path, filled or stroked by the caller. */
export function roundRect(context, x, y, width, height, radius) {
  const r = Math.max(0, Math.min(radius, Math.min(width, height) / 2));
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.quadraticCurveTo(x + width, y, x + width, y + r);
  context.lineTo(x + width, y + height - r);
  context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  context.lineTo(x + r, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
}

/** Fill a rounded rectangle in one call. */
export function box(context, x, y, width, height, radius, color) {
  context.fillStyle = color;
  roundRect(context, x, y, width, height, radius);
  context.fill();
}

/** Stroke a rounded rectangle in one call. */
export function frame(context, x, y, width, height, radius, color, lineWidth) {
  context.strokeStyle = color;
  context.lineWidth = lineWidth;
  roundRect(context, x, y, width, height, radius);
  context.stroke();
}

/** A filled circle. */
export function dot(context, x, y, radius, color) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

/** A filled ellipse, optionally rotated. */
export function oval(context, x, y, rx, ry, color, rotation) {
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(x, y, rx, ry, rotation || 0, 0, Math.PI * 2);
  context.fill();
}

/** A triangle from three points. */
export function tri(context, ax, ay, bx, by, cx, cy, color) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(ax, ay);
  context.lineTo(bx, by);
  context.lineTo(cx, cy);
  context.closePath();
  context.fill();
}

/** A polygon from a flat list of [x, y] points. */
export function poly(context, points, color) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) context.lineTo(points[index][0], points[index][1]);
  context.closePath();
  context.fill();
}

/** A straight line of a given colour and width. */
export function line(context, x1, y1, x2, y2, color, width) {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
}

/**
 * Text with an outline, the game's way of putting words on a busy backdrop: a dark stroke under a
 * light fill, which reads at any size and at thumbnail scale in a screenshot.
 */
export function label(context, value, x, y, size, fill, options) {
  const settings = options || {};
  context.font = settings.font || `${settings.weight || 'bold'} ${size}px ${settings.family || 'inherit'}`;
  context.textAlign = settings.align || 'center';
  context.textBaseline = settings.baseline || 'alphabetic';
  if (settings.letterSpacing !== undefined && 'letterSpacing' in context) {
    context.letterSpacing = `${settings.letterSpacing}px`;
  }
  if (settings.stroke) {
    context.lineWidth = settings.strokeWidth || Math.max(2, size * 0.14);
    context.strokeStyle = settings.stroke;
    context.lineJoin = 'round';
    context.strokeText(value, x, y);
  }
  context.fillStyle = fill;
  context.fillText(value, x, y);
  if (settings.letterSpacing !== undefined && 'letterSpacing' in context) context.letterSpacing = '0px';
}

/** How wide a label will be, without drawing it. */
export function measure(context, value, size, font, weight) {
  context.font = font || `${weight || 'bold'} ${size}px inherit`;
  return context.measureText(value).width;
}

/** A vertical two-stop gradient, cached by its colours and height so a frame allocates none. */
const gradients = new Map();
export function verticalGradient(context, x, y, height, top, bottom) {
  const key = `${top}|${bottom}|${Math.round(height)}|${Math.round(y)}`;
  let gradient = gradients.get(key);
  if (gradient === undefined) {
    gradient = context.createLinearGradient(0, y, 0, y + height);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    gradients.set(key, gradient);
  }
  return gradient;
}

/** The same for a horizontal gradient (the oven's glow, the kitchen's heat). */
export function horizontalGradient(context, x, width, left, right) {
  const key = `h|${left}|${right}|${Math.round(width)}|${Math.round(x)}`;
  let gradient = gradients.get(key);
  if (gradient === undefined) {
    gradient = context.createLinearGradient(x, 0, x + width, 0);
    gradient.addColorStop(0, left);
    gradient.addColorStop(1, right);
    gradients.set(key, gradient);
  }
  return gradient;
}

/**
 * A deterministic pseudo-random in [0, 1) from an integer: scenery is laid out by index, so the
 * same rock or fence post is in the same place every frame and every visit.
 */
export function hash(index, salt) {
  let value = Math.imul(index ^ (salt || 0), 0x9e3779b1) >>> 0;
  value ^= value >>> 15;
  value = Math.imul(value, 0x85ebca6b) >>> 0;
  value ^= value >>> 13;
  return (value >>> 0) / 4294967296;
}

/**
 * Where a repeating scenery item sits this frame: items are spaced by `spacing` and the strip
 * scrolls left by `scroll * factor`, wrapping seamlessly. `offset` staggers the row.
 */
export function tiledX(index, spacing, scroll, factor, width, offset) {
  const span = spacing * 24;
  const travelled = scroll * factor + (offset || 0);
  const raw = index * spacing - (travelled % span);
  return raw - spacing + (((raw + spacing) % span) + span) % span;
}

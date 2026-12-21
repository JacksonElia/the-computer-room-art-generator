// Ink coverage increases from small punctuation to overprinted characters.
const ramp = ' .:;"/+=*?IXSO08N$#M@';
const paper = '#fff3d9';

function canvas(width, height) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  return surface;
}

export function sample(photo, columns) {
  const rows = Math.max(1, Math.min(800, Math.round(columns * photo.naturalHeight / photo.naturalWidth)));
  const ctx = canvas(columns, rows).getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, columns, rows);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(photo, 0, 0, columns, rows);
  const { data } = ctx.getImageData(0, 0, columns, rows);
  const tones = new Float32Array(rows * columns);
  for (let i = 0; i < tones.length; i++) {
    const p = i * 4;
    tones[i] = (data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114) / 255;
  }
  return { tones, rows, columns };
}

export function convert({ tones, rows, columns }, { brightness, contrast }) {
  const lines = [];
  const gain = 2 ** (contrast / 50);
  for (let y = 0; y < rows; y++) {
    let line = '';
    for (let x = 0; x < columns; x++) {
      const i = y * columns + x;
      // A small unsharp mask preserves eyes and other edges after resampling.
      const neighbors = (tones[x > 0 ? i - 1 : i] + tones[x < columns - 1 ? i + 1 : i]
        + (tones[i - columns] ?? tones[i]) + (tones[i + columns] ?? tones[i])) / 4;
      const light = tones[i] + 0.65 * (tones[i] - neighbors);
      const density = 0.5 - (light - 0.5) * gain - brightness / 100;
      line += ramp[Math.round(Math.max(0, Math.min(1, density)) * (ramp.length - 1))];
    }
    lines.push(line);
  }
  return lines;
}

export function frame(lines) {
  const columns = lines[0].length;
  const width = columns + 10;
  const edge = '#'.repeat(width);
  const band = (text, right) => {
    const caption = '   ' + text + '   ';
    const start = right ? width - caption.length - 7 : 7;
    return [edge.slice(0, start) + ' '.repeat(caption.length) + edge.slice(start + caption.length),
      edge.slice(0, start) + caption + edge.slice(start + caption.length)];
  };
  const [topSpace, title] = band('T H E  C O M P U T E R  R O O M', false);
  const [bottomSpace, footer] = band('ASCII PHOTO BOOTH', true);
  const gap = '####' + ' '.repeat(columns + 2) + '####';
  return [
    edge, topSpace, title, topSpace, edge, gap,
    ...lines.map(line => '#### ' + line + ' ####'),
    gap, edge, bottomSpace, footer, bottomSpace, edge
  ];
}

// Stretch type to the almost square pitch of the souvenir printer. Cache each
// glyph once per print so rendering thousands of cells stays interactive.
function makeType(cell, ink) {
  const chars = [...new Set(ramp + 'THECOMPUTERASCIIPHOTOB')];
  const strip = canvas(chars.length * cell, cell);
  const ctx = strip.getContext('2d');
  ctx.scale(cell / 32, cell / 32);
  ctx.font = '600 40px Plex, monospace';
  ctx.fillStyle = ctx.strokeStyle = ink;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  chars.forEach((char, i) => {
    ctx.save();
    ctx.translate(i * 32 + 16, 30);
    ctx.scale(1.30, 1);
    ctx.fillText(char, 0, 0);
    const weight = '8N$#M@'.indexOf(char);
    if (weight >= 0) {
      ctx.lineWidth = [0.4, 0.8, 1.3, 2, 2.35, 3.2][weight];
      ctx.strokeText(char, 0, 0);
    }
    ctx.restore();
  });
  return { strip, offsets: new Map(chars.map((char, i) => [char, i * cell])) };
}

function feedHoles(ctx, width, height, cell) {
  ctx.save();
  ctx.setLineDash([cell * 0.5, cell * 0.42]);
  ctx.strokeStyle = '#95632665';
  ctx.lineWidth = Math.max(1, cell * 0.075);
  for (const side of [0, width]) {
    const direction = side ? -1 : 1;
    const x = side + direction * cell * 4.6;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
    const count = Math.max(1, Math.round(height / cell / 6.6));
    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      ctx.arc(side + direction * cell * 2.3, (i + 0.5) * height / count, cell * 1.06, 0, 2 * Math.PI);
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

export function printImage(surface, lines, ink, border) {
  const width = lines[0].length + (border ? 14 : 6);
  const height = lines.length + 6;
  const cell = Math.min(36, Math.floor(3200 / Math.max(width, height)));
  surface.width = width * cell;
  surface.height = height * cell;
  const ctx = surface.getContext('2d');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, surface.width, surface.height);
  if (border) feedHoles(ctx, surface.width, surface.height, cell);
  const { strip, offsets } = makeType(cell, ink);
  for (const [row, line] of lines.entries()) {
    const inFrame = border && (row < 6 || row >= lines.length - 6);
    for (let i = 0; i < line.length; i++) {
      if (line[i] === ' ') continue;
      const x = (i + (border ? 7 : 3)) * cell;
      const y = (row + 3) * cell;
      // Print the repeating frame more lightly than the darkest photo tones.
      ctx.globalAlpha = inFrame || (border && (i < 4 || i >= line.length - 4)) ? 0.73 : 1;
      ctx.drawImage(strip, offsets.get(line[i]), 0, cell, cell, x, y, cell, cell);
    }
  }
}

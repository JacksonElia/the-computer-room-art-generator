import { sample, convert, frame, printImage } from './printer.js';

const $ = selector => document.querySelector(selector);
let photo = $('#photo');
const print = $('#print');
const display = $('#preview');
const stage = $('#stage');
const controls = $('#controls');
const viewer = $('#viewer');
const studio = $('#studio');
const video = $('video');
const sliders = controls.querySelectorAll('[type=range]');
const font = document.fonts.load('600 40px Plex').catch(() => {
  notify('Printer font unavailable. Using a local monospaced font.');
});
const exports = controls.querySelectorAll('.exports button');
for (const button of exports) button.disabled = true;
let grid;
let artwork;
let renderRequest;
let noticeTimer;
let latestPhoto = 0;

function notify(message) {
  $('#status').textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('#status').textContent = ''; }, 3500);
}

function preview(original) {
  display.hidden = original;
  photo.hidden = !original;
  $('#ascii').setAttribute('aria-pressed', !original);
  $('#original').setAttribute('aria-pressed', original);
}

// Downsample once to actual screen pixels. Scaling the large print directly
// with CSS can produce a moiré pattern where the same glyph repeats.
function fitPreview() {
  if (!artwork) return;
  const scale = Math.min(stage.clientWidth / print.width, stage.clientHeight / print.height);
  const width = Math.round(print.width * scale);
  const height = Math.round(print.height * scale);
  display.style.width = width + 'px';
  display.style.height = height + 'px';
  display.width = Math.round(width * devicePixelRatio);
  display.height = Math.round(height * devicePixelRatio);
  const ctx = display.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(print, 0, 0, display.width, display.height);
}
new ResizeObserver(fitPreview).observe(stage);

function render() {
  renderRequest = null;
  if (!photo.naturalWidth) return;
  const columns = $('#detail').valueAsNumber;
  if (grid?.columns !== columns) grid = sample(photo, columns);
  const lines = convert(grid, {
    brightness: $('#brightness').valueAsNumber,
    contrast: $('#contrast').valueAsNumber
  });
  const border = $('#border').checked;
  artwork = border ? frame(lines) : lines;
  printImage(print, artwork, controls.elements.ink.value, border);
  fitPreview();
  for (const button of exports) button.disabled = false;
}

function update() {
  for (const range of sliders) {
    const ratio = (range.valueAsNumber - range.min) / (range.max - range.min);
    range.style.setProperty('--value', ratio * 100 + '%');
    const suffix = range.id === 'detail' ? ' cols' : '';
    $('output[for=' + range.id + ']').value = range.value + suffix;
  }
  preview(false);
  renderRequest ??= requestAnimationFrame(render);
}

async function loadPhoto(file) {
  if (!file) return;
  const request = ++latestPhoto;
  const url = typeof file === 'string' ? file : URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
  } catch {
    URL.revokeObjectURL(url);
    notify('Could not read this image. Try a JPG, PNG or WebP.');
    return;
  }
  await font;
  if (request !== latestPhoto) {
    URL.revokeObjectURL(url);
    return;
  }
  if (photo.src.startsWith('blob:')) URL.revokeObjectURL(photo.src);
  image.id = 'photo';
  image.alt = photo.alt;
  image.hidden = true;
  photo.replaceWith(image);
  photo = image;
  grid = undefined;
  update();
}

for (const radio of controls.elements.ink) radio.style.setProperty('--color', radio.value);
controls.addEventListener('input', update);
controls.addEventListener('reset', () => queueMicrotask(update));
$('#ascii').onclick = () => preview(false);
$('#original').onclick = () => preview(true);
$('#upload').onclick = () => $('#file').click();
$('#file').onchange = event => {
  loadPhoto(event.target.files[0]);
  event.target.value = '';
};
document.addEventListener('paste', event => loadPhoto(event.clipboardData.files[0]));
document.addEventListener('dragover', event => {
  event.preventDefault();
  if (event.dataTransfer.types.includes('Files')) $('#drop').classList.add('active');
});
document.addEventListener('dragleave', event => {
  if (!event.relatedTarget) $('#drop').classList.remove('active');
});
document.addEventListener('drop', event => {
  event.preventDefault();
  $('#drop').classList.remove('active');
  loadPhoto(event.dataTransfer.files[0]);
});

$('#about').onclick = () => $('#guide').showModal();
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target === dialog && !dialog.matches(':hover')) dialog.close();
  });
}

const expanded = $('#viewer img');
$('#enlarge').onclick = $('#stage').onclick = () => {
  if (!artwork) return;
  expanded.src = display.hidden ? photo.src : print.toDataURL();
  expanded.classList.remove('large');
  viewer.showModal();
};
expanded.onclick = event => {
  const rect = expanded.getBoundingClientRect();
  if (expanded.classList.toggle('large')) {
    const box = expanded.parentElement;
    box.scrollLeft = event.offsetX / rect.width * expanded.width - box.clientWidth / 2;
    box.scrollTop = event.offsetY / rect.height * expanded.height - box.clientHeight / 2;
  }
};
viewer.onclose = () => expanded.removeAttribute('src');

function stopCamera(stream) {
  stream?.getTracks().forEach(track => track.stop());
}
studio.onclose = () => {
  stopCamera(video.srcObject);
  video.srcObject = null;
  $('#capture').disabled = true;
};
$('#camera').onclick = async () => {
  studio.showModal();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 } }
    });
    if (studio.open) video.srcObject = stream;
    else stopCamera(stream);
  } catch {
    studio.close();
    notify('Camera unavailable. Check permissions or upload a photo.');
  }
};
video.onplaying = () => { $('#capture').disabled = false; };
$('#capture').onclick = () => {
  const snapshot = document.createElement('canvas');
  snapshot.width = video.videoWidth;
  snapshot.height = video.videoHeight;
  const ctx = snapshot.getContext('2d');
  ctx.translate(snapshot.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0);
  snapshot.toBlob(loadPhoto);
  studio.close();
};

function download(blob, extension) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'computer-room.' + extension;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
$('#download').onclick = () => print.toBlob(blob => download(blob, 'png'));
$('#text').onclick = () => download(new Blob([artwork.join('\n')], { type: 'text/plain' }), 'txt');
$('#paper').onclick = () => window.print();
$('#clipboard').onclick = async () => {
  try {
    await navigator.clipboard.writeText(artwork.join('\n'));
    notify('ASCII text copied!');
  } catch {
    notify('Clipboard access blocked. Try Download TXT.');
  }
};

function menu(show) {
  $('#more').setAttribute('aria-expanded', show);
  $('#options').hidden = !show;
}
$('#more').onclick = () => menu($('#options').hidden);
document.addEventListener('click', event => {
  if (!event.target.closest('#more')) menu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('#options').hidden) {
    menu(false);
    $('#more').focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.download')) menu(false);
});

loadPhoto('assets/summer.jpg');

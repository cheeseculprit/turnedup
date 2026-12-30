export class ApiError extends Error {
  constructor(message, status, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  const form = body instanceof FormData;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method, signal,
      body: form ? body : body && JSON.stringify(body),
      headers: body && !form ? { 'Content-Type': 'application/json' } : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('You seem to be offline. Check your connection and try again.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? 'Something went wrong. Please try again.', res.status, data.fields);
  return data;
}

// Phone photos are huge and carry the place they were taken. Redrawing fixes both.
async function redraw(file, longest, square) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This photo can’t be opened here. Try a JPG or PNG.');
  }
  const { width, height } = bitmap;
  const side = Math.min(width, height);
  const [w, h] = square ? [side, side] : [width, height];
  const scale = Math.min(1, longest / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, (width - w) / 2, (height - h) / 2, w, h, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

export async function shrinkPhoto(file) {
  const canvas = await redraw(file, 1280);
  return new Promise((resolve, reject) => canvas.toBlob(
    (blob) => (blob ? resolve(blob) : reject(new Error('This photo can’t be used. Try another one.'))), 'image/jpeg', 0.84,
  ));
}

// A small square photo as text, stored with the account.
export const faceFrom = async (file) => (await redraw(file, 240, true)).toDataURL('image/jpeg', 0.8);

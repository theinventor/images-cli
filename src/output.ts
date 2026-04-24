import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export type SavedImage = {
  path: string;
  bytes: number;
  index: number;
};

export type ImageDatum = {
  b64_json?: string;
  url?: string;
  revised_prompt?: string;
};

export async function saveImages(
  images: ImageDatum[],
  outDir: string,
  baseName: string,
  format: string,
): Promise<SavedImage[]> {
  if (!images.length) return [];
  await mkdir(outDir, { recursive: true });
  const saved: SavedImage[] = [];
  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    let buffer: Buffer;
    if (img.b64_json) {
      buffer = Buffer.from(img.b64_json, 'base64');
    } else if (img.url) {
      const res = await fetch(img.url);
      if (!res.ok) {
        throw new Error(`Failed to download image ${i + 1} from ${img.url}: HTTP ${res.status}`);
      }
      buffer = Buffer.from(await res.arrayBuffer());
    } else {
      throw new Error(`Image ${i + 1} response contained neither b64_json nor url`);
    }
    const suffix = images.length === 1 ? '' : `-${i + 1}`;
    const filePath = path.resolve(outDir, `${baseName}${suffix}.${format}`);
    await writeFile(filePath, buffer);
    saved.push({ path: filePath, bytes: buffer.length, index: i });
  }
  return saved;
}

export function emit(payload: Record<string, unknown>, json: boolean) {
  if (json) {
    process.stdout.write(JSON.stringify(payload, null, 2) + '\n');
    return;
  }
  const saved = payload.saved as SavedImage[] | undefined;
  if (saved?.length) {
    process.stdout.write(`Saved ${saved.length} image(s):\n`);
    for (const s of saved) {
      process.stdout.write(`  ${s.path}  (${(s.bytes / 1024).toFixed(1)} KB)\n`);
    }
  } else {
    process.stdout.write(JSON.stringify(payload, null, 2) + '\n');
  }
}

export function parseIntRange(raw: string, min: number, max: number, label: string): number {
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n) || n < min || n > max) {
    throw new Error(`${label} must be an integer between ${min} and ${max}, got "${raw}"`);
  }
  return n;
}

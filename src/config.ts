import { chmod, mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';

export type Config = {
  apiKey?: string;
};

function configDir(): string {
  const xdg = process.env.XDG_CONFIG_HOME;
  const base = xdg && xdg.length > 0 ? xdg : path.join(homedir(), '.config');
  return path.join(base, 'images-cli');
}

export function configPath(): string {
  return path.join(configDir(), 'config.json');
}

export async function readConfig(): Promise<Config> {
  try {
    const raw = await readFile(configPath(), 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed as Config;
    return {};
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw err;
  }
}

export async function writeConfig(cfg: Config): Promise<void> {
  await mkdir(configDir(), { recursive: true, mode: 0o700 });
  await writeFile(configPath(), JSON.stringify(cfg, null, 2) + '\n', { mode: 0o600 });
  await chmod(configPath(), 0o600);
}

export async function deleteConfig(): Promise<boolean> {
  try {
    await unlink(configPath());
    return true;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw err;
  }
}

export type ResolvedKey = {
  key?: string;
  source: 'env' | 'file' | 'none';
};

export async function resolveApiKey(): Promise<ResolvedKey> {
  const env = process.env.OPENAI_API_KEY;
  if (env && env.trim().length > 0) return { key: env.trim(), source: 'env' };
  const cfg = await readConfig();
  if (cfg.apiKey && cfg.apiKey.trim().length > 0) {
    return { key: cfg.apiKey.trim(), source: 'file' };
  }
  return { source: 'none' };
}

export function maskKey(key: string): string {
  if (key.length <= 8) return '***';
  return `${key.slice(0, 6)}...${key.slice(-4)}`;
}

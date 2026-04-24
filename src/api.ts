import OpenAI from 'openai';
import { resolveApiKey } from './config.js';

let client: OpenAI | null = null;

export async function getClient(): Promise<OpenAI> {
  if (!client) {
    const resolved = await resolveApiKey();
    if (!resolved.key) {
      throw new Error(
        'No API key configured. Run `images auth login` to save one, or export OPENAI_API_KEY.',
      );
    }
    client = new OpenAI({ apiKey: resolved.key });
  }
  return client;
}

export const MODEL = 'gpt-image-2';

export const VALID_SIZES = [
  '1024x1024',
  '1024x1536',
  '1536x1024',
  '2000x1000',
  '1000x2000',
  '2000x667',
  '667x2000',
  'auto',
] as const;

export const VALID_QUALITY = ['standard', 'high', 'auto'] as const;
export const VALID_THINKING = ['off', 'low', 'medium', 'high'] as const;
export const VALID_BACKGROUND = ['auto', 'transparent', 'opaque'] as const;
export const VALID_RESPONSE_FORMAT = ['b64_json', 'url'] as const;
export const VALID_FORMATS = ['png', 'jpeg', 'webp'] as const;

export const N_MIN = 1;
export const N_MAX = 10;

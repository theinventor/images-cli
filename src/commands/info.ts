import { Command } from 'commander';
import {
  MODEL,
  N_MAX,
  N_MIN,
  VALID_BACKGROUND,
  VALID_FORMATS,
  VALID_QUALITY,
  VALID_RESPONSE_FORMAT,
  VALID_SIZES,
  VALID_THINKING,
} from '../api.js';
import { configPath } from '../config.js';

export function registerInfo(program: Command) {
  program
    .command('info')
    .description('Print model capabilities and valid option values as JSON')
    .option('--json', 'Emit machine-readable JSON on stdout', false)
    .action(() => {
      const payload = {
        model: MODEL,
        commands: ['generate', 'edit', 'variations', 'info'],
        endpoints: {
          generate: 'POST /v1/images/generations',
          edit: 'POST /v1/images/edits',
        },
        options: {
          sizes: VALID_SIZES,
          quality: VALID_QUALITY,
          thinking: VALID_THINKING,
          background: VALID_BACKGROUND,
          responseFormat: VALID_RESPONSE_FORMAT,
          outputFormat: VALID_FORMATS,
          n: { min: N_MIN, max: N_MAX },
          prompt: { maxChars: 32000 },
        },
        pricing: {
          currency: 'USD',
          inputPerMTokens: 8.0,
          cachedInputPerMTokens: 2.0,
          outputPerMTokens: 30.0,
          note: 'high quality and thinking>=medium with 2K sizes can run 4-5x a baseline 1024x1024 standard render.',
        },
        auth: {
          precedence: ['OPENAI_API_KEY env var', 'config file'],
          configPath: configPath(),
          commands: ['images auth login', 'images auth status', 'images auth logout'],
        },
        notes: [
          'Response URLs expire after 1 hour; prefer --response-format b64_json if you need to persist output.',
          'Edit endpoint supports multi-image references and an optional mask PNG.',
          'Batched requests (n > 1) share a coherent style across the set.',
        ],
      };
      process.stdout.write(JSON.stringify(payload, null, 2) + '\n');
    });
}

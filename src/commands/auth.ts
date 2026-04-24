import { Command } from 'commander';
import {
  configPath,
  deleteConfig,
  maskKey,
  readConfig,
  resolveApiKey,
  writeConfig,
} from '../config.js';

export function registerAuth(program: Command) {
  const auth = program
    .command('auth')
    .description('Manage the API key stored at ~/.config/images-cli/config.json');

  auth
    .command('login')
    .description('Save an OpenAI API key to the config file (chmod 0600)')
    .option('--key <key>', 'API key (otherwise read from stdin / interactive prompt)')
    .action(async (opts: { key?: string }) => {
      let key = opts.key;
      if (!key) {
        if (process.stdin.isTTY) {
          key = await promptHidden('Paste your OpenAI API key (hidden): ');
        } else {
          key = (await readStdin()).trim();
        }
      }
      key = key?.trim();
      if (!key) throw new Error('no API key provided');
      const current = await readConfig();
      await writeConfig({ ...current, apiKey: key });
      process.stdout.write(`Saved API key (${maskKey(key)}) to ${configPath()}\n`);
    });

  auth
    .command('logout')
    .description('Delete the stored API key')
    .action(async () => {
      const removed = await deleteConfig();
      process.stdout.write(
        removed ? `Removed ${configPath()}\n` : `No config file to remove (${configPath()}).\n`,
      );
    });

  auth
    .command('status')
    .description('Show which key (if any) the CLI will use')
    .option('--json', 'Emit machine-readable JSON', false)
    .action(async (opts: { json?: boolean }) => {
      const resolved = await resolveApiKey();
      const payload = {
        source: resolved.source,
        configPath: configPath(),
        key: resolved.key ? maskKey(resolved.key) : null,
      };
      if (opts.json) {
        process.stdout.write(JSON.stringify(payload, null, 2) + '\n');
        return;
      }
      if (resolved.source === 'env') {
        process.stdout.write(
          `Using OPENAI_API_KEY from environment: ${maskKey(resolved.key!)}\n`,
        );
      } else if (resolved.source === 'file') {
        process.stdout.write(`Using key from ${configPath()}: ${maskKey(resolved.key!)}\n`);
      } else {
        process.stdout.write(
          `No API key configured.\nRun \`images auth login\` or export OPENAI_API_KEY.\n`,
        );
      }
    });
}

async function readStdin(): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    process.stdin.on('data', (c: Buffer) => chunks.push(c));
    process.stdin.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    process.stdin.on('error', reject);
  });
}

async function promptHidden(prompt: string): Promise<string> {
  process.stdout.write(prompt);
  const stdin = process.stdin;
  const wasRaw = stdin.isRaw ?? false;
  stdin.setRawMode?.(true);
  stdin.resume();
  stdin.setEncoding('utf8');
  let buf = '';
  return new Promise<string>((resolve, reject) => {
    const cleanup = () => {
      stdin.setRawMode?.(wasRaw);
      stdin.pause();
      stdin.off('data', onData);
    };
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\n' || ch === '\r' || ch === '') {
          cleanup();
          process.stdout.write('\n');
          return resolve(buf);
        }
        if (ch === '') {
          cleanup();
          process.stdout.write('\n');
          return reject(new Error('cancelled'));
        }
        if (ch === '' || ch === '\b') {
          buf = buf.slice(0, -1);
          continue;
        }
        buf += ch;
      }
    };
    stdin.on('data', onData);
  });
}

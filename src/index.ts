#!/usr/bin/env node
import { Command } from 'commander';
import { registerAuth } from './commands/auth.js';
import { registerGenerate } from './commands/generate.js';
import { registerEdit } from './commands/edit.js';
import { registerVariations } from './commands/variations.js';
import { registerInfo } from './commands/info.js';

const program = new Command();

program
  .name('images')
  .description('CLI for image generation and editing using OpenAI gpt-image-2')
  .version('0.1.0')
  .showHelpAfterError('(run `images --help` for usage)')
  .showSuggestionAfterError(true);

registerAuth(program);
registerGenerate(program);
registerEdit(program);
registerVariations(program);
registerInfo(program);

program.parseAsync(process.argv).catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  process.stderr.write(JSON.stringify({ error: message }) + '\n');
  process.exit(1);
});

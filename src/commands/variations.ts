import { Command, Option } from 'commander';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { toFile } from 'openai';
import {
  getClient,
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
import { emit, parseIntRange, saveImages, type ImageDatum } from '../output.js';

export function registerVariations(program: Command) {
  program
    .command('variations')
    .alias('v')
    .description(
      'Produce N coherent variations of a prompt. If --image is set, uses the edit endpoint; otherwise generate.',
    )
    .argument('<prompt...>', 'Prompt describing the variations')
    .option(
      '-i, --image <path...>',
      'Optional reference image(s). Repeat the flag or comma-separate paths.',
    )
    .option(
      '-n, --n <count>',
      `Number of variations (${N_MIN}-${N_MAX})`,
      (v) => parseIntRange(v, N_MIN, N_MAX, '--n'),
      4,
    )
    .addOption(new Option('-s, --size <size>').choices([...VALID_SIZES]).default('1024x1024'))
    .addOption(new Option('-q, --quality <quality>').choices([...VALID_QUALITY]).default('standard'))
    .addOption(new Option('-t, --thinking <level>').choices([...VALID_THINKING]).default('off'))
    .addOption(
      new Option('-b, --background <background>').choices([...VALID_BACKGROUND]).default('auto'),
    )
    .option('-o, --output <dir>', 'Output directory', './out')
    .option('--name <basename>', 'Base filename', 'variation')
    .addOption(new Option('--format <ext>').choices([...VALID_FORMATS]).default('png'))
    .addOption(
      new Option('--response-format <fmt>').choices([...VALID_RESPONSE_FORMAT]).default('b64_json'),
    )
    .option('--seed <int>', 'Seed (int32)', (v) => Number.parseInt(v, 10))
    .option('--user <id>', 'End-user identifier (hashed)')
    .option('--json', 'Emit machine-readable JSON on stdout', false)
    .action(async (promptParts: string[], opts) => {
      const prompt = promptParts.join(' ').trim();
      if (!prompt) throw new Error('prompt is empty');

      const body: Record<string, unknown> = {
        model: MODEL,
        prompt,
        size: opts.size,
        quality: opts.quality,
        n: opts.n,
        background: opts.background,
        response_format: opts.responseFormat,
      };
      if (opts.thinking && opts.thinking !== 'off') body.thinking = opts.thinking;
      if (Number.isFinite(opts.seed)) body.seed = opts.seed;
      if (opts.user) body.user = opts.user;

      const client = await getClient();
      const refPaths: string[] = opts.image
        ? (opts.image as string[]).flatMap((entry) =>
            entry.split(',').map((s) => s.trim()).filter(Boolean),
          )
        : [];

      let response: unknown;
      if (refPaths.length) {
        const images = await Promise.all(
          refPaths.map(async (p) => toFile(await readFile(p), path.basename(p))),
        );
        body.image = images.length === 1 ? images[0] : images;
        response = await client.images.edit(body as never);
      } else {
        response = await client.images.generate(body as never);
      }

      const data = ((response as { data?: ImageDatum[] }).data) ?? [];
      const saved = await saveImages(data, opts.output, opts.name, opts.format);

      emit(
        {
          command: 'variations',
          model: MODEL,
          prompt,
          count: opts.n,
          references: refPaths,
          params: { ...body, image: refPaths.length ? refPaths : undefined },
          saved,
        },
        !!opts.json,
      );
    });
}

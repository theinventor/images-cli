import { Command, Option } from 'commander';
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

export function registerGenerate(program: Command) {
  program
    .command('generate')
    .alias('g')
    .description('Generate image(s) from a text prompt')
    .argument('<prompt...>', 'Text description of the image to generate')
    .addOption(
      new Option('-s, --size <size>', 'Output dimensions').choices([...VALID_SIZES]).default('1024x1024'),
    )
    .addOption(
      new Option('-q, --quality <quality>', 'Render quality').choices([...VALID_QUALITY]).default('standard'),
    )
    .addOption(
      new Option('-t, --thinking <level>', 'Reasoning budget before rendering')
        .choices([...VALID_THINKING])
        .default('off'),
    )
    .addOption(
      new Option('-b, --background <background>', 'Background handling')
        .choices([...VALID_BACKGROUND])
        .default('auto'),
    )
    .option(
      '-n, --n <count>',
      `Number of images (${N_MIN}-${N_MAX}) — batch shares coherent style`,
      (v) => parseIntRange(v, N_MIN, N_MAX, '--n'),
      1,
    )
    .option('-o, --output <dir>', 'Output directory', './out')
    .option('--name <basename>', 'Base filename (no extension)', 'image')
    .addOption(
      new Option('--format <ext>', 'Extension to write to disk').choices([...VALID_FORMATS]).default('png'),
    )
    .addOption(
      new Option('--response-format <fmt>', 'API response encoding')
        .choices([...VALID_RESPONSE_FORMAT])
        .default('b64_json'),
    )
    .option('--seed <int>', 'Seed for variance reduction (int32)', (v) => Number.parseInt(v, 10))
    .option('--user <id>', 'End-user identifier for abuse detection (pass a hashed ID)')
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
      const response = await client.images.generate(body as never);
      const data = ((response as { data?: ImageDatum[] }).data) ?? [];
      const saved = await saveImages(data, opts.output, opts.name, opts.format);

      emit(
        {
          command: 'generate',
          model: MODEL,
          prompt,
          params: body,
          saved,
        },
        !!opts.json,
      );
    });
}

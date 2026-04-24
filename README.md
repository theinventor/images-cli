# images-cli

Open-source CLI for image generation and editing using OpenAI's **gpt-image-2**.

Designed for humans *and* AI agents — every command supports `--json`, and `images info` dumps the full capability surface for agent introspection.

## Install

Install directly from GitHub (requires Node.js 20+):

```bash
npm install -g github:theinventor/images-cli
```

This clones the repo and runs `npm run build` automatically (the `prepare` script), leaving an `images` binary on your `$PATH`.

## Authenticate

Option A — stored config file (`~/.config/images-cli/config.json`, chmod `0600`):

```bash
images auth login
# paste your OpenAI API key when prompted
```

Option B — environment variable (wins over config file, good for CI / agents):

```bash
export OPENAI_API_KEY=sk-...
```

Inspect / remove the stored key:

```bash
images auth status
images auth logout
```

## Commands

| Command | What it does |
|---|---|
| `images generate <prompt>` | Text → image |
| `images edit <prompt> -i <file>` | Edit an input image (optional `--mask`) |
| `images variations <prompt> [-i <ref>]` | N coherent variations (`-n 1..10`) |
| `images info` | Print model capabilities + valid options as JSON |
| `images auth login\|logout\|status` | Manage stored API key |

All commands accept `--json` for machine-readable output, and print usage on any bad/unknown input.

### Examples

```bash
# A single 1024x1024 image
images generate "a cyberpunk fox wearing a tiny hat"

# 10 coherent variations at 2K with extra reasoning, saved as JPEGs
images variations "hipster portraits of a corgi" \
  -n 10 -s 2000x1000 -t medium -q high --format jpeg -o ./corgi

# Inpaint: transparent mask pixels define the edit area
images edit "replace the sky with a thunderstorm" \
  -i beach.png -m sky-mask.png

# Agent-friendly output
images variations "product shots" -n 4 --json
```

### Key flags (mirror the gpt-image-2 API)

| Flag | Values | Notes |
|---|---|---|
| `-s, --size` | `1024x1024`, `1024x1536`, `1536x1024`, `2000x1000`, `1000x2000`, `2000x667`, `667x2000`, `auto` | |
| `-q, --quality` | `standard`, `high`, `auto` | `high` ≈ 2× cost |
| `-t, --thinking` | `off`, `low`, `medium`, `high` | Reasoning budget before render |
| `-b, --background` | `auto`, `transparent`, `opaque` | Transparent → PNG alpha |
| `-n, --n` | `1..10` | Batch shares coherent style |
| `--response-format` | `b64_json`, `url` | URLs expire after 1h |
| `--format` | `png`, `jpeg`, `webp` | On-disk format |
| `--seed` | int32 | Loose variance control |
| `--user` | string | Abuse-detection hint (hashed user ID) |

Run `images <command> --help` for the full per-command reference.

## Dev

```bash
git clone https://github.com/theinventor/images-cli
cd images-cli
npm install
npm run dev -- generate "a test image"   # runs TS directly via tsx
npm run build                             # emits ./dist
```

## License

MIT

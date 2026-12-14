import { existsSync } from 'node:fs';

import { config } from 'dotenv';

// dotenv 17 prints an "injected env" line to stdout unless quiet; in stdio mode
// stdout carries the MCP protocol, so that line would corrupt the stream.

// Load .env first (base config)
config({ path: '.env', quiet: true });

// Load .env.local if it exists (overrides)
if (existsSync('.env.local')) {
    config({ path: '.env.local', override: true, quiet: true });
}

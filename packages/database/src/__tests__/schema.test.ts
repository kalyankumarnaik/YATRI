import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('@yatri/database core schema', () => {
  it('defines core identity, RBAC, session rotation, audit, and system models', () => {
    const schema = readFileSync(resolve(process.cwd(), 'prisma/schema.prisma'), 'utf8');
    for (const model of [
      'model Role',
      'model Permission',
      'model User',
      'model Session',
      'model AuditLog',
      'model FeatureFlag',
      'model SystemConfiguration',
    ]) {
      expect(schema).toContain(model);
    }
  });
});

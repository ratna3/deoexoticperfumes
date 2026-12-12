#!/usr/bin/env node
import { execSync } from 'node:child_process';

function run(cmd) {
  return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

try {
  const stagedFiles = run('git diff --cached --name-only')
    .split(/\r?\n/)
    .map((f) => f.trim())
    .filter(Boolean);

  const forbiddenEnvFiles = stagedFiles.filter((file) => {
    const base = file.split('/').pop() || file;
    return base.startsWith('.env') && base !== '.env.example';
  });

  if (forbiddenEnvFiles.length > 0) {
    console.error('❌ Blocked commit: forbidden .env file(s) staged:', forbiddenEnvFiles.join(', '));
    process.exit(1);
  }

  const diff = run('git diff --cached -- . ":(exclude).env.example" ":(exclude)ADMIN_SETUP.md" ":(exclude)scripts/check-secrets.mjs"');
  const secretPatterns = [
    /postgres(?:ql)?:\/\/[^/\s:@]+:[^@\s]+@/i,
    /\bnpg_[A-Za-z0-9_-]{8,}/,
    /\bGOCSPX-[A-Za-z0-9_-]{8,}/,
    /\bvercel_blob_rw_[A-Za-z0-9_-]{10,}/,
    /^(?:\+).*?(?:AUTH_SECRET|AUTH_GOOGLE_SECRET|EXOTIC_READ_WRITE_TOKEN|BLOB_READ_WRITE_TOKEN)=[^\s#]+/m,
  ];

  for (const pattern of secretPatterns) {
    if (pattern.test(diff)) {
      console.error('❌ Blocked commit: staged diff matched a potential secret pattern:', pattern.source);
      process.exit(1);
    }
  }

  console.log('✅ Secret & env-file check passed.');
} catch (error) {
  console.error('Secret check failed:', error instanceof Error ? error.message : String(error));
  process.exit(1);
}

const { resolve } = require('path');
const { cwd, chdir } = require('process');
const { sh } = require('../utils');

// If inside a repo (or a subdir), this returns absolute path to the repo root.
// If not in a repo, it throws.
async function gitRoot(dir) {
  return await sh('git', ['-C', dir, 'rev-parse', '--show-toplevel']);
}

async function ensureRepoDir(repoArg) {
  const start = repoArg ? resolve(repoArg) : cwd();
  try {
    const root = await gitRoot(start);
    if (cwd() !== root) chdir(root);   // switch to repo root so relative paths are stable
    return root;
  } catch {
    throw new Error(`Not a git repo: ${start}`);
  }
}

async function untrackedPaths(repoRoot) {
  const out = await sh('git', ['-C', repoRoot, 'ls-files', '--others', '--exclude-standard']);
  return out.split('\n').filter(Boolean);
}

async function diffForNewFile(repoRoot, relPath) {
  return await sh('git', ['-C', repoRoot, 'diff', '--no-index', 'NUL', `${repoRoot}/${relPath}`]);
}


async function buildDiff(base, head, maxChars, repoArg) {
  const root = await ensureRepoDir(repoArg);

  const uncommitted = await sh('git', ['-C', root, 'diff', head]);
  const committed = await sh('git', ['-C', root, 'diff', `${base}..${head}`]);
  let diff = `${committed}\n${uncommitted}`;
  const untrackedFiles = await untrackedPaths(root);
  for (const filePath of untrackedFiles) {
    const fileDiff = await diffForNewFile(root, filePath);
    diff += `\n${fileDiff}`;
  }
  return diff ? diff.slice(0, maxChars) : '';
}

module.exports = { buildDiff, ensureRepoDir };

const { execFile } = require('child_process');
const { resolve } = require('path');
const { cwd, chdir } = require('process');

function sh(cmd, args, opts = {}) {
  return new Promise((resolveP, reject) => {
    execFile(cmd, args, { maxBuffer: 20 * 1024 * 1024, ...opts }, (err, stdout, stderr) => {
      if (err) return reject(stderr || err);
      resolveP(stdout.trim());
    });
  });
}

// If inside a repo (or a subdir), this returns absolute path to the repo root.
// If not in a repo, it throws.
async function gitRoot(dir) {
  return await sh('git', ['-C', dir, 'rev-parse', '--show-toplevel']);
}

async function ensureRepoDir(repoArg) {
  const start = repoArg ? resolve(repoArg) : cwd();
  // console.log(`Using repo: ${start}`);
  try {
    const root = await gitRoot(start);
    console.log(`Using repo: ${root}`);
    if (cwd() !== root) chdir(root);   // switch to repo root so relative paths are stable
    return root;
  } catch {
    throw new Error(`Not a git repo: ${start}`);
  }
}

async function buildDiff(base, head, maxChars, repoArg) {
  const root = await ensureRepoDir(repoArg);
  const diff = await sh('git', ['diff', `${base}...${head}`], { cwd: root });
  return diff ? diff.slice(0, maxChars) : '';
}

module.exports = { buildDiff, ensureRepoDir };

const { execFile } = require('child_process');
const readline = require('readline');

const utils = {
  sh: (cmd, args, opts = {}) => {
    return new Promise((resolveP, reject) => {
      execFile(cmd, args, { maxBuffer: 20 * 1024 * 1024, ...opts }, (err, stdout, stderr) => {
        if (err) {
          // git diff returns code 1 when there IS a diff. That's not an error for us.
          if (typeof err.code === 'number' && err.code === 1 && cmd === 'git') return resolveP(stdout);
          return reject(new Error(stderr || err.message || String(err)));
        }
        resolveP(stdout.trim());
      });
    });
  },
  rl: readline.createInterface({
    input: process.stdin,
    output: process.stdout
  }),
  getUserInput: (question) => {
    return new Promise((resolve) => {
      utils.rl.question(question, (answer) => {
        resolve(answer);
      });
    });
  }
};

module.exports = utils;

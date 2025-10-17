const readline = require('readline');

const utils = {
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

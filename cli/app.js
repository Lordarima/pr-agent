#! /usr/bin/env node
const fs = require('fs');
const argv = require('yargs').argv;
const config = require('./config');
const utils = require('./utils');
const diff = require('./src/diff');

const parseArguments = () => {
  console.log(argv);
  return {
    base: argv.base || config.BASE_REF || 'main',
    head: argv.head || config.HEAD_REF || 'HEAD',
    out: argv.out || config.OUTPUT_PATH || null,
    help: argv.help || false,
  };
};

const showHelp = () => {
  console.log(`
Usage: pr-review [options]

Options:
  --base <branch>   Base branch to compare against (default: origin/master)
  --head <branch>   Head branch to compare (default: HEAD)
  --out <file>      Output file for the review (default: null)
  --help            Show this help message
`);
};

const app = async () => {
  const { base, head, out, help } = parseArguments();
  if (help) {
    showHelp();
    process.exit(0);
  }
  // Main logic to review PR goes here
  console.log(`Reviewing changes from ${base} to ${head}...`);
  
  const diffText = await diff.buildDiff(base, head, config.MAX_DIFF_CHARS);
  console.log(`Diff length: ${diffText.length} characters`);

  // const context = await utils.getUserInput('Please provide context for these changes: ');
  // const description = await utils.getUserInput('Please provide a description of the changes: ');

  // utils.rl.close();
  // console.log('\nContext:', context);
  // console.log('Description:', description);
};

app().then(() => process.exit(0)).catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
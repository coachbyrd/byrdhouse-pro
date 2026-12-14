const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { SYSTEM_PROMPT } = require('../lib/system-prompt');

const publicFile = fs.readFileSync(path.join(__dirname, '../public/system-prompt.js'), 'utf8');
const sandbox = {};
vm.runInNewContext(publicFile, sandbox);
if (sandbox.SYSTEM_PROMPT !== SYSTEM_PROMPT) {
  console.error('public/system-prompt.js does not match lib/system-prompt.js');
  process.exit(1);
}

const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const required = [
  'Attract Boss',
  'Complete Knowledge Base Loaded',
  'src="/system-prompt.js"',
  "fetch('/api/chat'"
];
for (const snippet of required) {
  if (!html.includes(snippet)) {
    console.error('index.html is missing: ' + snippet);
    process.exit(1);
  }
}

require('../lib/chat');
require('../api/chat');
console.log('check ok');

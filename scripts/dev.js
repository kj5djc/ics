'use strict';

const { spawn } = require('child_process');

function start(cmd, args, label) {
  const proc = spawn(cmd, args, { stdio: 'inherit', shell: true });
  proc.on('exit', code => {
    if (code !== 0) process.exit(code);
  });
  return proc;
}

start('node', ['--watch', 'src/server.js'], 'api');
start('vite', [], 'web');

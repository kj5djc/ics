'use strict';

require('dotenv').config();

const { migrate } = require('../scripts/migrate');
const buildApp = require('./app');
const config = require('./config');
const logger = require('./logger');

async function start() {
  await migrate();
  const app = buildApp();
  app.listen(config.port, () => {
    logger.info({ port: config.port }, 'ICS Forms server started');
  });
}

start().catch(err => {
  logger.error({ err }, 'Failed to start server');
  process.exit(1);
});

process.on('unhandledRejection', reason => {
  logger.error({ reason }, 'Unhandled promise rejection');
});

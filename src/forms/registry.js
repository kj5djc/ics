'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const logger = require('../logger');

const FORMS_DIR = __dirname;

function loadModules() {
  return fs.readdirSync(FORMS_DIR)
    .filter(entry => {
      const full = path.join(FORMS_DIR, entry);
      return fs.statSync(full).isDirectory() && fs.existsSync(path.join(full, 'index.js'));
    })
    .map(entry => require(path.join(FORMS_DIR, entry, 'index.js')));
}

function mountForms(app, deps) {
  const modules = loadModules();
  const manifests = [];

  for (const mod of modules) {
    const router = express.Router();
    mod.mount(router, deps);
    app.use(`/api/forms/${mod.id}`, router);
    manifests.push({ id: mod.id, label: mod.label, title: mod.title });
    logger.info({ id: mod.id }, 'Form module mounted');
  }

  app.get('/api/forms', (req, res) => {
    res.json({ data: manifests });
  });
}

module.exports = { mountForms };

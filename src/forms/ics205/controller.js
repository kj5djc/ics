'use strict';

const service = require('./service');
const pdfService = require('./pdf');
const { parseChannelsCsv } = require('./csv-import');
const channelFunctions = require('./channel-functions');
const logger = require('../../logger');

async function list(req, res, next) {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const result = await service.listForms(req.session.userId, page);
    res.json({ data: result });
  } catch (err) { next(err); }
}

async function get(req, res, next) {
  try {
    const form = await service.getFormWithChannels(parseInt(req.params.id, 10), req.session.userId);
    res.json({ data: form });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const id = await service.createForm(req.session.userId, req.body);
    res.status(201).json({ data: { id } });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    await service.updateForm(parseInt(req.params.id, 10), req.session.userId, req.body);
    res.json({ data: { updated: true } });
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    const deleted = await service.deleteForm(parseInt(req.params.id, 10), req.session.userId);
    res.json({ data: deleted });
  } catch (err) { next(err); }
}

async function restore(req, res, next) {
  try {
    await service.restoreForm(parseInt(req.params.id, 10), req.session.userId);
    res.json({ data: { restored: true } });
  } catch (err) { next(err); }
}

async function pdf(req, res, next) {
  try {
    const formId = parseInt(req.params.id, 10);
    const form = await service.getFormWithChannels(formId, req.session.userId);
    if (form.deleted_at) { const err = new Error('Forbidden'); err.status = 403; throw err; }
    const pdfBytes = await pdfService.generate(form, form.radioChannels);
    const safeName = form.incident_name.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="ICS-205_${safeName}.pdf"`);
    res.setHeader('Content-Length', pdfBytes.byteLength);
    res.send(Buffer.from(pdfBytes));
    logger.info({ userId: req.session.userId, formId }, 'ICS-205 PDF exported');
  } catch (err) { next(err); }
}

async function importCsv(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ error: { message: 'No file uploaded.' } });
    const channels = parseChannelsCsv(req.file.buffer);
    res.json({ data: { channels } });
  } catch (err) {
    logger.error({ err }, 'CSV import error');
    res.status(400).json({ error: { message: 'Failed to parse CSV file.' } });
  }
}

function getChannelFunctions(req, res) {
  res.json({ data: channelFunctions });
}

function getTemplates(req, res) {
  const fs = require('fs');
  const path = require('path');
  const dataDir = path.join(__dirname, 'data');
  if (!fs.existsSync(dataDir)) return res.json({ data: [] });
  const files = fs.readdirSync(dataDir).filter(f => f.endsWith('.json'));
  const templates = files.map(f => {
    const raw = fs.readFileSync(path.join(dataDir, f), 'utf8');
    return { filename: f, ...JSON.parse(raw) };
  });
  res.json({ data: templates });
}

module.exports = { list, get, create, update, remove, restore, pdf, importCsv, getChannelFunctions, getTemplates };

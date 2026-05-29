'use strict';

const service = require('./service');
const pdfService = require('./pdf');
const model = require('./model');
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
    const form = await service.getForm(parseInt(req.params.id, 10), req.session.userId);
    const page = parseInt(req.query.page, 10) || 1;
    const { entries, currentPage, totalPages } = await service.listEntries(form.id, req.session.userId, page);
    res.json({ data: { form, entries, currentPage, totalPages } });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const { name, description } = req.body;
    const id = await service.createForm(req.session.userId, { name, description });
    logger.info({ userId: req.session.userId, formId: id }, 'ICS-214 form created');
    res.status(201).json({ data: { id } });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const { name, description } = req.body;
    await service.updateForm(parseInt(req.params.id, 10), req.session.userId, { name, description });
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

async function createEntry(req, res, next) {
  try {
    const formId = parseInt(req.params.id, 10);
    const id = await service.createEntry(formId, req.session.userId, req.body);
    res.status(201).json({ data: { id } });
  } catch (err) { next(err); }
}

async function updateEntry(req, res, next) {
  try {
    const formId = parseInt(req.params.id, 10);
    const entryId = parseInt(req.params.entryId, 10);
    await service.updateEntry(formId, req.session.userId, entryId, req.body);
    res.json({ data: { updated: true } });
  } catch (err) { next(err); }
}

async function removeEntry(req, res, next) {
  try {
    const formId = parseInt(req.params.id, 10);
    const entryId = parseInt(req.params.entryId, 10);
    await service.deleteEntry(formId, req.session.userId, entryId);
    res.json({ data: { deleted: true } });
  } catch (err) { next(err); }
}

async function restoreEntry(req, res, next) {
  try {
    const formId = parseInt(req.params.id, 10);
    const entryId = parseInt(req.params.entryId, 10);
    await service.restoreEntry(formId, req.session.userId, entryId);
    res.json({ data: { restored: true } });
  } catch (err) { next(err); }
}

async function pdf(req, res, next) {
  try {
    const formId = parseInt(req.params.id, 10);
    const form = await service.getForm(formId, req.session.userId);
    if (form.deleted_at) { const err = new Error('Forbidden'); err.status = 403; throw err; }
    const entries = await model.findAllEntries(formId);
    const username = req.session.user?.username || '';
    const pdfBytes = await pdfService.generate(form, entries, username);
    const safeName = form.name.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="ICS-214_${safeName}.pdf"`);
    res.setHeader('Content-Length', pdfBytes.byteLength);
    res.send(Buffer.from(pdfBytes));
    logger.info({ userId: req.session.userId, formId, entryCount: entries.length }, 'ICS-214 PDF exported');
  } catch (err) { next(err); }
}

module.exports = { list, get, create, update, remove, restore, createEntry, updateEntry, removeEntry, restoreEntry, pdf };

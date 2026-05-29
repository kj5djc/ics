'use strict';

const model = require('./model');
const config = require('../../config');
const logger = require('../../logger');

const PAGE_SIZE = config.pageSize;
const ENTRY_CONTENT_MAX = 254;

async function listForms(userId, page) {
  const total = await model.countByUser(userId);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const forms = await model.findByUser(userId, currentPage);
  return { forms, currentPage, totalPages };
}

async function getForm(id, userId) {
  const form = await model.findById(id);
  if (!form || form.user_id !== userId) {
    const err = new Error('Not found'); err.status = 404; throw err;
  }
  return form;
}

async function createForm(userId, { name, description }) {
  if (!name) { const err = new Error('Name is required.'); err.status = 400; throw err; }
  return model.create({ userId, name, description });
}

async function updateForm(id, userId, { name, description }) {
  if (!name) { const err = new Error('Name is required.'); err.status = 400; throw err; }
  await getForm(id, userId);
  await model.update(id, { name, description });
}

async function deleteForm(id, userId) {
  const form = await getForm(id, userId);
  await model.softDelete(id);
  logger.info({ userId, formId: id }, 'ICS-214 form soft-deleted');
  return { id, name: form.name };
}

async function restoreForm(id, userId) {
  await model.restore(id, userId);
  logger.info({ userId, formId: id }, 'ICS-214 form restored');
}

async function listEntries(formId, userId, page) {
  await getForm(formId, userId);
  const total = await model.countEntries(formId);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const entries = await model.findEntries(formId, currentPage);
  return { entries, currentPage, totalPages };
}

async function createEntry(formId, userId, { content }) {
  await getForm(formId, userId);
  if (!content) { const err = new Error('Content is required.'); err.status = 400; throw err; }
  if (content.length > ENTRY_CONTENT_MAX) {
    const err = new Error(`Content must be ${ENTRY_CONTENT_MAX} characters or fewer.`); err.status = 400; throw err;
  }
  return model.createEntry({ formId, content });
}

async function updateEntry(formId, userId, entryId, { content }) {
  await getForm(formId, userId);
  if (!content || content.length > ENTRY_CONTENT_MAX) {
    const err = new Error('Invalid content.'); err.status = 400; throw err;
  }
  await model.updateEntry(entryId, content);
}

async function deleteEntry(formId, userId, entryId) {
  await getForm(formId, userId);
  await model.softDeleteEntry(entryId, formId);
  logger.info({ userId, formId, entryId }, 'ICS-214 entry soft-deleted');
}

async function restoreEntry(formId, userId, entryId) {
  await getForm(formId, userId);
  await model.restoreEntry(entryId, formId);
  logger.info({ userId, formId, entryId }, 'ICS-214 entry restored');
}

module.exports = { listForms, getForm, createForm, updateForm, deleteForm, restoreForm, listEntries, createEntry, updateEntry, deleteEntry, restoreEntry };

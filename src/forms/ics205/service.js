'use strict';

const model = require('./model');
const config = require('../../config');
const logger = require('../../logger');

const PAGE_SIZE = config.pageSize;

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

async function getFormWithChannels(id, userId) {
  const form = await getForm(id, userId);
  form.radioChannels = await model.findChannels(id);
  return form;
}

async function createForm(userId, data) {
  if (!data.incident_name) {
    const err = new Error('Incident name is required.'); err.status = 400; throw err;
  }
  const id = await model.create({ ...data, userId });
  logger.info({ userId, formId: id }, 'ICS-205 form created');
  return id;
}

async function updateForm(id, userId, data) {
  if (!data.incident_name) {
    const err = new Error('Incident name is required.'); err.status = 400; throw err;
  }
  await getForm(id, userId);
  await model.update(id, data);
  logger.info({ userId, formId: id }, 'ICS-205 form updated');
}

async function deleteForm(id, userId) {
  const form = await getForm(id, userId);
  await model.softDelete(id);
  logger.info({ userId, formId: id }, 'ICS-205 form soft-deleted');
  return { id, incident_name: form.incident_name };
}

async function restoreForm(id, userId) {
  await model.restore(id, userId);
  logger.info({ userId, formId: id }, 'ICS-205 form restored');
}

module.exports = { listForms, getForm, getFormWithChannels, createForm, updateForm, deleteForm, restoreForm };

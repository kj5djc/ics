'use strict';

const path = require('path');
const fs = require('fs');
const { PDFDocument, StandardFonts } = require('pdf-lib');

const FORMS_DIR = path.join(__dirname, 'assets');
const MAIN_FORM_BYTES = fs.readFileSync(path.join(FORMS_DIR, 'ics-214.pdf'));
const PAGE2_FORM_BYTES = fs.readFileSync(path.join(FORMS_DIR, 'ics-214-page2.pdf'));

const PAGE1_ROWS = 24;
const PAGE2A_ROWS = 24;
const PAGE2B_ROWS = 12;
const PAGE2_ROWS = PAGE2A_ROWS + PAGE2B_ROWS;
const MAIN_FORM_ROWS = PAGE1_ROWS + PAGE2_ROWS;

function fmtDate(d) {
  const dt = new Date(d);
  return `${String(dt.getMonth() + 1).padStart(2, '0')}/${String(dt.getDate()).padStart(2, '0')}/${dt.getFullYear()}`;
}

function fmtTime(d) {
  const dt = new Date(d);
  return String(dt.getHours()).padStart(2, '0') + String(dt.getMinutes()).padStart(2, '0');
}

function fmtDT(d) {
  return `${fmtDate(d)} ${fmtTime(d)}`;
}

function safeFill(form, name, value) {
  try { form.getTextField(name).setText(String(value ?? '')); } catch (_) {}
}

async function fillMainDoc(doc, font, form, entries, username) {
  const pdfForm = doc.getForm();
  const now = new Date();
  const opFrom = new Date(form.created_at);
  const opTo = entries.length > 0 ? new Date(entries[entries.length - 1].created_at) : now;

  safeFill(pdfForm, '1 Incident Name_19', form.name);
  safeFill(pdfForm, '3 Name', username);
  safeFill(pdfForm, 'NameRow1_3', username);
  safeFill(pdfForm, '1 Incident Name_20', form.name);
  safeFill(pdfForm, 'Date From', fmtDate(opFrom));
  safeFill(pdfForm, 'Date To',   fmtDate(opTo));
  safeFill(pdfForm, 'Time From', fmtTime(opFrom));
  safeFill(pdfForm, 'Time To',   fmtTime(opTo));

  for (let i = 0; i < PAGE1_ROWS && i < entries.length; i++) {
    safeFill(pdfForm, `DateTimeRow${i + 1}`,          fmtDT(entries[i].created_at));
    safeFill(pdfForm, `Notable ActivitiesRow${i + 1}`, entries[i].content);
  }
  for (let i = 0; i < PAGE2A_ROWS; i++) {
    const ui = i + PAGE1_ROWS;
    if (ui >= entries.length) break;
    safeFill(pdfForm, `DateTimeRow${i + 1}_2`,          fmtDT(entries[ui].created_at));
    safeFill(pdfForm, `Notable ActivitiesRow${i + 1}_2`, entries[ui].content);
  }
  for (let i = 0; i < PAGE2B_ROWS; i++) {
    const ui = i + PAGE1_ROWS + PAGE2A_ROWS;
    if (ui >= entries.length) break;
    safeFill(pdfForm, `DateTimeRow${i + 25}`,          fmtDT(entries[ui].created_at));
    safeFill(pdfForm, `Notable ActivitiesRow${i + 25}`, entries[ui].content);
  }

  safeFill(pdfForm, '8 Prepared by Name',   username);
  safeFill(pdfForm, 'DateTime_15',          fmtDT(now));
  safeFill(pdfForm, '8 Prepared by Name_2', username);
  safeFill(pdfForm, 'DateTime_16',          fmtDT(now));
  pdfForm.updateFieldAppearances(font);
}

async function fillExtraPage(doc, font, form, entries, offset, username) {
  const pdfForm = doc.getForm();
  const now = new Date();
  safeFill(pdfForm, '1 Incident Name_20', form.name);
  for (let i = 0; i < PAGE2A_ROWS; i++) {
    const ui = i + offset;
    if (ui >= entries.length) break;
    safeFill(pdfForm, `DateTimeRow${i + 1}_2`,          fmtDT(entries[ui].created_at));
    safeFill(pdfForm, `Notable ActivitiesRow${i + 1}_2`, entries[ui].content);
  }
  for (let i = 0; i < PAGE2B_ROWS; i++) {
    const ui = i + offset + PAGE2A_ROWS;
    if (ui >= entries.length) break;
    safeFill(pdfForm, `DateTimeRow${i + 25}`,          fmtDT(entries[ui].created_at));
    safeFill(pdfForm, `Notable ActivitiesRow${i + 25}`, entries[ui].content);
  }
  safeFill(pdfForm, '8 Prepared by Name_2', username);
  safeFill(pdfForm, 'DateTime_16',          fmtDT(now));
  pdfForm.updateFieldAppearances(font);
}

async function generate(form, entries, username) {
  const mainDoc = await PDFDocument.load(MAIN_FORM_BYTES);
  const mainFont = await mainDoc.embedFont(StandardFonts.Helvetica);
  await fillMainDoc(mainDoc, mainFont, form, entries, username);

  let offset = MAIN_FORM_ROWS;
  while (offset < entries.length) {
    const extraDoc = await PDFDocument.load(PAGE2_FORM_BYTES);
    const extraFont = await extraDoc.embedFont(StandardFonts.Helvetica);
    await fillExtraPage(extraDoc, extraFont, form, entries, offset, username);
    const extraBytes = await extraDoc.save();
    const extraLoaded = await PDFDocument.load(extraBytes);
    const indices = [...Array(extraLoaded.getPageCount()).keys()];
    const copiedPages = await mainDoc.copyPages(extraLoaded, indices);
    copiedPages.forEach(p => mainDoc.addPage(p));
    offset += PAGE2_ROWS;
  }

  return mainDoc.save();
}

module.exports = { generate };

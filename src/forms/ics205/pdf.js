'use strict';

const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const fs = require('fs').promises;
const path = require('path');

const PAGE_SIZE = 8;
const BLACK = rgb(0, 0, 0);

const HEADER_COORDS = {
  incidentName:        { x: 44,  y: 509, w: 220, h: 34 },
  dateTimePrepared:    { x: 299, y: 509, w: 207, h: 34 },
  dateFrom:            { x: 566, y: 529, w: 53,  h: 13 },
  dateTo:              { x: 673, y: 527, w: 53,  h: 13 },
  timeFrom:            { x: 566, y: 513, w: 53,  h: 13 },
  timeTo:              { x: 673, y: 510, w: 53,  h: 13 },
  specialInstructions: { x: 40,  y: 90,  w: 715, h: 88 },
  preparedByName:      { x: 293, y: 72,  w: 197, h: 17 },
  iapPage:             { x: 259, y: 55,  w: 63,  h: 14 },
  dateTime:            { x: 391, y: 57,  w: 359, h: 13 },
};

const ROW_Y = [425, 392, 359, 326, 293, 260, 227, 194];
const ROW_H = [29,  30,  30,  30,  30,  30,  30,  30];

const COL = {
  zone:        { x: 38,  w: 28  },
  ch:          { x: 69,  w: 20  },
  function:    { x: 91,  w: 83  },
  channelName: { x: 177, w: 97  },
  assignment:  { x: 276, w: 60  },
  rxFreq:      { x: 339, w: 43  },
  rxTone:      { x: 384, w: 52  },
  txFreq:      { x: 438, w: 43  },
  txTone:      { x: 483, w: 52  },
  mode:        { x: 537, w: 56  },
  remarks:     { x: 595, w: 159 },
};

function formatDate(date) {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
}

function truncate(text, maxWidth, font, fontSize) {
  let s = String(text || '');
  while (s.length > 0 && font.widthOfTextAtSize(s, fontSize) > maxWidth - 3) s = s.slice(0, -1);
  return s;
}

function drawCell(page, font, value, x, y, w, h, fontSize = 7.5) {
  if (!value) return;
  const text = truncate(value, w, font, fontSize);
  if (!text) return;
  const textY = y + (h - fontSize) / 2;
  page.drawText(text, { x: x + 2, y: textY, size: fontSize, font, color: BLACK });
}

function drawHeader(page, font, formData, pageNum, totalPages) {
  const c = HEADER_COORDS;
  drawCell(page, font, formData.incident_name, c.incidentName.x, c.incidentName.y, c.incidentName.w, c.incidentName.h, 10);
  const dtp = `${formatDate(formData.date_prepared)} ${formData.time_prepared || ''}`.trim();
  drawCell(page, font, dtp, c.dateTimePrepared.x, c.dateTimePrepared.y, c.dateTimePrepared.w, c.dateTimePrepared.h, 9);
  drawCell(page, font, formatDate(formData.operational_period_date_from), c.dateFrom.x, c.dateFrom.y, c.dateFrom.w, c.dateFrom.h, 7);
  drawCell(page, font, formatDate(formData.operational_period_date_to),   c.dateTo.x,   c.dateTo.y,   c.dateTo.w,   c.dateTo.h,   7);
  drawCell(page, font, formData.operational_period_time_from || '',       c.timeFrom.x, c.timeFrom.y, c.timeFrom.w, c.timeFrom.h, 7);
  drawCell(page, font, formData.operational_period_time_to || '',         c.timeTo.x,   c.timeTo.y,   c.timeTo.w,   c.timeTo.h,   7);
  if (formData.special_instructions) {
    page.drawText(String(formData.special_instructions), {
      x: c.specialInstructions.x + 2, y: c.specialInstructions.y + c.specialInstructions.h - 9,
      size: 8, font, color: BLACK, maxWidth: c.specialInstructions.w - 4, lineHeight: 10,
    });
  }
  drawCell(page, font, formData.prepared_by_name, c.preparedByName.x, c.preparedByName.y, c.preparedByName.w, c.preparedByName.h, 8);
  drawCell(page, font, `${pageNum} of ${totalPages}`, c.iapPage.x, c.iapPage.y, c.iapPage.w, c.iapPage.h, 8);
  drawCell(page, font, formData.approved_by_datetime, c.dateTime.x, c.dateTime.y, c.dateTime.w, c.dateTime.h, 8);
}

function drawChannels(page, font, channelChunk) {
  channelChunk.forEach((channel, idx) => {
    const y = ROW_Y[idx];
    const h = ROW_H[idx];
    const txFreq = channel.tx_freq || String(parseFloat(channel.rx_freq) || '');
    drawCell(page, font, channel.zone,           COL.zone.x,        y, COL.zone.w,        h);
    drawCell(page, font, channel.channel_number, COL.ch.x,          y, COL.ch.w,          h);
    drawCell(page, font, channel.function,       COL.function.x,    y, COL.function.w,    h);
    drawCell(page, font, channel.channel_name,   COL.channelName.x, y, COL.channelName.w, h);
    drawCell(page, font, channel.assignment,     COL.assignment.x,  y, COL.assignment.w,  h);
    drawCell(page, font, channel.rx_freq,        COL.rxFreq.x,      y, COL.rxFreq.w,      h);
    drawCell(page, font, channel.rx_tone,        COL.rxTone.x,      y, COL.rxTone.w,      h);
    drawCell(page, font, txFreq,                 COL.txFreq.x,      y, COL.txFreq.w,      h);
    drawCell(page, font, channel.tx_tone,        COL.txTone.x,      y, COL.txTone.w,      h);
    drawCell(page, font, channel.mode,           COL.mode.x,        y, COL.mode.w,        h);
    drawCell(page, font, channel.remarks,        COL.remarks.x,     y, COL.remarks.w,     h);
  });
}

async function generate(formData, channels = []) {
  const templatePath = path.join(__dirname, 'assets', 'ics-205.pdf');
  const templateBytes = await fs.readFile(templatePath);

  const sorted = [...channels].sort((a, b) => {
    if (a.sort_order !== b.sort_order) return (a.sort_order || 0) - (b.sort_order || 0);
    return (a.id || 0) - (b.id || 0);
  });

  const chunks = sorted.length === 0 ? [[]] : [];
  for (let i = 0; i < sorted.length; i += PAGE_SIZE) chunks.push(sorted.slice(i, i + PAGE_SIZE));

  const mergedPdf = await PDFDocument.create();
  const font = await mergedPdf.embedFont(StandardFonts.Helvetica);
  const templateDoc = await PDFDocument.load(templateBytes);
  const [templateXObject] = await mergedPdf.embedPdf(templateDoc, [0]);
  const { width, height } = templateDoc.getPage(0).getSize();
  const totalPages = chunks.length;

  for (let pageNum = 0; pageNum < totalPages; pageNum++) {
    const page = mergedPdf.addPage([width, height]);
    page.drawPage(templateXObject);
    drawHeader(page, font, formData, pageNum + 1, totalPages);
    drawChannels(page, font, chunks[pageNum]);
  }

  return mergedPdf.save();
}

module.exports = { generate };

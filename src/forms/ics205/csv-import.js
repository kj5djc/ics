'use strict';

const { parse } = require('csv-parse/sync');

const EXPECTED_HEADERS = ['zone', 'channel_number', 'function', 'channel_name', 'assignment', 'rx_freq', 'rx_tone', 'tx_freq', 'tx_tone', 'mode', 'remarks'];

function parseChannelsCsv(buffer) {
  const records = parse(buffer, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  return records.map(row => ({
    zone:           row.zone || null,
    channel_number: row.channel_number || null,
    function:       row.function || null,
    channel_name:   row.channel_name || null,
    assignment:     row.assignment || null,
    rx_freq:        row.rx_freq || null,
    rx_tone:        row.rx_tone || null,
    tx_freq:        row.tx_freq || null,
    tx_tone:        row.tx_tone || null,
    mode:           row.mode || null,
    remarks:        row.remarks || null,
  }));
}

module.exports = { parseChannelsCsv, EXPECTED_HEADERS };

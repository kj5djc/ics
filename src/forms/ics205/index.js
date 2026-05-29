'use strict';

const multer = require('multer');
const controller = require('./controller');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 1024 * 1024 } });

module.exports = {
  id: 'ics205',
  label: 'ICS-205',
  title: 'Incident Radio Communications Plan',

  mount(router, { requireAuth }) {
    router.get('/channel-functions', controller.getChannelFunctions);
    router.get('/templates',         requireAuth, controller.getTemplates);
    router.post('/import-csv',       requireAuth, upload.single('file'), controller.importCsv);
    router.get('/',                  requireAuth, controller.list);
    router.post('/',                 requireAuth, controller.create);
    router.get('/:id',               requireAuth, controller.get);
    router.put('/:id',               requireAuth, controller.update);
    router.delete('/:id',            requireAuth, controller.remove);
    router.post('/:id/restore',      requireAuth, controller.restore);
    router.get('/:id/pdf',           requireAuth, controller.pdf);
  },
};

'use strict';

const controller = require('./controller');

module.exports = {
  id: 'ics214',
  label: 'ICS-214',
  title: 'Activity Log',

  mount(router, { requireAuth }) {
    router.get('/',                           requireAuth, controller.list);
    router.post('/',                          requireAuth, controller.create);
    router.get('/:id',                        requireAuth, controller.get);
    router.put('/:id',                        requireAuth, controller.update);
    router.delete('/:id',                     requireAuth, controller.remove);
    router.post('/:id/restore',               requireAuth, controller.restore);
    router.get('/:id/pdf',                    requireAuth, controller.pdf);
    router.post('/:id/entries',               requireAuth, controller.createEntry);
    router.put('/:id/entries/:entryId',       requireAuth, controller.updateEntry);
    router.delete('/:id/entries/:entryId',    requireAuth, controller.removeEntry);
    router.post('/:id/entries/:entryId/restore', requireAuth, controller.restoreEntry);
  },
};

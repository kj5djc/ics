import { List } from './List';
import { Edit } from './Edit';
import { Import } from './Import';

export default {
  id: 'ics205',
  title: 'ICS-205 Radio Communications Plan',
  icon: 'radio',
  routes: [
    { path: '/forms/ics205',                component: List },
    { path: '/forms/ics205/new',            component: Edit },
    { path: '/forms/ics205/:id/edit',       component: Edit },
    { path: '/forms/ics205/:id/import',     component: Import },
  ],
};

import { List } from './List';
import { Edit } from './Edit';

export default {
  id: 'ics214',
  title: 'ICS-214 Activity Log',
  icon: 'clipboard',
  routes: [
    { path: '/forms/ics214',         component: List },
    { path: '/forms/ics214/:id',     component: Edit },
  ],
};

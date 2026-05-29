import ics205 from './ics205/manifest';
import ics214 from './ics214/manifest';

const forms = [ics205, ics214];

export function getRoutes() {
  return forms.flatMap(f => f.routes);
}

export default forms;

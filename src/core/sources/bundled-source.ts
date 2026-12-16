import defaultList from '../../../lists/default.json';
import type { CompanyList } from '../lists';
import type { ListSource } from './list-source';

/** The default list shipped inside the extension package (lists/default.json). */
export const bundledDefaultList: ListSource = {
  id: 'bundled-default',
  load: async () => defaultList as CompanyList,
};

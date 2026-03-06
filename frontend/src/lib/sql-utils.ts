import { FeatureFlag, ChangeType } from './types';

export function generateSQL(type: ChangeType, flag: FeatureFlag): string {
  const table = 'feature_flags';
  const truncatedUser = flag.last_mod_user.split('@')[0];
  
  switch (type) {
    case 'insert':
      return `INSERT INTO ${table} (description, config_value, config_value_extended, last_mod_user, last_mod_date) VALUES ('${flag.description}', ${flag.config_value}, '${flag.config_value_extended}', '${truncatedUser}', '${flag.last_mod_date}');`;
    case 'update':
      return `UPDATE ${table} SET description = '${flag.description}', config_value = ${flag.config_value}, config_value_extended = '${flag.config_value_extended}', last_mod_user = '${truncatedUser}', last_mod_date = '${flag.last_mod_date}' WHERE id = ${flag.id};`;
    case 'delete':
      return `DELETE FROM ${table} WHERE id = ${flag.id};`;
    default:
      return '';
  }
}

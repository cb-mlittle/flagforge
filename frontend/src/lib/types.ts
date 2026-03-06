export interface Environment {
  label: string;
  db_host: string;
  db_name: string;
  db_user: string;
  db_pass: string;
}

export interface FeatureFlag {
  id: number;
  description: string;
  config_value: number;
  config_value_extended: string;
  last_mod_user: string;
  last_mod_date: string;
}

export type ChangeType = 'insert' | 'update' | 'delete';

export interface TrackedChange {
  id: string;
  type: ChangeType;
  environment: string;
  flag: FeatureFlag;
  previousFlag?: FeatureFlag;
  sql: string;
  timestamp: string;
  selected: boolean;
}

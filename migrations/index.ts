import * as migration_20260423_190324 from './20260423_190324';

export const migrations = [
  {
    up: migration_20260423_190324.up,
    down: migration_20260423_190324.down,
    name: '20260423_190324'
  },
];

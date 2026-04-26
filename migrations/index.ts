import * as migration_20260423_190324 from './20260423_190324';
import * as migration_20260425_153113 from './20260425_153113';

export const migrations = [
  {
    up: migration_20260423_190324.up,
    down: migration_20260423_190324.down,
    name: '20260423_190324',
  },
  {
    up: migration_20260425_153113.up,
    down: migration_20260425_153113.down,
    name: '20260425_153113'
  },
];

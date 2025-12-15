import { clearDatabase, closeDatabase } from './test-helpers';

beforeAll(async () => {
  // GLOBAL SETUPP
  await clearDatabase();
});

afterAll(async () => {
  // GLOBAL CLEANUP
  await closeDatabase();
});

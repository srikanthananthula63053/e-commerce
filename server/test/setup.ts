import { config } from 'dotenv';
import path from 'path';

// Loaded before any test file (and before src/config/env.ts's own validation runs),
// so the test suite always talks to the ecommerce_test database, never dev data.
config({ path: path.resolve(__dirname, '../.env.test') });

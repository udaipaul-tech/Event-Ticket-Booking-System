// Load test environment variables before all tests
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env.test') });

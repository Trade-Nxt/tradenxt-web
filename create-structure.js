const fs = require('fs');
const path = require('path');

// Create directory structure
const dirs = [
  'src',
  'src/lib',
  'src/components',
  'src/components/ui',
  'src/components/layout',
  'src/pages',
  'src/pages/auth',
  'src/pages/dashboard',
  'src/stores',
  'src/services',
  'src/types',
  'src/hooks'
];

dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`Created directory: ${dir}`);
  }
});

console.log('Directory structure created successfully!');
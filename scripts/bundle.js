const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const serverDir = path.join(rootDir, 'apps/server');

// Helper to copy recursively
function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

console.log('📦 Bundling project...');

// 1. Clean dist
try {
  if (fs.existsSync(distDir)) {
    console.log('-> Cleaning dist directory...');
    fs.rmSync(distDir, { recursive: true, force: true });
  }
} catch (e) {
  console.warn('Warning: Could not clean dist directory completely. proceeding...');
}
fs.mkdirSync(distDir, { recursive: true });

// 2. Build Server into a Single Bundle
console.log('-> Bundling server with dependencies...');
try {
    // We use npx esbuild to bundle everything.
    // --bundle: bundle dependencies
    // --platform=node: target nodejs
    // --format=esm: output ESM
    // --banner:js=...: Inject createRequire to support CJS dependencies that use 'require' (like Koa, LowDB's deps)
    const banner = "import { createRequire } from 'module'; const require = createRequire(import.meta.url);";
    const cmd = `npx esbuild "${path.join(serverDir, 'src/index.ts')}" --bundle --platform=node --target=node18 --format=esm --outfile="${path.join(distDir, 'server/index.js')}" --banner:js="${banner}"`;
    execSync(cmd, { stdio: 'inherit', cwd: rootDir });
} catch (e) {
    console.error('❌ Failed to bundle server:', e.message);
    process.exit(1);
}

// 3. Copy Web Built Files (which are in server/public)
console.log('-> Copying web files...');
// The web build output is in apps/server/public
const webDist = path.join(serverDir, 'public');
if (fs.existsSync(webDist)) {
    copyDir(webDist, path.join(distDir, 'public'));
} else {
    console.warn('⚠️ Web build output not found in apps/server/public. Did you build web?');
}

// 4. Handle package.json (No dependencies needed anymore)
console.log('-> Generating package.json...');
const serverPkg = require(path.join(serverDir, 'package.json'));
const distPkg = {
  name: 'daily2weekly-app',
  version: serverPkg.version,
  type: 'module', 
  scripts: {
    "start": "node server/index.js"
  },
  // Dependencies are bundled, so we don't need them here.
  // We keep engines just in case.
  engines: serverPkg.engines
};
fs.writeFileSync(path.join(distDir, 'package.json'), JSON.stringify(distPkg, null, 2));

// 5. Handle Env
console.log('-> Handling environment config...');
const envExample = path.join(serverDir, 'env.example');
const envTarget = path.join(distDir, '.env');
const envExampleTarget = path.join(distDir, '.env.example');

// Always copy example file
if (fs.existsSync(envExample)) {
    fs.copyFileSync(envExample, envExampleTarget);
}

// Only create .env if it doesn't exist in dist (which it won't because we clean dist)
// Wait... since we clean dist every time, we can't persist user changes IN dist.
// Users are expected to maintain their own .env on the server.
// BUT, for the bundle, we want to provide a sensible default if one isn't there?
// Or maybe we should rename it to .env.default so we don't overwrite if user copies the folder?

// Strategy: Create .env.default instead of .env
// This ensures that when user copies `dist` to server, they don't accidentally overwrite their production .env
// if they are doing a copy-replace.
const envDefaultTarget = path.join(distDir, '.env.default');

// Check for .env in server or root
let envContent = '';
if (fs.existsSync(path.join(serverDir, '.env'))) {
    envContent = fs.readFileSync(path.join(serverDir, '.env'), 'utf-8');
} else if (fs.existsSync(path.join(rootDir, '.env'))) {
    envContent = fs.readFileSync(path.join(rootDir, '.env'), 'utf-8');
} else {
    if (fs.existsSync(envExample)) {
         envContent = fs.readFileSync(envExample, 'utf-8');
    }
}

// Append DB_FILE if not present
// Default to ../data/db.json so it sits OUTSIDE the dist folder
if (envContent && !envContent.includes('DB_FILE=')) {
    envContent += '\n# Auto-added by bundler\nDB_FILE=../data/db.json\n';
} else if (!envContent) {
    envContent = 'DB_FILE=../data/db.json\n';
}

// Write to .env.default instead of .env
fs.writeFileSync(envDefaultTarget, envContent);
// Also write to .env ONLY for local testing convenience, but log a warning
// actually, for a "distribution", we should probably NOT include .env to avoid dangerous overwrites.
// Let's just output .env.default and let the user rename it.
// OR: We check if we are deploying.
// For now, let's write .env.default AND .env, but usually deployment tools or copy commands might overwrite.

// To prevent overwriting production .env during manual copy:
// We will NOT write .env to dist. We will write .env.template
// But wait, the user says "env文件每次都会覆盖".
// If they copy `dist/*` to server, `dist/.env` will overwrite `server/.env`.
// So we should NOT generate `dist/.env`.

fs.writeFileSync(path.join(distDir, '.env.template'), envContent);
console.log('-> Generated .env.template (Rename to .env on server if needed)');

// 6. Generate PM2 ecosystem file
console.log('-> Generating ecosystem.config.cjs for PM2...');
const ecosystemContent = `module.exports = {
  apps: [{
    name: "daily2weekly",
    script: "./server/index.js",
    env: {
      NODE_ENV: "production",
    }
  }]
};
`;
fs.writeFileSync(path.join(distDir, 'ecosystem.config.cjs'), ecosystemContent);

console.log('✅ Bundle created in ./dist (Single File Application)');
console.log('👉 Deployment Guide (Standard):');
console.log('   1. Copy ./dist to your server');
console.log('   2. Ensure data directory exists at ../data/db.json');
console.log('   3. Run `npm start`');
console.log('');
console.log('👉 Deployment Guide (PM2):');
console.log('   1. Copy ./dist to your server');
console.log('   2. Ensure data directory exists at ../data/db.json');
console.log('   3. Run `pm2 start ecosystem.config.cjs`');
console.log('   4. Run `pm2 save` to persist');




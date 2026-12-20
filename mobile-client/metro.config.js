const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

// The API client is shared with the dashboard and lives in ../client.
const shared = path.resolve(__dirname, '../client/src/components/common/shared');
const config = getDefaultConfig(__dirname);

config.watchFolders = [shared];
// files outside this folder still resolve their packages from here
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];
config.resolver.disableHierarchicalLookup = false;
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === '@jumpjob/shared') {
    return { type: 'sourceFile', filePath: path.join(shared, 'index.ts') };
  }
  // never pick up the dashboard's own copy of a package
  if (name === 'zod' || name.startsWith('zod/')) {
    return context.resolveRequest({ ...context, originModulePath: __filename }, name, platform);
  }
  return context.resolveRequest(context, name, platform);
};

module.exports = config;

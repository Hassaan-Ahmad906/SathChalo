// Resolve the documented Babel transformer from the installed Expo package.
// Expo can own a nested @expo/metro-config; the SVG package's root resolver
// otherwise returns null after npm deduplication (including lazy JS chunks).
const { createRequire } = require('node:module');
const fromExpo = createRequire(require.resolve('expo/package.json'));
const { createTransformer } = require('react-native-svg-transformer');
module.exports.transform = createTransformer(fromExpo('@expo/metro-config/babel-transformer'));

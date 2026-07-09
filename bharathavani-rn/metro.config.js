const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

let exclusionList;
try {
  exclusionList = require('metro-config/src/defaults/exclusionList');
} catch (e) {
  try {
    exclusionList = require('metro-config/src/defaults/blacklist');
  } catch (err) {
    exclusionList = () => /$.^/;
  }
}

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  resolver: {
    blockList: exclusionList([
      /[/\\]android[/\\].*/,
      /[/\\]ios[/\\].*/,
    ]),
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);

const { withGradleProperties } = require('expo/config-plugins');

// Install the ARM64 shared libraries on disk so Android's ABI translation can load them too.
module.exports = function withAndroidPackaging(config) {
  return withGradleProperties(config, (mod) => {
    const key = 'expo.useLegacyPackaging';
    mod.modResults = mod.modResults.filter((row) => row.type !== 'property' || row.key !== key);
    mod.modResults.push({ type: 'property', key, value: 'true' });
    return mod;
  });
};

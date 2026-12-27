/**
 * Keeps what the app stores on an Android phone on that phone.
 *
 * `android.allowBackup: false` in `app.json` stops the copy to the person's
 * Google account. On Android 12 and later, some makers' phones still copy an
 * app's data straight to a new phone when it is set up. Android only leaves
 * an app out of that if the app ships a rules file saying so, and this adds
 * one that leaves everything out of both kinds of copy.
 *
 * The saved list, notification choices and the sign-in are all kept on the
 * phone, and the Privacy Policy says they stay there.
 *
 * Android's guide: https://developer.android.com/identity/data/autobackup
 */
const fs = require('node:fs');
const path = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

/** The file's name under `res/xml`, without its ending */
const RULES_RESOURCE = 'data_extraction_rules';

/** Every place Android can copy an app's data from */
const DOMAINS = [
  'root',
  'file',
  'database',
  'sharedpref',
  'external',
  'device_root',
  'device_file',
  'device_database',
  'device_sharedpref',
];

// A section with no rules, or a missing one, means "copy everything". So each
// section names every place and leaves all of it out. There is no "include":
// one would switch Android to copying only what is listed.
const buildRulesXml = () => {
  const excludes = DOMAINS.map((domain) => `    <exclude domain="${domain}" path="." />`).join(
    '\n',
  );

  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<!-- Written by plugins/withNoDeviceTransfer.js. Nothing the app stores leaves the phone. -->',
    '<data-extraction-rules>',
    '  <cloud-backup>',
    excludes,
    '  </cloud-backup>',
    '  <device-transfer>',
    excludes,
    '  </device-transfer>',
    '</data-extraction-rules>',
    '',
  ].join('\n');
};

const applyToManifest = (manifest) => {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  application.$['android:dataExtractionRules'] = `@xml/${RULES_RESOURCE}`;
  return manifest;
};

const writeRulesFile = async (androidProjectRoot) => {
  const directory = path.join(androidProjectRoot, 'app', 'src', 'main', 'res', 'xml');
  await fs.promises.mkdir(directory, { recursive: true });
  await fs.promises.writeFile(path.join(directory, `${RULES_RESOURCE}.xml`), buildRulesXml());
};

const withNoDeviceTransfer = (config) => {
  const withManifest = withAndroidManifest(config, (current) => {
    current.modResults = applyToManifest(current.modResults);
    return current;
  });

  return withDangerousMod(withManifest, [
    'android',
    async (current) => {
      await writeRulesFile(current.modRequest.platformProjectRoot);
      return current;
    },
  ]);
};

module.exports = withNoDeviceTransfer;
module.exports.DOMAINS = DOMAINS;
module.exports.RULES_RESOURCE = RULES_RESOURCE;
module.exports.applyToManifest = applyToManifest;
module.exports.buildRulesXml = buildRulesXml;
module.exports.writeRulesFile = writeRulesFile;

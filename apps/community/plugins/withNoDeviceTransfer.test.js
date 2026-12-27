const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { describe, it } = require('node:test');
const { XML } = require('expo/config-plugins');

const withNoDeviceTransfer = require('./withNoDeviceTransfer');
const { DOMAINS, RULES_RESOURCE, applyToManifest, buildRulesXml, writeRulesFile } =
  withNoDeviceTransfer;

// Every place Android can copy an app's data from, per its backup guide
const EVERY_DOMAIN = [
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

const manifest = () => ({
  manifest: {
    application: [{ $: { 'android:name': '.MainApplication', 'android:allowBackup': 'false' } }],
  },
});

describe('the rules file', () => {
  it('covers every place Android can copy from', () => {
    assert.deepEqual([...DOMAINS].sort(), [...EVERY_DOMAIN].sort());
  });

  for (const section of ['cloud-backup', 'device-transfer']) {
    it(`leaves the whole of every place out of ${section}`, async () => {
      const rules = (await XML.parseXMLAsync(buildRulesXml()))['data-extraction-rules'];
      const excluded = rules[section][0].exclude.map((rule) => rule.$);

      assert.deepEqual(excluded.map((rule) => rule.domain).sort(), [...EVERY_DOMAIN].sort());
      for (const rule of excluded) {
        assert.equal(rule.path, '.');
      }
    });

    // One "include" would switch Android to copying only what is listed, and
    // a missing section means everything is copied
    it(`includes nothing in ${section}`, async () => {
      const rules = (await XML.parseXMLAsync(buildRulesXml()))['data-extraction-rules'];
      assert.equal(rules[section].length, 1);
      assert.equal(rules[section][0].include, undefined);
    });
  }
});

describe('the app manifest', () => {
  it('points Android at the rules file', () => {
    const application = applyToManifest(manifest()).manifest.application[0].$;
    assert.equal(application['android:dataExtractionRules'], `@xml/${RULES_RESOURCE}`);
  });

  it('leaves backup switched off', () => {
    const application = applyToManifest(manifest()).manifest.application[0].$;
    assert.equal(application['android:allowBackup'], 'false');
  });
});

describe('the build', () => {
  const scratch = () => fs.mkdtempSync(path.join(os.tmpdir(), 'no-device-transfer-'));

  it('writes the rules file where Android looks for it', async () => {
    const androidRoot = scratch();
    await writeRulesFile(androidRoot);

    const written = path.join(
      androidRoot,
      'app',
      'src',
      'main',
      'res',
      'xml',
      `${RULES_RESOURCE}.xml`,
    );
    assert.equal(fs.readFileSync(written, 'utf8'), buildRulesXml());
  });

  it('does both when the plugin runs: the manifest and the file', async () => {
    const config = withNoDeviceTransfer({ name: 'Test', slug: 'test' });
    const androidRoot = scratch();
    const request = {
      platform: 'android',
      platformProjectRoot: androidRoot,
      projectRoot: androidRoot,
    };

    const afterManifest = await config.mods.android.manifest({
      ...config,
      modRequest: { ...request, modName: 'manifest' },
      modResults: manifest(),
    });
    assert.equal(
      afterManifest.modResults.manifest.application[0].$['android:dataExtractionRules'],
      `@xml/${RULES_RESOURCE}`,
    );

    await config.mods.android.dangerous({
      ...config,
      modRequest: { ...request, modName: 'dangerous' },
      modResults: null,
    });
    assert.ok(
      fs.existsSync(
        path.join(androidRoot, 'app', 'src', 'main', 'res', 'xml', `${RULES_RESOURCE}.xml`),
      ),
    );
  });
});

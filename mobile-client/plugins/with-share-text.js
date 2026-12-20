// Lets JumpJob appear in Android's share sheet for text. Shared text is turned into the link
// jumpjob://share?text=... before the app sees it, so the router handles it like any other link.
const { withAndroidManifest, withMainActivity, AndroidConfig } = require('expo/config-plugins');

const MARK = 'jumpjob-share';

function addIntentFilter(manifest) {
  const activity = AndroidConfig.Manifest.getMainActivityOrThrow(manifest);
  activity['intent-filter'] ??= [];
  const present = activity['intent-filter'].some((f) =>
    f.action?.some((a) => a.$['android:name'] === 'android.intent.action.SEND'),
  );
  if (!present) {
    activity['intent-filter'].push({
      action: [{ $: { 'android:name': 'android.intent.action.SEND' } }],
      category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
      data: [{ $: { 'android:mimeType': 'text/plain' } }],
    });
  }
  return manifest;
}

const METHODS = `
  // ${MARK}: text shared from another app arrives as a link the router understands
  override fun onNewIntent(intent: Intent) {
    val link = asShareLink(intent)
    setIntent(link)
    super.onNewIntent(link)
  }

  private fun asShareLink(intent: Intent): Intent {
    if (intent.action != Intent.ACTION_SEND || intent.type != "text/plain") return intent
    val text = intent.getStringExtra(Intent.EXTRA_TEXT) ?: return intent
    val uri = Uri.Builder().scheme("jumpjob").authority("share")
      .appendQueryParameter("text", text.take(20000)).build()
    return Intent(Intent.ACTION_VIEW, uri).setClass(this, MainActivity::class.java)
  }
`;

function addKotlin(source) {
  if (source.includes(MARK)) return source;
  const onCreate = /(override fun onCreate\(savedInstanceState: Bundle\?\) \{\n)/;
  if (!onCreate.test(source)) throw new Error('with-share-text: MainActivity.onCreate not found');
  return source
    .replace(/^(package .*\n)/m, `$1\nimport android.content.Intent\nimport android.net.Uri`)
    .replace(onCreate, `$1    setIntent(asShareLink(intent))\n`)
    .replace(/\n\}\s*$/, `\n${METHODS}}\n`);
}

module.exports = (config) =>
  withMainActivity(
    withAndroidManifest(config, (c) => {
      c.modResults = addIntentFilter(c.modResults);
      return c;
    }),
    (c) => {
      c.modResults.contents = addKotlin(c.modResults.contents);
      return c;
    },
  );
module.exports.addKotlin = addKotlin;

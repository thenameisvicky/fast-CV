const { addKotlin } = require('../plugins/with-share-text');

const ACTIVITY = `package in.jumpjob.app

import android.os.Bundle

class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
  }
}
`;

test('the Android activity learns to receive shared text, once', () => {
  const out = addKotlin(ACTIVITY);
  expect(out).toContain('import android.content.Intent');
  expect(out).toContain('setIntent(asShareLink(intent))');
  expect(out).toContain('override fun onNewIntent(intent: Intent)');
  expect(out.trim().endsWith('}')).toBe(true);
  expect(addKotlin(out)).toBe(out);
});

test('an unexpected activity stops the build rather than dropping sharing silently', () => {
  expect(() => addKotlin('class MainActivity')).toThrow('not found');
});

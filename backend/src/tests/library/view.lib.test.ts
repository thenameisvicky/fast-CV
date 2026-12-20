import { expect } from 'chai';
import { fillTemplate } from '../../library/view.lib';

describe('view library', () => {
  it('escapes values and repeats sections', () => {
    const html = fillTemplate('{{title}}{{#rows}}[{{name}}:{{#tags}}{{item}},{{/tags}}]{{/rows}}', {
      title: '<b>"hi"</b>',
      rows: [
        { name: 'a', tags: ['1', '2'] },
        { name: '{{title}}', tags: [] },
      ],
    });
    expect(html).to.equal('&lt;b&gt;&quot;hi&quot;&lt;/b&gt;[a:1,2,][{{title}}:]');
  });

  it('shows a section only when its value is true', () => {
    expect(fillTemplate('{{#on}}yes{{/on}}{{#off}}no{{/off}}', { on: true, off: false })).to.equal(
      'yes',
    );
  });
});

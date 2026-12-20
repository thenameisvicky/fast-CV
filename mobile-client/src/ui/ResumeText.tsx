import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ResumeContent } from '@jumpjob/shared';
import { useTheme } from '@/theme/theme';
import { radius, space } from '@/theme/tokens';
import { T } from './Text';

function Part({ title, children }: { title: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.part}>
      <T variant="label" accessibilityRole="header" style={[styles.heading, { borderColor: colors.border }]}>
        {title}
      </T>
      {children}
    </View>
  );
}

/** A resume as readable text on the phone. The PDF has the real layout. */
export function ResumeText({ content }: { content: ResumeContent }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.page, { borderColor: colors.border, backgroundColor: colors.surface }]}>
      <View>
        <T variant="title">{content.name}</T>
        <T variant="footnote" tone="secondary">
          {content.contacts?.map((c) => c.label).join(' · ')}
        </T>
      </View>
      {!!content.summary?.text && (
        <Part title="Summary">
          <T variant="callout">{content.summary.text}</T>
        </Part>
      )}
      {!!content.experience?.length && (
        <Part title="Experience">
          {content.experience.map((e) => (
            <View key={e.id}>
              <T variant="label">{[e.role, e.org].filter(Boolean).join(', ')}</T>
              <T variant="footnote" tone="secondary">
                {e.dates}
              </T>
              {e.bullets.map((b) => (
                <T key={b.id} variant="callout">
                  • {b.text}
                </T>
              ))}
            </View>
          ))}
        </Part>
      )}
      {!!content.projects?.length && (
        <Part title="Projects">
          {content.projects.map((p) => (
            <View key={p.id}>
              <T variant="label">{p.name}</T>
              <T variant="footnote" tone="secondary">
                {p.stack}
              </T>
              {p.bullets.map((b) => (
                <T key={b.id} variant="callout">
                  • {b.text}
                </T>
              ))}
            </View>
          ))}
        </Part>
      )}
      {!!content.skills?.length && (
        <Part title="Skills">
          {content.skills.map((s) => (
            <T key={s.id} variant="callout">
              {s.label}: {s.items.join(', ')}
            </T>
          ))}
        </Part>
      )}
      {!!content.education?.length && (
        <Part title="Education">
          {content.education.map((d) => (
            <T key={d.id} variant="callout">
              {[d.degree, d.school, d.dates].filter(Boolean).join(', ')}
            </T>
          ))}
        </Part>
      )}
    </View>
  );
}

/** For the clipboard. */
export function resumeToText(c: ResumeContent): string {
  const lines: string[] = [c.name, (c.contacts ?? []).map((x) => x.label).join(' | ')];
  const part = (title: string, rows: string[]) => rows.length && lines.push('', title.toUpperCase(), ...rows);
  part('Summary', c.summary?.text ? [c.summary.text] : []);
  part(
    'Experience',
    (c.experience ?? []).flatMap((e) => [`${e.role}, ${e.org} (${e.dates})`, ...e.bullets.map((b) => `- ${b.text}`)]),
  );
  part('Projects', (c.projects ?? []).flatMap((p) => [`${p.name} (${p.stack})`, ...p.bullets.map((b) => `- ${b.text}`)]));
  part('Skills', (c.skills ?? []).map((s) => `${s.label}: ${s.items.join(', ')}`));
  part('Education', (c.education ?? []).map((d) => [d.degree, d.school, d.dates].filter(Boolean).join(', ')));
  return lines.join('\n');
}

const styles = StyleSheet.create({
  page: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.m, padding: space.l, gap: space.l },
  part: { gap: space.s },
  heading: { textTransform: 'uppercase', borderBottomWidth: 1, paddingBottom: space.xs },
});

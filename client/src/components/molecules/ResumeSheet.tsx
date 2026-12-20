import type { ReactNode } from 'react';
import type { ResumeContent } from '@jumpjob/shared';

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <p className="border-b pb-1 text-[11px] font-semibold tracking-wide uppercase">{title}</p>
    <div className="space-y-2 pt-2">{children}</div>
  </div>
);

/** The resume's text laid out like a page. It takes the height it is given and fades out past it. */
export function ResumeSheet({ content }: { content: ResumeContent }) {
  return (
    <div className="relative min-h-48 flex-1">
      <div className="bg-background absolute inset-0 space-y-3 overflow-hidden rounded-lg border p-4 text-xs [mask-image:linear-gradient(to_bottom,black_85%,transparent)]">
        <div>
          <p className="text-base font-semibold">{content.name}</p>
          <p className="text-muted-foreground truncate">
            {content.contacts?.map((c) => c.label).join(' · ')}
          </p>
        </div>
        {content.summary?.text && (
          <Part title="Summary">
            <p>{content.summary.text}</p>
          </Part>
        )}
        {!!content.experience?.length && (
          <Part title="Experience">
            {content.experience.map((e) => (
              <div key={e.id}>
                <p className="font-medium">
                  {[e.role, e.org].filter(Boolean).join(', ')}
                  <span className="text-muted-foreground font-normal"> {e.dates}</span>
                </p>
                <ul className="text-muted-foreground list-disc pl-4">
                  {e.bullets.map((b) => (
                    <li key={b.id}>{b.text}</li>
                  ))}
                </ul>
              </div>
            ))}
          </Part>
        )}
        {!!content.projects?.length && (
          <Part title="Projects">
            {content.projects.map((p) => (
              <p key={p.id}>
                <span className="font-medium">{p.name}</span>{' '}
                <span className="text-muted-foreground">{p.stack}</span>
              </p>
            ))}
          </Part>
        )}
        {!!content.skills?.length && (
          <Part title="Skills">
            {content.skills.map((s) => (
              <p key={s.id}>
                <span className="font-medium">{s.label}:</span> {s.items.join(', ')}
              </p>
            ))}
          </Part>
        )}
        {!!content.education?.length && (
          <Part title="Education">
            {content.education.map((d) => (
              <p key={d.id}>
                {[d.degree, d.school].filter(Boolean).join(', ')}{' '}
                <span className="text-muted-foreground">{d.dates}</span>
              </p>
            ))}
          </Part>
        )}
      </div>
    </div>
  );
}

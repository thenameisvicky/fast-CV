import { Empty } from './atoms';
import { useCraft } from './data';

export function GapsTab() {
  const run = useCraft()?.run;
  const keywords = run?.jd?.keywords ?? [];
  if (!run || !keywords.length) {
    return <Empty title="No keywords yet">Craft a resume to see what the job asks for and what yours is missing.</Empty>;
  }
  const gaps = run.gaps ?? [];
  const found = keywords.filter((k) => !gaps.includes(k));
  const group = (title: string, list: string[], dashed?: boolean) => (
    <section className="space-y-2">
      <h2 className="font-semibold">
        {title} ({list.length})
      </h2>
      <ul className="flex flex-wrap gap-1.5">
        {list.map((k) => (
          <li key={k} className={dashed ? 'rounded-md border border-dashed px-2 py-0.5 text-xs' : 'bg-muted rounded-md px-2 py-0.5 text-xs'}>
            {k}
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground">
        {found.length} of {keywords.length} keywords are in your resume.
      </p>
      {group('Missing', gaps, true)}
      {group('Found', found)}
      {run.verification && (
        <p className="text-muted-foreground">
          Truth check: {run.verification.checked} claims checked, {run.verification.rejected.length} rejected,{' '}
          {run.verification.flagged.length} flagged.
        </p>
      )}
    </div>
  );
}

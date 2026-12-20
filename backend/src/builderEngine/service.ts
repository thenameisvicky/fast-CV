import { htmlToPdf, readPdf } from '../library/pdf.lib';
import {
  availableHeight,
  buildVocab,
  css,
  ladder,
  M,
  norm,
  renderBody,
  renderHtml,
  verifyRun,
} from '../library/builderEngine.lib';
import type { PreviewParts, ResumeContent, Verification } from './types';

export class BuilderEngineService {
  verify<T extends ResumeContent>(
    run: T,
    source: ResumeContent,
  ): T & { verification: Verification } {
    return verifyRun(structuredClone(run), source);
  }

  findGaps(source: ResumeContent, keywords: string[]): string[] {
    const vocab = buildVocab(source);
    return [...new Set(keywords)].filter(
      (kw) => !kw.split(/[\s,/]+/).some((part) => part && vocab.has(norm(part))),
    );
  }

  previewParts(run: ResumeContent, editable: boolean, fontBase: string): PreviewParts {
    return {
      css: css(fontBase),
      body: renderBody(run, editable),
      ladder: ladder(),
      availPt: availableHeight(),
      metrics: M,
    };
  }

  pdf(run: ResumeContent): Promise<Buffer> {
    return htmlToPdf(renderHtml(run));
  }

  importPdf(data: Buffer): Promise<ResumeContent> {
    return readPdf(data);
  }
}

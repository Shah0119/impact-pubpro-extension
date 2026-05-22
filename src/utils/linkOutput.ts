import * as fs from 'fs';
import * as path from 'path';

export const GENERATED_LINKS_FILE = path.resolve(
  __dirname,
  '../../test-results/generated-links.csv',
);

const CSV_HEADER = 'timestamp,source_url,tracking_url,account_index,link_type\n';

export function clearGeneratedLinks(): void {
  const outputDir = path.dirname(GENERATED_LINKS_FILE);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  fs.writeFileSync(GENERATED_LINKS_FILE, CSV_HEADER, 'utf8');
}

export function appendGeneratedLink(
  sourceUrl: string,
  trackingUrl: string,
  accountIndex: number,
  linkType: string,
): void {
  const outputDir = path.dirname(GENERATED_LINKS_FILE);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const isNew = !fs.existsSync(GENERATED_LINKS_FILE);
  const timestamp = new Date().toISOString();

  const row = [timestamp, sourceUrl, trackingUrl, String(accountIndex), linkType]
    .map((v) => `"${v.replace(/"/g, '""')}"`)
    .join(',') + '\n';

  fs.appendFileSync(GENERATED_LINKS_FILE, isNew ? CSV_HEADER + row : row, 'utf8');
}

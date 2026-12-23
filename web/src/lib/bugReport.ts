import { columnLabel } from './columns';
import { ENVIRONMENTS, PRIORITIES, REPRODUCIBILITIES, labelOf } from './types';
import type { BoardColumn, Task } from './types';

export function bugReportMarkdown(task: Task, systemName: string | null, columns: BoardColumn[] = []): string {
  const lines: string[] = [`## Bug: ${task.title}`, ''];
  const meta: [string, string | null][] = [
    ['System', systemName],
    ['Environment', task.environment ? labelOf(ENVIRONMENTS, task.environment) : null],
    ['Severity', task.severity ? labelOf(PRIORITIES, task.severity) : null],
    ['Priority', labelOf(PRIORITIES, task.priority)],
    ['Status', columnLabel(columns, task.status)],
    ['Frequency', task.reproducibility ? labelOf(REPRODUCIBILITIES, task.reproducibility) : null],
    ['Version / build', task.buildVersion],
    ['Device / browser', task.deviceInfo],
    ['Assigned dev', task.assigneeDev],
    ['Evidence', task.evidenceUrl],
    ['External link', task.externalLink],
  ];
  for (const [key, value] of meta) {
    if (value) lines.push(`- **${key}:** ${value}`);
  }
  const section = (title: string, body: string | null) => {
    if (body) lines.push('', `### ${title}`, '', body);
  };
  section('Description', task.description);
  section('Steps to reproduce', task.stepsToReproduce);
  section('Expected result', task.expectedResult);
  section('Actual result', task.actualResult);
  if (task.checklist.length > 0) {
    lines.push('', '### Checklist', '');
    for (const item of task.checklist) lines.push(`- [${item.done ? 'x' : ' '}] ${item.text}`);
  }
  return lines.join('\n');
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }
}

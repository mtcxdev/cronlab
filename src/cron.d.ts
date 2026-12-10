export interface CronField { values: number[]; wildcard: boolean; raw: string }
export interface Cron { expression: string; fields: CronField[] }
export function parseCron(expression: string): Cron;
export function nextRuns(cron: Cron, after?: Date, count?: number): Date[];
export function describe(cron: Cron): string;

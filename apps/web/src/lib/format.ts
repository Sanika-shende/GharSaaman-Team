export { formatINR, formatINRShort, formatFtIn } from '@gs/room-model';

export const unitLabel = (u: string) =>
  ({ piece: 'pc', sqft: 'sq ft', panel: 'panel', litre: 'L', box: 'box', rft: 'rft', set: 'set', job: 'job' })[u] ?? u;

export const qtyLabel = (qty: number, unit: string) => `${Number.isInteger(qty) ? qty : qty.toFixed(1)} ${unitLabel(unit)}`;

export const dateLabel = (d: Date | string | number) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const statusLabel = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

export const cmLabel = (cm: number) => `${Math.round(cm)} cm`;

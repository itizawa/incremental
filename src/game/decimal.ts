import Decimal from 'break_infinity.js';

export { Decimal };

export const D = (v: Decimal | number | string): Decimal => new Decimal(v);

export const ZERO = (): Decimal => new Decimal(0);

import { ValueTransformer } from 'typeorm';

// Postgres `numeric`/`decimal` columns come back from the driver as strings
// (to avoid silent precision loss for values outside JS's safe integer range).
// Every money column uses this transformer so the rest of the codebase can treat
// balances/amounts/prices as plain numbers without remembering to call Number()
// at each call site — that pattern was a bug in itself (see WalletService history:
// a stray unconverted string balance was compared with `<` against a number and
// only worked by accident of JS's relational-operator coercion rules).
export const decimalTransformer: ValueTransformer = {
    to: (value?: number | null) => value,
    from: (value?: string | null) => (value === null || value === undefined ? value : parseFloat(value)),
};

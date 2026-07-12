import { decimalTransformer } from './transformers';

describe('decimalTransformer', () => {
    it('parses the string Postgres returns for a numeric/decimal column into a number', () => {
        expect(decimalTransformer.from!('1234.56')).toBe(1234.56);
        expect(decimalTransformer.from!('0.00')).toBe(0);
    });

    it('passes null/undefined through unchanged instead of producing NaN', () => {
        expect(decimalTransformer.from!(null)).toBeNull();
        expect(decimalTransformer.from!(undefined)).toBeUndefined();
    });

    it('passes numbers through unchanged on write', () => {
        expect(decimalTransformer.to!(42.5)).toBe(42.5);
        expect(decimalTransformer.to!(null)).toBeNull();
    });
});

import { AuthSchemas, WalletSchemas, OrderSchemas } from './index';

describe('AuthSchemas.signup', () => {
    it('accepts a valid signup payload', () => {
        const { error } = AuthSchemas.signup.validate({
            email: 'Jane@Example.com',
            password: 'password123',
            first_name: 'Jane',
            last_name: 'Doe',
        });
        expect(error).toBeUndefined();
    });

    it('rejects a password shorter than 8 characters', () => {
        const { error } = AuthSchemas.signup.validate({
            email: 'jane@example.com',
            password: 'short',
            first_name: 'Jane',
            last_name: 'Doe',
        });
        expect(error).toBeDefined();
    });

    it('requires first_name and last_name', () => {
        const { error } = AuthSchemas.signup.validate({
            email: 'jane@example.com',
            password: 'password123',
        });
        expect(error).toBeDefined();
    });

    it('lowercases the email', () => {
        const { value } = AuthSchemas.signup.validate({
            email: 'Jane@Example.com',
            password: 'password123',
            first_name: 'Jane',
            last_name: 'Doe',
        });
        expect(value.email).toBe('jane@example.com');
    });
});

describe('WalletSchemas.fund', () => {
    it('rejects a zero or negative amount', () => {
        expect(WalletSchemas.fund.validate({ amount: 0 }).error).toBeDefined();
        expect(WalletSchemas.fund.validate({ amount: -10 }).error).toBeDefined();
    });

    it('accepts a positive amount', () => {
        expect(WalletSchemas.fund.validate({ amount: 500 }).error).toBeUndefined();
    });
});

describe('WalletSchemas.verifyFund', () => {
    it('requires a non-empty reference', () => {
        expect(WalletSchemas.verifyFund.validate({}).error).toBeDefined();
        expect(WalletSchemas.verifyFund.validate({ reference: '' }).error).toBeDefined();
    });

    it('accepts a well-formed reference', () => {
        expect(WalletSchemas.verifyFund.validate({ reference: 'abc-123' }).error).toBeUndefined();
    });
});

describe('WalletSchemas.transfer', () => {
    it('requires toUserId to be a valid uuid', () => {
        const { error } = WalletSchemas.transfer.validate({
            toUserId: 'not-a-uuid',
            amount: 100,
            reference: 'ref-1',
        });
        expect(error).toBeDefined();
    });

    it('rejects a non-positive amount', () => {
        const { error } = WalletSchemas.transfer.validate({
            toUserId: '123e4567-e89b-12d3-a456-426614174000',
            amount: 0,
            reference: 'ref-1',
        });
        expect(error).toBeDefined();
    });

    it('accepts a well-formed transfer payload', () => {
        const { error } = WalletSchemas.transfer.validate({
            toUserId: '123e4567-e89b-12d3-a456-426614174000',
            amount: 500,
            reference: 'ref-1',
        });
        expect(error).toBeUndefined();
    });
});

describe('OrderSchemas.create', () => {
    it('requires at least one item', () => {
        const { error } = OrderSchemas.create.validate({ items: [] });
        expect(error).toBeDefined();
    });

    it('requires each item to have a valid productId and positive integer quantity', () => {
        const { error } = OrderSchemas.create.validate({
            items: [{ productId: '123e4567-e89b-12d3-a456-426614174000', quantity: 0 }],
        });
        expect(error).toBeDefined();
    });

    it('accepts a well-formed order payload', () => {
        const { error } = OrderSchemas.create.validate({
            items: [{ productId: '123e4567-e89b-12d3-a456-426614174000', quantity: 2 }],
        });
        expect(error).toBeUndefined();
    });
});

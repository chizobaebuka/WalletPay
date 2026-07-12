import path from 'path';
import swaggerJsdoc from 'swagger-jsdoc';
import config from './env';

// Mirrors the STARTED-based extension switch used in database/connections/typeorm.ts:
// swagger-jsdoc parses these files as text, so it needs to point at .ts sources when
// running under ts-node and at the compiled .js output when running from dist/.
const isStarted = config.started === 'true';
const ext = isStarted ? 'js' : 'ts';

const options: swaggerJsdoc.Options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'WalletPay API',
            version: '1.0.0',
            description: 'REST API for the WalletPay digital wallet, payments, and marketplace platform.',
        },
        servers: [
            { url: `http://localhost:${config.port}/api/v1`, description: 'Local server' },
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                },
            },
        },
        security: [{ bearerAuth: [] }],
    },
    apis: [
        path.resolve(__dirname, `../api/v1/dto/*.${ext}`),
        path.resolve(__dirname, `../api/v1/routes/*.${ext}`),
    ],
};

export const swaggerSpec = swaggerJsdoc(options);

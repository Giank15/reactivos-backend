export const envConfig = () => ({
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '4000', 10),
    appBaseUrl: process.env.APP_BASE_URL || 'http://localhost:4000',
    mongodb: {
        uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/reactivos',
    },
    jwt: {
        accessSecret: process.env.JWT_ACCESS_SECRET || 'change-me',
        refreshSecret: process.env.JWT_REFRESH_SECRET || 'change-me',
        accessExpiration: process.env.JWT_ACCESS_EXPIRATION || '1h',
        refreshExpiration: process.env.JWT_REFRESH_EXPIRATION || '7d',
    },
    aes: {
        secretKey: process.env.AES_SECRET_KEY || 'change-me-32-chars-minimum!!!!!',
    },
    cors: {
        origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    },
    throttle: {
        ttl: parseInt(process.env.THROTTLE_TTL || '60000', 10),
        limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10),
    },
    mail: {
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_SECURE === 'true',
        user: process.env.SMTP_USER,
        password: process.env.SMTP_PASSWORD,
        from: process.env.SMTP_FROM,
    },
    silo: {
        endpoint: process.env.SILO_ENDPOINT || 'http://localhost:9000',
        region: process.env.SILO_REGION || 'us-east-1',
        bucket: process.env.SILO_BUCKET || 'wa-media',
        accessKey: process.env.SILO_ACCESS_KEY || '',
        secretKey: process.env.SILO_SECRET_KEY || '',
        useSsl: process.env.SILO_USE_SSL === 'true',
        publicUrl: process.env.SILO_PUBLIC_URL || '',
        autoBucket: process.env.SILO_AUTO_BUCKET === 'true',
    },
    initialAdmin: {
        email: process.env.INITIAL_ADMIN_EMAIL || '',
        password: process.env.INITIAL_ADMIN_PASSWORD || '',
        contactEmail:
            process.env.DEFAULT_CONTACT_EMAIL ||
            process.env.INITIAL_ADMIN_EMAIL ||
            '',
    },
});

export type EnvConfig = ReturnType<typeof envConfig>;

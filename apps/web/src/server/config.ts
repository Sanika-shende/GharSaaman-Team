/** Central place for environment configuration. Every external service has a mock default. */
export const config = {
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  sessionSecret: process.env.SESSION_SECRET || 'dev-only-secret-change-me-dev-only-secret',
  sms: (process.env.SMS_PROVIDER || 'console') as 'console' | 'msg91',
  payment: (process.env.PAYMENT_PROVIDER || 'mock') as 'mock' | 'razorpay',
  shipping: (process.env.SHIPPING_PROVIDER || 'mock') as 'mock' | 'shiprocket',
  storage: (process.env.STORAGE_PROVIDER || 'local') as 'local' | 's3',
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  aiUrl: process.env.AI_SERVICE_URL || '',
  aiToken: process.env.AI_SERVICE_TOKEN || '',
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
  msg91: { authKey: process.env.MSG91_AUTH_KEY || '', templateId: process.env.MSG91_TEMPLATE_ID || '' },
  shiprocket: { email: process.env.SHIPROCKET_EMAIL || '', password: process.env.SHIPROCKET_PASSWORD || '' },
  s3: {
    bucket: process.env.S3_BUCKET || '',
    region: process.env.S3_REGION || 'ap-south-1',
    endpoint: process.env.S3_ENDPOINT || undefined,
    publicUrl: process.env.S3_PUBLIC_URL || '',
  },
  commerce: {
    freeShippingAbovePaise: 500000,
    shippingPerSellerPaise: 19900,
    gstPct: 18,
  },
};

export const isProd = process.env.NODE_ENV === 'production';

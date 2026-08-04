// Environment-based configuration.
// Reads from .env file via react-native-config
// Different .env values for development vs production builds

import RNConfig from 'react-native-config';

export const Config = {
  // Read from .env file, with fallback to production
  API_BASE_URL: RNConfig.API_BASE_URL || 'https://bestoclinic.com/api/v1',
  WS_URL: RNConfig.WS_URL || 'https://bestoclinic.com',

  RAZORPAY_KEY_ID: RNConfig.RAZORPAY_KEY_ID || 'rzp_test_xxxxxxxxxxxxx',

  API_TIMEOUT: 30_000,
  REFRESH_TOKEN_RETRY: 3,
} as const;

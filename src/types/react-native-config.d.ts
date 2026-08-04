declare module 'react-native-config' {
  export interface NativeConfig {
    API_BASE_URL?: string;
    WS_URL?: string;
    RAZORPAY_KEY_ID?: string;
  }

  export const Config: NativeConfig;
  export default Config;
}

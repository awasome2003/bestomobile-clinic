import { Config } from '../constants/config';

// ── Graceful native module import ──
let RazorpayCheckout: any = null;
try {
  RazorpayCheckout = require('react-native-razorpay').default;
} catch {
  console.warn('[Razorpay] react-native-razorpay not available');
}

// ── Types ──
export interface RazorpayOptions {
  orderId: string;
  /** Amount in paise (e.g., 50000 = INR 500.00) */
  amount: number;
  currency?: string;
  name?: string;
  description?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
}

export interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayError {
  code: number;
  description: string;
}

/**
 * Open the Razorpay payment checkout UI.
 *
 * Resolves with the payment success payload containing payment_id, order_id,
 * and signature for server-side verification.
 *
 * Rejects with a RazorpayError if payment fails or is cancelled by the user.
 */
export async function openPaymentCheckout(
  options: RazorpayOptions,
): Promise<RazorpaySuccess> {
  if (!RazorpayCheckout) {
    throw new Error(
      'Razorpay SDK not available. Ensure react-native-razorpay is installed and linked.',
    );
  }

  const checkoutOptions = {
    key: Config.RAZORPAY_KEY_ID,
    amount: options.amount,
    currency: options.currency ?? 'INR',
    name: options.name ?? 'BestoClinic',
    description: options.description ?? 'Payment',
    order_id: options.orderId,
    prefill: {
      name: options.prefill?.name ?? '',
      email: options.prefill?.email ?? '',
      contact: options.prefill?.contact ?? '',
    },
    theme: {
      color: '#2E5FA2', // primary600 from palette
    },
  };

  try {
    const result = await RazorpayCheckout.open(checkoutOptions);
    return {
      razorpay_payment_id: result.razorpay_payment_id,
      razorpay_order_id: result.razorpay_order_id,
      razorpay_signature: result.razorpay_signature,
    };
  } catch (error: any) {
    // Razorpay returns { code, description } on failure
    const razorpayError: RazorpayError = {
      code: error?.code ?? 0,
      description:
        error?.description ?? error?.message ?? 'Payment failed or cancelled',
    };
    throw razorpayError;
  }
}

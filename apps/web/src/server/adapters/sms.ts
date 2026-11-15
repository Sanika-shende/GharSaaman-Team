import { config } from '../config';

export interface SmsResult {
  delivered: boolean;
  /** Only set by the console provider in development so the code can be shown on screen. */
  devCode?: string;
}

/** Send a one-time password. console: logs it; msg91: sends via MSG91 OTP API. */
export async function sendOtp(phone: string, code: string): Promise<SmsResult> {
  if (config.sms === 'msg91') {
    if (!config.msg91.authKey || !config.msg91.templateId) throw new Error('MSG91 is not configured');
    const url = new URL('https://control.msg91.com/api/v5/otp');
    url.searchParams.set('template_id', config.msg91.templateId);
    url.searchParams.set('mobile', `91${phone}`);
    url.searchParams.set('otp', code);
    const res = await fetch(url, { method: 'POST', headers: { authkey: config.msg91.authKey, 'content-type': 'application/json' } });
    if (!res.ok) throw new Error(`MSG91 error ${res.status}`);
    return { delivered: true };
  }
  console.log(`[sms:console] OTP for +91 ${phone}: ${code}`);
  return { delivered: true, devCode: process.env.NODE_ENV === 'production' && process.env.SHOW_DEV_OTP !== '1' ? undefined : code };
}

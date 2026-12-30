export interface OtpProvider {
  send(phone: string, code: string): Promise<void>;
}

class DevelopmentOtpProvider implements OtpProvider {
  async send(_phone: string, _code: string) {
    // The Development API includes devCode; no external provider is called.
  }
}

class SmsHttpOtpProvider implements OtpProvider {
  async send(phone: string, code: string) {
    const url = process.env.SMS_API_URL;
    const token = process.env.SMS_API_TOKEN;
    if (!url || !token) throw new Error("SMS provider is not configured");

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ phone, code }),
    });
    if (!response.ok) throw new Error("SMS provider rejected the OTP request");
  }
}

class ProductionUnavailableProvider implements OtpProvider {
  async send(_phone: string, _code: string) {
    throw new Error("SMS provider is not configured");
  }
}

export function getOtpProvider(): OtpProvider {
  if (process.env.NODE_ENV !== "production")
    return new DevelopmentOtpProvider();
  if (process.env.SMS_API_URL && process.env.SMS_API_TOKEN)
    return new SmsHttpOtpProvider();
  return new ProductionUnavailableProvider();
}

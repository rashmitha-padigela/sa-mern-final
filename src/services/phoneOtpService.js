
const MSG91_BASE_URL = "https://control.msg91.com/api/v5/otp";

function getConfig() {
  const { MSG91_AUTH_KEY, MSG91_TEMPLATE_ID } = process.env;

  if (!MSG91_AUTH_KEY || !MSG91_TEMPLATE_ID) {
    throw new Error("MSG91 configuration is missing in backend/.env");
  }

  return { authKey: MSG91_AUTH_KEY, templateId: MSG91_TEMPLATE_ID };
}

// Always send the phone number in international format.
// Example: +919876543210
function normalizePhone(phone) {
  const normalized = String(phone).replace(/[\s()-]/g, "");

  if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
    throw new Error("Enter a valid phone number with country code, e.g. +919876543210");
  }

  return normalized.slice(1);
}

async function msg91Request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      authkey: getConfig().authKey,
      "Content-Type": "application/json",
      ...options.headers,
    },
    signal: AbortSignal.timeout(15000),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.type !== "success") {
    throw new Error(data.message || data.error || "MSG91 request failed");
  }

  return data;
}

export async function sendPhoneOtp(phone) {
  const { authKey, templateId } = getConfig();
  const mobile = normalizePhone(phone);

  const params = new URLSearchParams({
    template_id: templateId,
    mobile,
    otp_length: process.env.MSG91_OTP_LENGTH || "6",
    otp_expiry: process.env.MSG91_OTP_EXPIRY || "5",
  });

  return msg91Request(`${MSG91_BASE_URL}?${params}`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}


export async function resendPhoneOtp(phone) {
  const { authKey } = getConfig();
  const mobile = normalizePhone(phone);

  const params = new URLSearchParams({
    authkey: authKey,
    retrytype: "text",
    mobile,
  });

  return msg91Request(`${MSG91_BASE_URL}/retry?${params}`, {
    method: "GET",
  });
}

export async function verifyPhoneOtp(phone, otp) {
  getConfig();

  if (!/^\d{6}$/.test(String(otp))) {
    throw new Error("OTP must contain exactly 6 digits");
  }

  const params = new URLSearchParams({
    mobile: normalizePhone(phone),
    otp: String(otp),
  });

  return msg91Request(`${MSG91_BASE_URL}/verify?${params}`, {
    method: "GET",
  });
}

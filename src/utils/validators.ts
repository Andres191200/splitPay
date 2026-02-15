// Validate phone number (E.164 format)
export const isValidPhoneNumber = (phone: string): boolean => {
  // E.164 format: + followed by 1-15 digits
  const e164Regex = /^\+[1-9]\d{1,14}$/;
  return e164Regex.test(phone);
};

// Format phone number for display
export const formatPhoneNumber = (phone: string): string => {
  // Simple formatting - can be enhanced for specific countries
  if (!phone.startsWith('+')) {
    return phone;
  }

  const digits = phone.slice(1);
  if (digits.length <= 10) {
    return phone;
  }

  // Format as +XX XXX XXX XXXX
  const countryCode = digits.slice(0, 2);
  const rest = digits.slice(2);
  const formatted = rest.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
  return `+${countryCode} ${formatted}`;
};

// Validate OTP code
export const isValidOTP = (code: string): boolean => {
  return /^\d{6}$/.test(code);
};

// Validate amount
export const isValidAmount = (amount: string): boolean => {
  const num = parseFloat(amount);
  return !isNaN(num) && num > 0;
};

// Validate display name
export const isValidDisplayName = (name: string): boolean => {
  return name.trim().length >= 2 && name.trim().length <= 50;
};

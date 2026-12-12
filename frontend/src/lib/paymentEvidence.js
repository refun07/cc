export function offlinePaymentPayload(fields, proof) {
  if (!proof) return fields;
  const payload = new FormData();
  for (const [key, value] of Object.entries(fields)) if (value !== undefined && value !== null) payload.append(key, String(value));
  payload.append('proof', proof);
  return payload;
}

export function paymentEvidenceError(error) {
  return Object.values(error.response?.data?.errors || {})[0]?.[0] || error.response?.data?.message || error.message || 'Could not record payment.';
}

export function paymentSlipExtension(mime) {
  return { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[mime?.split(';')[0]] || 'bin';
}

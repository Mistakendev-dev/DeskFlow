export const LICENSE_KEY_FORMAT = /^DESKFLOW-\d{12}$/

export function normalizeLicenseKey(input: string): string {
  return input.trim().toUpperCase()
}

export function isLicenseKeyFormatValid(input: string): boolean {
  return LICENSE_KEY_FORMAT.test(normalizeLicenseKey(input))
}

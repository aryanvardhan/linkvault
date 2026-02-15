export const toIso = (date) => new Date(date).toISOString();

export const isExpired = (isoDate) => new Date(isoDate).getTime() <= Date.now();

export const computeExpiryIso = (expiresAt, fallbackMinutes = 10) => {
  if (expiresAt) {
    const parsed = new Date(expiresAt);
    if (Number.isNaN(parsed.getTime())) {
      return null;
    }
    return parsed.toISOString();
  }

  return new Date(Date.now() + fallbackMinutes * 60 * 1000).toISOString();
};

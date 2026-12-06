export type MeasurementLocation = {
  hostname: string;
  protocol: string;
  port: string;
};

/**
 * The browser hostname must match the deployment gate. A production build
 * opened on a Vercel preview hostname, `www`, or a tenant subdomain fails.
 */
export function isApprovedMeasurementHostname(
  location: MeasurementLocation,
  expectedHostname: string
): boolean {
  if (!expectedHostname || location.hostname !== expectedHostname) {
    return false;
  }
  if (expectedHostname === "localhost") {
    return location.protocol === "http:" || location.protocol === "https:";
  }
  return location.protocol === "https:" && location.port === "";
}

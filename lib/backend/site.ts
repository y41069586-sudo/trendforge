/** Fixed on purpose. Links in mails never follow the Host header of a request. */
export const siteUrl = (process.env.SITE_URL ?? "https://risebrick.com").replace(/\/$/, "");

/** Only paths inside the two language versions, never another site. */
export const safeNext = (next: string | null) => (next && /^\/(?:en|de)(?:\/[\w-]+)*$/.test(next) ? next : "/en/dashboard");

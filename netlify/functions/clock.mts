/**
 * The clock. Every ten minutes it looks what is due and asks the website to do
 * it. Without CRON_TOKEN nothing happens.
 */
export default async function clock() {
  const token = process.env.CRON_TOKEN;
  if (!token) return;
  const site = (process.env.SITE_URL ?? "https://risebrick.com").replace(/\/$/, "");
  const now = new Date(), hour = now.getUTCHours(), first = now.getUTCMinutes() < 10;
  const due = ["uploads"];
  if (first && hour % 3 === 0) due.push("scan", "track");
  // 9 AM in Berlin is 7 or 8 AM UTC. The website checks which one it is.
  if (now.getUTCDay() === 1 && (hour === 7 || hour === 8)) due.push("monday");
  await Promise.all(
    due.map(async (job) => {
      const res = await fetch(`${site}/api/cron/${job}`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch((e: Error) => e);
      console.log(job, res instanceof Error ? res.message : `${res.status} ${await res.text()}`);
    }),
  );
}

export const config = { schedule: "*/10 * * * *" };

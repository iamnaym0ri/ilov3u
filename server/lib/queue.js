// The delayed-job queue: a stub. The source app published delayed jobs to Upstash QStash (dropped).
// Until hosting picks a queue, nothing is queued: `env.qstashToken` is never set (server/env.js), so
// callers take their no-queue path and the cron backstop (POST /api/jobs with CRON_SECRET) does the
// work, as the source app did without QStash. The classes keep the call sites' shape.
export class Client {
  async publishJSON() {
    throw new Error("No job queue is configured");
  }
}

export class Receiver {
  async verify() {
    return false;
  }
}

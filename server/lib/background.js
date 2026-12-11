/** Runs work after the response where the host supports it; for now (no host chosen) right away. */
export async function background(task) {
  await task();
}

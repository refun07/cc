export function startHomepageRefresh({ load, commit, windowTarget = window, documentTarget = document, intervalMs = 30000 }) {
  let stopped = false;
  let pending = false;
  const refresh = async () => {
    if (stopped || pending || documentTarget.visibilityState === "hidden") return;
    pending = true;
    try {
      const content = await load();
      if (!stopped) commit(content);
    } catch {
      // Preserve the last verified totals during temporary network failures.
    } finally {
      pending = false;
    }
  };
  const timer = windowTarget.setInterval(refresh, intervalMs);
  for (const event of ["focus", "pageshow", "online"]) windowTarget.addEventListener(event, refresh);
  documentTarget.addEventListener("visibilitychange", refresh);
  refresh();
  return () => {
    stopped = true;
    windowTarget.clearInterval(timer);
    for (const event of ["focus", "pageshow", "online"]) windowTarget.removeEventListener(event, refresh);
    documentTarget.removeEventListener("visibilitychange", refresh);
  };
}

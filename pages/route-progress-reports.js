// Count only time spent moving. Progress gates keep reports relevant after turns.
export function createRouteReportPlan(length, random = Math.random) {
  return {
    elapsed: 0, count: 0,
    limit: length >= 36 ? 2 : length >= 16 ? 1 : 0,
    nextTime: 6 + random() * 3,
    nextProgress: .28 + random() * .12,
  };
}

export function advanceRouteReport(plan, dt, progress, length, maxSpeed, random = Math.random) {
  if (maxSpeed <= 0 || dt <= 0) return null;
  plan.elapsed += dt;
  if (!length || plan.count >= plan.limit) return null;
  const fraction = progress / length;
  const secondsLeft = (length - progress) / maxSpeed;
  // Leave room for the report to finish before the arrival announcement.
  if (fraction > .88 || secondsLeft < 4) return null;
  if (plan.elapsed < plan.nextTime || fraction < plan.nextProgress) return null;
  plan.count++;
  plan.nextTime = plan.elapsed + 8 + random() * 4;
  plan.nextProgress = .65 + random() * .12;
  return fraction >= .6 ? 'approaching' : 'moving';
}

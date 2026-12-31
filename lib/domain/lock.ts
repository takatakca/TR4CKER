// One writer at a time per record. A delivery is read, changed and written back whole: without this, the Clover order
// re-read that runs after a delivery could write an older copy over the customer's review.
// In this process only: an app run as several processes would need the database to do it.
const tails = new Map<string, Promise<unknown>>();

export function oneAtATime<T>(key: string, work: () => Promise<T>): Promise<T> {
  const run = (tails.get(key) ?? Promise.resolve()).then(work, work);
  const tail = run.then(() => undefined, () => undefined);
  tails.set(key, tail);
  void tail.then(() => { if (tails.get(key) === tail) tails.delete(key); });
  return run;
}

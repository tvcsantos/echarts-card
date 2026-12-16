const running = new WeakMap<object, Map<string, Promise<unknown>>>();

/**
 * The answer to `request`, or to the same one (`key`) that already runs on this `connection`: several series of an
 * entity ask for the same data at once. Only while it runs, the next one asks again. The answer is shared: the callers
 * must not change it.
 */
export function sharedRequest<T>(connection: object, key: string, request: () => Promise<T>): Promise<T> {
  let requests = running.get(connection);
  if (!requests) {
    requests = new Map();
    running.set(connection, requests);
  }
  const same = requests.get(key) as Promise<T> | undefined;
  if (same) return same;
  const answer = request();
  requests.set(key, answer);
  const over = () => requests.delete(key);
  answer.then(over, over);
  return answer;
}

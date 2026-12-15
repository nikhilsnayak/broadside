const limit = 1024;

export const memoize = <A>(f: (key: string) => A): ((key: string) => A) => {
  const cache = new Map<string, A>();
  return (key) => {
    const cached = cache.get(key);
    if (cached !== undefined) {
      return cached;
    }
    const result = f(key);
    if (cache.size >= limit) {
      cache.clear();
    }
    cache.set(key, result);
    return result;
  };
};

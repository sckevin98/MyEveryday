/** Tapping a field selects its value, so typing replaces it. Deferred: the tap itself places the caret last. */
export const selectAll = (e: React.FocusEvent<HTMLInputElement>) => {
  const input = e.currentTarget;
  setTimeout(() => input.select());
};

export const formatDecimal = (n: number) => String(n).replace('.', ',');

const plurals = new Intl.PluralRules('ru')

/** Counts like 1 ход, 2 хода, 5 ходов and 11 ходов. Fractions take the genitive singular. */
export function form(n: number, one: string, few: string, many: string) {
  const which = plurals.select(n)
  return which === 'one' ? one : which === 'many' ? many : few
}

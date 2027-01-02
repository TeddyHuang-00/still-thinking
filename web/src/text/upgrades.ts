import type { Upgrades } from './en'
import { live } from './live.svelte'

/** Purchases may arrive from the worker before the shop's words do. */
export const [upgrades, setUpgrades, upgradesReady] = live<Upgrades>()

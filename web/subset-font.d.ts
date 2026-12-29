declare module 'subset-font' {
  interface Options {
    targetFormat?: 'woff2'
    preserveNameIds?: number[]
    /** An axis that varies within a range, or stays where it is. */
    variationAxes?: Record<string, number | { min: number; max: number }>
    /** Leaves out what letters may be replaced by, such as fractions. */
    noLayoutClosure?: boolean
  }
  export default function subsetFont(
    font: Buffer,
    characters: string,
    options?: Options,
  ): Promise<Buffer>
}

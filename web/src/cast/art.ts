import type { HostId } from './hosts'

/**
 * Finds the drawings of each host, which the build makes from those in `art`. To add one, give it
 * a folder there, say in `acting` how it moves, and list it in `hosts.ts`.
 */
const pictures = (files: Record<string, string>) => (host: HostId) => {
  const [file] = Object.entries(files).filter(([path]) => path.startsWith(`./pictures/${host}/`))
  return file?.[1] ?? ''
}

/** Everything that moves by itself, cut apart. */
export const atlasOf = pictures(
  import.meta.glob<string>('./pictures/*/atlas.avif', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
)
/** The same, twice as large. */
export const fineAtlasOf = pictures(
  import.meta.glob<string>('./pictures/*/atlas-fine.avif', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
)
/** Things for little scenes. Not everybody has any. */
export const propsOf = pictures(
  import.meta.glob<string>('./pictures/*/props.avif', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
)
/** For where nothing can move. */
export const stillOf = pictures(
  import.meta.glob<string>('./pictures/*/still.avif', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
)
export const iconOf = pictures(
  import.meta.glob<string>('./pictures/*/icon.avif', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
)
/** All faces in a row. */
export const facesOf = pictures(
  import.meta.glob<string>('./pictures/*/faces.avif', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
)

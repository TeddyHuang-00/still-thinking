/** The state of the source that this build comes from. */
declare const __BUILD__: string

/** Files that a page may go on writing to. Only some browsers can do that. */

interface FileKind {
  description?: string
  accept: Record<string, string[]>
}

interface FilePermission {
  mode: 'read' | 'readwrite'
}

interface FileSystemHandle {
  queryPermission?: (wanted: FilePermission) => Promise<PermissionState>
  requestPermission?: (wanted: FilePermission) => Promise<PermissionState>
}

interface Window {
  showOpenFilePicker?: (options: { types: FileKind[] }) => Promise<FileSystemFileHandle[]>
  showSaveFilePicker?: (options: {
    types: FileKind[]
    suggestedName: string
  }) => Promise<FileSystemFileHandle>
}

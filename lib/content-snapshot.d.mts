export interface ImageSize {
  width: number
  height: number
}

export interface Snapshot {
  /** Markdown and toc.yml files by path relative to the content root. */
  files: Record<string, string>
  /** Every directory relative to the content root. */
  dirs: string[]
  /** Every file below `assets/`; images with their intrinsic size, other files `{}`. */
  assets: Record<string, Partial<ImageSize>>
}

export function imageSize(bytes: Uint8Array): ImageSize | undefined
export function snapshot(root: string): Snapshot

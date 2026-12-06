/**
 * An image of the content repository with an optional caption. Screenshots come as a light and a
 * dark file; the one matching the site theme shows (CSS, so it follows the theme toggle).
 */
export function Figure({
  srcLight,
  srcDark,
  alt,
  caption,
  width,
  height,
}: {
  srcLight: string
  srcDark?: string
  alt: string
  caption?: string
  width?: number
  height?: number
}) {
  const size = { width, height }
  return (
    <figure className="flex flex-col gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- static assets as they are (no image optimization on opngw) */}
      <img
        src={srcLight}
        alt={alt}
        loading="lazy"
        decoding="async"
        {...size}
        className={srcDark ? "h-auto w-full dark:hidden" : "h-auto w-full"}
      />
      {srcDark && (
        // eslint-disable-next-line @next/next/no-img-element -- see above
        <img
          src={srcDark}
          alt={alt}
          loading="lazy"
          decoding="async"
          {...size}
          className="hidden h-auto w-full dark:block"
        />
      )}
      {caption && (
        <figcaption className="text-center text-sm text-muted-foreground">
          {caption}
        </figcaption>
      )}
    </figure>
  )
}

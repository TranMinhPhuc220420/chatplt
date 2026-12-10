/** Join truthy class names. Tiny stand-in for clsx to avoid an extra dependency. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

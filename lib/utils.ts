import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Custom typography tokens (text-label-lg etc.) must be registered as font sizes,
// otherwise tailwind-merge treats them as colors and drops text-* color classes.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        { text: ['body-md', 'body-sm', 'display-lg', 'headline-lg', 'headline-md', 'label-lg', 'label-sm', 'mono-sm', 'title-md'] },
      ],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

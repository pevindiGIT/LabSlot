import { useState } from 'react'

export function useTheme() {
  // index.html has already set the class from the saved or system preference.
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))

  function toggle() {
    const next = !dark
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('labslot-theme', next ? 'dark' : 'light')
    } catch {
      // Storage can be blocked; the choice then lasts until reload.
    }
    setDark(next)
  }

  return { dark, toggle }
}

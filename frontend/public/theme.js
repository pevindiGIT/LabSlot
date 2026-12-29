// Applies the theme before the first paint, so a dark preference never flashes light.
// A separate file rather than inline, so that the Content Security Policy can forbid inline scripts.
;(() => {
  let theme = null
  try {
    theme = localStorage.getItem('labslot-theme')
  } catch {
    // Storage can be blocked; fall back to the system setting.
  }
  if (theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches) {
    document.documentElement.classList.add('dark')
  }
})()

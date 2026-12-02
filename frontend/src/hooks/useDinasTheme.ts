import { useCallback, useEffect, useState } from "react"

export type DinasTheme = "light" | "dark"

const STORAGE_KEY = "simakis_dinas_theme"
const EVENT_NAME = "simakis-dinas-theme"

function readStoredTheme(): DinasTheme {
  try {
    const val = localStorage.getItem(STORAGE_KEY)
    return val === "dark" ? "dark" : "light"
  } catch {
    return "light"
  }
}

export function useDinasTheme(manageRootClass = false) {
  const [theme, setThemeState] = useState<DinasTheme>(readStoredTheme)

  const setTheme = useCallback((next: DinasTheme) => {
    setThemeState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new CustomEvent<DinasTheme>(EVENT_NAME, { detail: next }))
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark")
  }, [theme, setTheme])

  useEffect(() => {
    const onThemeChange = (e: Event) => {
      const custom = e as CustomEvent<DinasTheme>
      if (custom.detail === "light" || custom.detail === "dark") {
        setThemeState(custom.detail)
      }
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setThemeState(e.newValue === "dark" ? "dark" : "light")
      }
    }
    window.addEventListener(EVENT_NAME, onThemeChange)
    window.addEventListener("storage", onStorage)
    return () => {
      window.removeEventListener(EVENT_NAME, onThemeChange)
      window.removeEventListener("storage", onStorage)
    }
  }, [])

  useEffect(() => {
    if (!manageRootClass) return
    document.documentElement.classList.toggle("dark", theme === "dark")
    return () => {
      document.documentElement.classList.remove("dark")
    }
  }, [manageRootClass, theme])

  return { theme, isDark: theme === "dark", setTheme, toggleTheme }
}

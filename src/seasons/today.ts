import { useEffect, useState } from 'react'

/** Re-check the calendar now and then, so a tab left open over midnight changes season. */
export function useToday() {
  const [day, setDay] = useState(() => new Date().toDateString())
  useEffect(() => {
    const id = setInterval(() => setDay(new Date().toDateString()), 60_000)
    return () => clearInterval(id)
  }, [])
  return day
}

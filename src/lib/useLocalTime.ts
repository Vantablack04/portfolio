import { useEffect, useState } from "react";

/** Heure locale d'un fuseau IANA, rafraîchie toutes les 20 s. */
export function useLocalTime(timeZone: string) {
  const fmt = () => new Intl.DateTimeFormat("fr-FR", { timeZone, hour: "2-digit", minute: "2-digit" }).format(new Date());
  const [time, setTime] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setTime(fmt()), 20_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeZone]);
  return time;
}

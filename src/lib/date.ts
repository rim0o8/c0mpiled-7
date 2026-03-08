const TZ = "Asia/Tokyo";

/** Returns today's date in JST as "YYYY-MM-DD" */
export function todayJST(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: TZ });
}

/** Returns current JST date-time as "YYYY-MM-DDTHH:mm" */
export function nowJST(): string {
  const d = new Date();
  const date = d.toLocaleDateString("sv-SE", { timeZone: TZ });
  const time = d.toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
  return `${date}T${time}`;
}

/** Returns current JST date-time as ISO-style full string (for created_at) */
export function nowISOJST(): string {
  return nowJST() + ":00+09:00";
}

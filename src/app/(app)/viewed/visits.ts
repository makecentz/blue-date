export type VisitorRow = {
  viewer: string | null;
  revealed: boolean;
  viewed_at: string;
  display_name: string | null;
  city: string | null;
  state: string | null;
  photo: string | null;
  free_reveal_available?: boolean;
};

export type Visit = {
  at: string;
  person: { id: string; name: string; location: string; photo: string | null } | null;
};

// The server supplies at most 100 rows in reverse chronological order. Only
// explicitly revealed members may contribute identifying data to client props.
export function prepareVisits(rows: VisitorRow[], history: boolean, paid: boolean, now: number) {
  const free = !history && !paid && rows[0]?.free_reveal_available === true;
  const visits: Visit[] = [];
  let weekly = 0;
  for (const row of rows) {
    const date = Date.parse(row.viewed_at);
    if (!Number.isFinite(date)) continue;
    const person = row.revealed && row.viewer && row.display_name
      ? {
          id: row.viewer,
          name: row.display_name,
          location: [row.city, row.state].filter(Boolean).join(", "),
          photo: row.photo,
        }
      : null;
    if (!person && (history || paid || row.revealed)) continue;
    if (date >= now - 7 * 86400000 && date <= now) weekly++;
    visits.push({ at: row.viewed_at, person });
  }
  return { free, weekly, visits };
}

export function groupVisits(visits: Visit[], now: number) {
  const today = new Date(now);
  const yesterday = new Date(now);
  yesterday.setDate(today.getDate() - 1);
  const groups: Record<"Today" | "Yesterday" | "Earlier", Visit[]> = {
    Today: [], Yesterday: [], Earlier: [],
  };
  for (const visit of visits) {
    const date = new Date(visit.at).toDateString();
    if (date === today.toDateString()) groups.Today.push(visit);
    else if (date === yesterday.toDateString()) groups.Yesterday.push(visit);
    else groups.Earlier.push(visit);
  }
  return groups;
}

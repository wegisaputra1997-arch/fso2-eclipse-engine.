export const ENGINE_META = {
  name: "FSO2 Eclipse Engine",
  version: "9.8.0",
  sourceDataset: "flat_sky_eclipse_engine_v9_8.csv",
  comparisonSource: "NASA Besselian Ref (UI side-by-side only)",
};

export function classifyV98(row) {
  const offset = Number(row.offset);
  const ratio = Number(row.ratio);
  if (offset > 0.95) return "PARTIAL";
  if (ratio >= 1.04) return "TOTAL";
  if (ratio >= 1.03) return "HIBRIDA";
  return "CINCIN";
}

export function parseCsvRows(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim());

  return lines.slice(1).map((line) => {
    const vals = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === "," && !inQuotes) {
        vals.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    vals.push(cur.trim());

    const row = {};
    headers.forEach((h, idx) => {
      row[h] = vals[idx] ?? "";
    });
    return row;
  });
}

export function evaluateRow(row) {
  const offset = Number(row.offset);
  const latMoon = Number(row.lat_moon);
  const engineLabel = row.label_v9_8 || classifyV98(row);
  const refName = row.ref_name && row.ref_name !== "-" ? row.ref_name : null;

  return {
    engine: ENGINE_META.name,
    engine_version: ENGINE_META.version,
    date: row.date,
    type: row.type,
    params: {
      offset,
      ratio: Number(row.ratio),
      v_rel: Number(row.v_rel),
      lat_moon: latMoon,
      node_dist: Number(row.node_dist),
      saros_plus1: row.saros_plus1,
      linked: Number(row.linked),
    },
    guards: {
      offset_matches_abs_lat_moon: Math.abs(offset - Math.abs(latMoon)) < 1e-9,
    },
    output: {
      label: engineLabel,
      time_conf_pct: Number(row.time_conf_pct),
      type_conf_pct: Number(row.type_conf_pct),
      audit_flag: row.audit_flag || "OK",
    },
    comparison: {
      source: ENGINE_META.comparisonSource,
      ref_name: refName,
      name_status: row.name_status || "N/A",
      match: refName ? engineLabel === refName : null,
    },
  };
}

export function createEngine(rows) {
  const records = rows.map(evaluateRow);
  const byDate = new Map(records.map((r) => [r.date, r]));

  return {
    meta: ENGINE_META,
    count: records.length,
    getByDate: (date) => byDate.get(date) ?? null,
    listAll: () => records,
    filterByFlag: (flag) => records.filter((r) => r.output.audit_flag.includes(flag)),
  };
}

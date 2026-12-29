export const ENGINE_META = {
  name: "FSO2 Eclipse Engine",
  version: "9.8.0",
  sourceDataset: "flat_sky_eclipse_engine_v9_8.json",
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

export function evaluateRow(row) {
  const comp = row.comparison ?? {};
  const rawRef = comp.ref_name ?? row.ref_name ?? null;
  const refName = rawRef && rawRef !== "-" ? String(rawRef).trim() : null;
  const nameStatus = comp.name_status ?? row.name_status ?? "N/A";

  const offset = Number(row.offset);
  const latMoon = Number(row.lat_moon);
  const engineLabel = row.label_v9_8 || classifyV98(row);
  const ruleLabel = classifyV98(row);
  const auditFlag = String(row.audit_flag ?? "OK");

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
      rule_matches_label_v9_8: ruleLabel === engineLabel,
    },
    output: {
      label: engineLabel,
      rule_label: ruleLabel,
      time_conf_pct: Number(row.time_conf_pct),
      type_conf_pct: Number(row.type_conf_pct),
      audit_flag: auditFlag,
    },
    comparison: {
      source: comp.source || ENGINE_META.comparisonSource,
      ref_name: refName,
      name_status: nameStatus,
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
    filterByFlag: (flag) =>
      records.filter((r) => String(r.output.audit_flag ?? "").includes(flag)),
  };
}

export function createEngineFromJson(jsonData) {
  const rows = Array.isArray(jsonData) ? jsonData : (jsonData?.records ?? []);
  return createEngine(rows);
}

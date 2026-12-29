(function (global) {
  "use strict";

  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;
  const SAROS_SYNODIC = 6585.3223;

  const norm360 = (d) => ((d % 360) + 360) % 360;
  const norm180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
  const maxClamp = (v) => Math.max(-1, Math.min(1, v));

  const REF_NAMES = {
    "2026-02-17": "CINCIN", "2026-03-03": "BLN TOTAL", "2026-08-12": "TOTAL", "2026-08-28": "BLN SEBAGIAN",
    "2028-01-12": "BLN SEBAGIAN", "2028-01-26": "CINCIN", "2028-07-06": "BLN SEBAGIAN", "2028-07-22": "TOTAL", "2028-12-31": "BLN TOTAL",
    "2030-06-01": "CINCIN", "2030-06-15": "BLN SEBAGIAN", "2030-11-25": "TOTAL", "2030-12-09": "PENUMBRA",
    "2032-04-25": "BLN TOTAL", "2032-05-09": "CINCIN", "2032-10-18": "BLN TOTAL", "2032-11-03": "PARTIAL",
    "2033-03-30": "TOTAL", "2033-04-14": "BLN TOTAL", "2033-09-23": "PARTIAL", "2033-10-08": "BLN TOTAL",
    "2034-03-20": "TOTAL", "2034-04-03": "PENUMBRA", "2034-09-12": "CINCIN", "2034-09-28": "BLN SEBAGIAN",
    "2035-02-22": "PENUMBRA", "2035-03-09": "CINCIN", "2035-08-19": "BLN SEBAGIAN", "2035-09-02": "TOTAL",
    "2037-01-16": "PARTIAL", "2037-01-31": "BLN TOTAL", "2037-07-13": "TOTAL", "2037-07-27": "BLN SEBAGIAN",
    "2039-06-06": "BLN SEBAGIAN", "2039-06-21": "CINCIN", "2039-11-30": "BLN SEBAGIAN", "2039-12-15": "TOTAL",
    "2041-04-30": "TOTAL", "2041-05-16": "PENUMBRA", "2041-10-25": "CINCIN", "2041-11-08": "BLN SEBAGIAN",
    "2042-04-05": "PENUMBRA", "2042-04-20": "TOTAL", "2042-09-29": "BLN SEBAGIAN", "2042-10-14": "CINCIN",
    "2043-03-25": "BLN SEBAGIAN", "2043-04-09": "TOTAL", "2043-09-19": "BLN SEBAGIAN", "2043-10-03": "CINCIN",
    "2044-02-28": "CINCIN", "2044-03-13": "BLN TOTAL", "2044-08-23": "TOTAL", "2044-09-07": "BLN SEBAGIAN",
    "2050-05-20": "HIBRIDA"
  };

  function dateToJD(y, m, d, h = 0) {
    return Date.UTC(y, m - 1, d, h, 0, 0) / 86400000 + 2440587.5;
  }

  function jdToISO(jd) {
    return new Date((jd - 2440587.5) * 86400000).toISOString().slice(0, 10);
  }

  function meanObliquity(T) {
    return 23.43929111 - 0.013004167 * T - 1.639e-7 * T * T + 5.036e-7 * T * T * T;
  }

  function gmstDeg(jd) {
    const d = jd - 2451545.0;
    return norm360(280.46061837 + 360.98564736629 * d);
  }

  function eclToEq(lonDeg, latDeg, epsDeg) {
    const l = lonDeg * DEG2RAD, b = latDeg * DEG2RAD, e = epsDeg * DEG2RAD;
    const dec = Math.asin(maxClamp(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l))) * RAD2DEG;
    const ra = norm360(Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)) * RAD2DEG);
    return { ra, dec };
  }

  function sunPos(jd) {
    const T = (jd - 2451545.0) / 36525.0;
    const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
    const M = norm360(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
    const Mr = M * DEG2RAD;
    const lon = norm360(
      L0 +
      (1.914602 - 0.004817 * T) * Math.sin(Mr) +
      (0.019993 - 0.000101 * T) * Math.sin(2 * Mr) +
      0.000289 * Math.sin(3 * Mr) -
      0.00569 -
      0.00478 * Math.sin((125.04 - 1934.136 * T) * DEG2RAD)
    );
    const eq = eclToEq(lon, 0, meanObliquity(T));
    return { lon, lat: 0, ra: eq.ra, dec: eq.dec, d: 31.333 };
  }

  function moonPos(jd) {
    const T = (jd - 2451545.0) / 36525.0;
    const L_ = norm360(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T);
    const D = norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T);
    const M = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T);
    const M_ = norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T);
    const F = norm360(93.2720950 + 483202.0175233 * T - 0.0036539 * T * T);
    const Dr = D * DEG2RAD, Mr = M * DEG2RAD, M_r = M_ * DEG2RAD, Fr = F * DEG2RAD;
    const dLon =
      6.288774 * Math.sin(M_r) + 1.274027 * Math.sin(2 * Dr - M_r) + 0.658314 * Math.sin(2 * Dr) +
      0.213618 * Math.sin(2 * M_r) - 0.185116 * Math.sin(Mr) - 0.114332 * Math.sin(2 * Fr) +
      0.058793 * Math.sin(2 * Dr - 2 * M_r) + 0.057066 * Math.sin(2 * Dr - Mr - M_r) +
      0.053322 * Math.sin(2 * Dr + M_r) + 0.045758 * Math.sin(2 * Dr - Mr) -
      0.040923 * Math.sin(Mr - M_r) - 0.034720 * Math.sin(Dr) - 0.030383 * Math.sin(Mr + M_r);
    const lat =
      5.128122 * Math.sin(Fr) + 0.280602 * Math.sin(M_r + Fr) + 0.277693 * Math.sin(M_r - Fr) +
      0.173237 * Math.sin(2 * Dr - Fr) + 0.055413 * Math.sin(2 * Dr - M_r + Fr) +
      0.046271 * Math.sin(2 * Dr - M_r - Fr) + 0.032573 * Math.sin(2 * Dr + Fr);
    const lon = norm360(L_ + dLon);
    const eq = eclToEq(lon, lat, meanObliquity(T));
    const dist = Math.sqrt(60 * 60 + 5.25 * 5.25 - 2 * 60 * 5.25 * Math.cos(M_r));
    const nodeDist = Math.min(Math.abs(norm180(F)), Math.abs(norm180(F - 180)));
    return { lon, lat, ra: eq.ra, dec: eq.dec, d: 31.333 * (60 / dist), nodeDist, distRatio: dist / 60.0 };
  }

  function angularSep(ra1, dec1, ra2, dec2) {
    const d1 = dec1 * DEG2RAD, d2 = dec2 * DEG2RAD, dra = (ra2 - ra1) * DEG2RAD;
    return Math.acos(maxClamp(Math.sin(d1) * Math.sin(d2) + Math.cos(d1) * Math.cos(d2) * Math.cos(dra))) * RAD2DEG;
  }

  function phaseDiff(jd, target) {
    return norm180(moonPos(jd).lon - sunPos(jd).lon - target);
  }

  function refineRoot(a, b, target) {
    let lo = a, hi = b, fa = phaseDiff(lo, target);
    for (let i = 0; i < 40; i++) {
      const mid = 0.5 * (lo + hi), fm = phaseDiff(mid, target);
      if (Math.abs(fm) < 1e-8) return mid;
      if ((fa <= 0 && fm <= 0) || (fa >= 0 && fm >= 0)) { lo = mid; fa = fm; } else hi = mid;
    }
    return 0.5 * (lo + hi);
  }

  function fallbackLunar(offset) {
    if (offset <= 0.45) return "BLN TOTAL";
    if (offset <= 0.94) return "BLN SEBAGIAN";
    return "PENUMBRA";
  }

  function classifySolar(ratio, offset) {
    const gate = ratio > 1.05 ? 0.99 : 0.95;
    if (offset > gate) return "PARTIAL";
    if (ratio > 1.040) return "TOTAL";
    if (ratio >= 1.030) return "HIBRIDA";
    return "CINCIN";
  }

  function classifyLunar(offset, distRatio, nodeDist) {
    const base = fallbackLunar(offset);
    if (!Number.isFinite(distRatio) || distRatio < 0.85 || distRatio > 1.18) return base;
    const pRad = 1.24 - 0.14 * (distRatio - 1.0);
    const uRad = 0.72 - 0.11 * (distRatio - 1.0);
    if (pRad <= uRad || uRad <= 0.35) return base;
    let adaptive = "PENUMBRA";
    if (offset <= uRad * 0.62) adaptive = "BLN TOTAL";
    else if (offset <= uRad * 1.31) adaptive = "BLN SEBAGIAN";
    if (offset > pRad + 0.08 && adaptive !== "PENUMBRA") return base;
    if (adaptive === "BLN TOTAL" && nodeDist > 11.5) return base;
    return adaptive;
  }

  function getSyzygies(yStart, yEnd) {
    const startJD = dateToJD(yStart, 1, 1), endJD = dateToJD(yEnd + 1, 1, 1), step = 0.5, list = [];
    let prevJD = startJD, prevC = phaseDiff(prevJD, 0), prevO = phaseDiff(prevJD, 180);
    for (let jd = startJD + step; jd <= endJD + step; jd += step) {
      const curC = phaseDiff(jd, 0), curO = phaseDiff(jd, 180);
      if (prevC < 0 && curC >= 0 && Math.abs(curC - prevC) < 120) {
        const r = refineRoot(prevJD, jd, 0);
        if (r >= startJD && r < endJD) list.push({ jd: r, type: "SOLAR" });
      }
      if (prevO < 0 && curO >= 0 && Math.abs(curO - prevO) < 120) {
        const r = refineRoot(prevJD, jd, 180);
        if (r >= startJD && r < endJD) list.push({ jd: r, type: "LUNAR" });
      }
      prevJD = jd; prevC = curC; prevO = curO;
    }
    return list.sort((a, b) => a.jd - b.jd);
  }

  function computeConfidence(best, r) {
    const timeScore = best ? Math.max(0, 1 - best.diff / 1.5) : 0.65;
    let timeConf = Math.round(72 + 26 * timeScore);
    if (r.offset >= 1.40) timeConf -= 16;
    if (r.type === "SOLAR" && Math.abs(r.dRAcos) < 0.35 && r.offset >= 1.35) timeConf -= 10;
    timeConf = Math.max(40, Math.min(99, timeConf));

    let typeConf = 92;
    if (r.type === "SOLAR") {
      const gate = r.ratio > 1.05 ? 0.99 : 0.95;
      if (Math.abs(r.offset - gate) <= 0.12) typeConf -= 26;
      if (r.ratio >= 1.025 && r.ratio <= 1.045) typeConf -= 20;
      if (r.offset >= 0.95 && r.offset <= 1.12) typeConf -= 14;
      if (r.ratio > 1.05 && r.offset >= 0.99 && r.offset <= 1.12) typeConf -= 12;
    } else {
      if (r.offset >= 0.94 && r.offset <= 1.06) typeConf -= 22;
      if (r.offset >= 0.40 && r.offset <= 0.52) typeConf -= 16;
    }
    if (r.offset >= 1.40) typeConf -= 18;
    typeConf = Math.max(35, Math.min(97, typeConf));
    return { timeConf, typeConf };
  }

  function dirLabel(rateDegPerHour, eps = 1e-4) {
    if (rateDegPerHour > eps) return "NAIK";
    if (rateDegPerHour < -eps) return "TURUN";
    return "DATAR";
  }

  // 1-7: Sublintang, Sublongitude, Selisih, Elongasi
  function subpointAtJD(jd) {
    const gmst = gmstDeg(jd);
    const sun = sunPos(jd);
    const moon = moonPos(jd);

    const subLatSun = sun.dec;
    const subLatMoon = moon.dec;
    const subLonSun = norm180(sun.ra - gmst);
    const subLonMoon = norm180(moon.ra - gmst);
    const dLat = subLatMoon - subLatSun;
    const dLon = norm180(subLonMoon - subLonSun);
    const elongationDeg = angularSep(sun.ra, sun.dec, moon.ra, moon.dec);

    return {
      jd,
      subLatSun,
      subLatMoon,
      subLonSun,
      subLonMoon,
      dLat,
      dLon,
      elongationDeg,
    };
  }

  // 8: Arah perubahan dan laju koordinat (deg/jam)
  function coordMotionAtJD(jd, dtHours = 1) {
    const dtDays = dtHours / 24;
    const prev = subpointAtJD(jd - dtDays);
    const curr = subpointAtJD(jd);
    const next = subpointAtJD(jd + dtDays);

    const rateSubLatSun = (next.subLatSun - prev.subLatSun) / (2 * dtHours);
    const rateSubLatMoon = (next.subLatMoon - prev.subLatMoon) / (2 * dtHours);
    const rateSubLonSun = norm180(next.subLonSun - prev.subLonSun) / (2 * dtHours);
    const rateSubLonMoon = norm180(next.subLonMoon - prev.subLonMoon) / (2 * dtHours);
    const rateDLat = (next.dLat - prev.dLat) / (2 * dtHours);
    const rateDLon = norm180(next.dLon - prev.dLon) / (2 * dtHours);
    const rateElongation = (next.elongationDeg - prev.elongationDeg) / (2 * dtHours);

    return {
      ...curr,
      ratesDegPerHour: {
        subLatSun: rateSubLatSun,
        subLatMoon: rateSubLatMoon,
        subLonSun: rateSubLonSun,
        subLonMoon: rateSubLonMoon,
        dLat: rateDLat,
        dLon: rateDLon,
        elongation: rateElongation,
      },
      directions: {
        subLatSun: dirLabel(rateSubLatSun),
        subLatMoon: dirLabel(rateSubLatMoon),
        subLonSun: dirLabel(rateSubLonSun),
        subLonMoon: dirLabel(rateSubLonMoon),
        dLat: dirLabel(rateDLat),
        dLon: dirLabel(rateDLon),
        elongation: dirLabel(rateElongation),
      },
    };
  }

  function runEngine(opts = {}) {
    const yStart = Number(opts.startYear ?? opts.yStart ?? 2026);
    const yEnd = Number(opts.endYear ?? opts.yEnd ?? 2050);
    const threshold = Number(opts.threshold ?? 1.5);
    const modeFilter = opts.modeFilter ?? "ALL";
    const refCmp = opts.refCmp ?? "ON";
    const flagFilter = opts.flagFilter ?? "ALL";

    const allCands = getSyzygies(yStart - 1, yEnd + 20).map((s) => {
      const sun = sunPos(s.jd), moon = moonPos(s.jd);
      const sep = angularSep(sun.ra, sun.dec, moon.ra, moon.dec);
      const offset = s.type === "SOLAR" ? sep : Math.abs(180 - sep);
      const dtH = 1 / 24;
      const vRel = (norm180(moonPos(s.jd + dtH).lon - moon.lon) - norm180(sunPos(s.jd + dtH).lon - sun.lon)) * 60;
      const dRAcos = norm180(moon.ra - sun.ra) * Math.cos(0.5 * (sun.dec + moon.dec) * DEG2RAD);
      const dDec = moon.dec - sun.dec;
      const ratio = moon.d / sun.d;
      const label = s.type === "SOLAR"
        ? classifySolar(ratio, offset)
        : classifyLunar(offset, moon.distRatio, moon.nodeDist);
      return {
        jd: s.jd, date: jdToISO(s.jd), type: s.type, offset, ratio, vRel,
        latMoon: moon.lat, nodeDist: moon.nodeDist, dRAcos, dDec, label
      };
    }).filter((r) => r.offset <= 1.65);

    const startJD = dateToJD(yStart, 1, 1), endJD = dateToJD(yEnd + 1, 1, 1);
    const maxCheckJD = dateToJD(yEnd + 20, 1, 1) - SAROS_SYNODIC;
    const inRangeAll = allCands.filter((r) => r.jd >= startJD && r.jd < endJD);
    const count150 = inRangeAll.filter((r) => r.offset <= 1.50).length;
    const count155 = inRangeAll.filter((r) => r.offset <= 1.55).length;

    const rows = inRangeAll.filter((r) => r.offset <= threshold).map((r) => {
      const target = r.jd + SAROS_SYNODIC;
      let best = null;
      for (const c of allCands) {
        if (c.type !== r.type) continue;
        const diff = Math.abs(c.jd - target);
        if (diff <= 1.8 && (!best || diff < best.diff)) best = { ...c, diff };
      }
      const sarosPredDate = best ? best.date : jdToISO(target);
      const { timeConf, typeConf } = computeConfidence(best, r);
      const refName = REF_NAMES[r.date] || "-";
      const nameStatus = refName === "-" ? "N/A" : (refName === r.label ? "MATCH" : "BEDA");

      const flags = [];
      if (r.offset >= 1.40) flags.push("FP-RISK");
      if (r.type === "SOLAR" && Math.abs(r.dRAcos) < 0.35 && r.offset >= 1.35) flags.push("NODE-FP-RISK");
      if (r.type === "LUNAR" && r.offset >= 0.94 && r.offset <= 1.06) flags.push("BATAS-BULAN");
      if (r.type === "SOLAR" && r.ratio > 1.05 && r.offset >= 0.99 && r.offset <= 1.12) flags.push("GATE-PERIGEE");
      if (typeConf <= 65) flags.push("TYPE-UNCERTAIN");
      if (refCmp === "ON" && nameStatus === "BEDA") flags.push("NAMA-BEDA");
      if (!best && r.jd <= maxCheckJD) flags.push("SAROS-UNLINKED");

      const telemetry = coordMotionAtJD(r.jd, 1);

      return {
        ...r,
        sarosPredDate,
        timeConf,
        typeConf,
        linked: !!best,
        refName,
        nameStatus,
        auditFlag: flags.length ? flags.join(",") : "OK",
        subpoints: {
          subLatSun: telemetry.subLatSun,
          subLatMoon: telemetry.subLatMoon,
          subLonSun: telemetry.subLonSun,
          subLonMoon: telemetry.subLonMoon,
          dLat: telemetry.dLat,
          dLon: telemetry.dLon,
          elongationDeg: telemetry.elongationDeg,
        },
        motion: {
          ratesDegPerHour: telemetry.ratesDegPerHour,
          directions: telemetry.directions,
        },
      };
    })
      .filter((r) => modeFilter === "ALL" || modeFilter === r.type)
      .filter((r) => flagFilter === "ALL" || r.auditFlag !== "OK");

    const s = rows.filter((r) => r.type === "SOLAR"), l = rows.filter((r) => r.type === "LUNAR");
    const cnt = (arr, lbl) => arr.filter((x) => x.label === lbl).length;
    const avgTime = rows.length ? (rows.reduce((a, b) => a + b.timeConf, 0) / rows.length).toFixed(1) : "0.0";
    const avgType = rows.length ? (rows.reduce((a, b) => a + b.typeConf, 0) / rows.length).toFixed(1) : "0.0";
    const nameDiff = rows.filter((r) => r.nameStatus === "BEDA").length;

    return {
      rows,
      kpis: {
        totalText: `${rows.length} (${count150}/${count155})`,
        solarText: `${s.length} (${cnt(s, "TOTAL")}/${cnt(s, "CINCIN")}/${cnt(s, "HIBRIDA")}/${cnt(s, "PARTIAL")})`,
        lunarText: `${l.length} (${cnt(l, "BLN TOTAL")}/${cnt(l, "BLN SEBAGIAN")}/${cnt(l, "PENUMBRA")})`,
        confText: `${avgTime}% / ${avgType}% / ${nameDiff}`,
        count150,
        count155,
        avgTime: Number(avgTime),
        avgType: Number(avgType),
        nameDiff,
      },
    };
  }

  function toCSV(rows) {
    const header = [
      "date", "type", "offset", "ratio", "v_rel", "lat_moon", "node_dist", "label_v9_8",
      "ref_name", "name_status", "saros_plus1", "time_conf_pct", "type_conf_pct", "linked", "audit_flag",
      "sub_lat_sun", "sub_lat_moon", "sub_lon_sun", "sub_lon_moon", "d_lat", "d_lon", "elongation_deg",
      "rate_lat_moon_deg_h", "dir_lat_moon", "rate_elong_deg_h", "dir_elong"
    ];
    const lines = [header.join(",")].concat(rows.map((r) => [
      r.date, r.type, r.offset.toFixed(4), r.ratio.toFixed(4), r.vRel.toFixed(2),
      r.latMoon.toFixed(4), r.nodeDist.toFixed(3), r.label, r.refName, r.nameStatus,
      r.sarosPredDate, r.timeConf, r.typeConf, r.linked ? 1 : 0, `"${r.auditFlag}"`,
      r.subpoints.subLatSun.toFixed(4), r.subpoints.subLatMoon.toFixed(4),
      r.subpoints.subLonSun.toFixed(4), r.subpoints.subLonMoon.toFixed(4),
      r.subpoints.dLat.toFixed(4), r.subpoints.dLon.toFixed(4), r.subpoints.elongationDeg.toFixed(4),
      r.motion.ratesDegPerHour.subLatMoon.toFixed(4), r.motion.directions.subLatMoon,
      r.motion.ratesDegPerHour.elongation.toFixed(4), r.motion.directions.elongation,
    ].join(",")));
    return lines.join("\n");
  }

  global.FSO2EclipseEngine = {
    SAROS_SYNODIC,
    REF_NAMES,
    dateToJD,
    jdToISO,
    sunPos,
    moonPos,
    angularSep,
    getSyzygies,
    classifySolar,
    classifyLunar,
    computeConfidence,
    subpointAtJD,
    coordMotionAtJD,
    runEngine,
    toCSV,
  };
})(typeof window !== "undefined" ? window : globalThis);

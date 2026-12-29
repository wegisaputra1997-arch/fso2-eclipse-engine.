import { createEngineFromJson } from "./engine/fso2-eclipse-engine.js";

export async function loadFso2Engine(url = "./data/flat_sky_eclipse_engine_v9_8.json") {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal memuat dataset: ${res.status}`);
  const jsonData = await res.json();
  return createEngineFromJson(jsonData);
}

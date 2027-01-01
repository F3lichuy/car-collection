// Saca los lugares de motor/lugares.js para Blender: node cine/lugares.mjs > cine/lugares.json
import { LUGARES, PISO, bordePiso } from "../motor/lugares.js";
const r = {}; for (const [k, d] of Object.entries(LUGARES)) r[k] = { ...d, borde: Array.from({ length: 256 }, (_, i) => +Number(bordePiso(PISO[k], i / 256)).toFixed(5)) };
console.log(JSON.stringify(r));

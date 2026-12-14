// Carrega o TR-04 do CAD: peças (cad.gz.bin) e adesivos, e devolve o mesmo objeto de buildCadCar.
import { buildCadCar } from "./car_cad.js";

export async function carregarTR04(base = "assets/tr04/") {
  const resp = await fetch(base + "cad.gz.bin");
  if (!resp.ok) throw new Error("não achei " + base + "cad.gz.bin");
  let bytes = new Uint8Array(await resp.arrayBuffer());
  if (bytes[0] === 0x1f && bytes[1] === 0x8b)
    bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const dados = JSON.parse(new TextDecoder().decode(bytes));
  const logos = {};
  for (const n of ["uftm", "sae", "fsae", "n38", "taurus", "nanya", "goias"]) logos[n] = base + n + ".png";
  return buildCadCar(dados, logos);
}

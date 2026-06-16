import React, { useState, useEffect } from "react";

// CADENZ · Calculadora de precio (única, por venta)
// Modo markup / margen objetivo / precio manual. Costos variables por venta.

const GOLD = "#C9A84C", BRONZE = "#A0785A", BG = "#0a0a0a", CARD = "#121212",
  CARD2 = "#171513", LINE = "#262626", TXT = "#e9e7e1", MUT = "#8b8b86", RED = "#c0563f";
const KEY = "cadenz:precio-calc:v3";

const initial = {
  tipoCambio: "1300", nombre: "",
  mode: "markup",
  costoUSD: "", markupPct: "250", targetMargenPct: "20",
  precio: "", precioCur: "ARS",
  comisionPct: "4.31", iibbPct: "4", impuestosPct: "0", cuotasPct: "11.9", devolPct: "1",
  packagingARS: "700", envioARS: "0", cacARS: "20000",
};

const num = (v) => { const n = parseFloat(String(v).replace(",", ".")); return isNaN(n) ? 0 : n; };
const ars = (n) => isFinite(n) ? "$" + Math.round(n).toLocaleString("es-AR") : "—";
const usd = (n) => isFinite(n) ? "USD " + Math.round(n).toLocaleString("es-AR") : "—";
const pct = (n) => isFinite(n) ? n.toLocaleString("es-AR", { maximumFractionDigits: 1 }) + "%" : "—";

const s = {
  page: { background: BG, color: TXT, minHeight: "100%", padding: "28px 20px 48px",
    fontFamily: "'DM Sans',system-ui,sans-serif", lineHeight: 1.5 },
  wm: { fontFamily: "'Instrument Sans',sans-serif", letterSpacing: ".42em", fontSize: 13,
    color: MUT, fontWeight: 600, textTransform: "uppercase" },
  h1: { fontFamily: "'Instrument Sans',sans-serif", fontSize: 26, fontWeight: 600, margin: "6px 0 2px" },
  sub: { color: MUT, fontSize: 14, marginBottom: 22 },
  card: { background: CARD, border: `1px solid ${LINE}`, borderRadius: 14, padding: 20, marginBottom: 16 },
  title: { fontFamily: "'Instrument Sans',sans-serif", fontSize: 12, letterSpacing: ".18em",
    textTransform: "uppercase", color: BRONZE, marginBottom: 14, fontWeight: 600 },
  label: { fontSize: 12.5, color: MUT, marginBottom: 6, display: "block" },
  input: { width: "100%", background: "#0d0d0d", border: `1px solid ${LINE}`, borderRadius: 9,
    color: TXT, padding: "10px 12px", fontSize: 15, fontFamily: "'DM Sans',sans-serif",
    boxSizing: "border-box", outline: "none" },
  row2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 },
  note: { fontSize: 11.5, color: "#6f6f6a", marginTop: 5, lineHeight: 1.4 },
  pill: (a) => ({ flex: 1, padding: "9px 6px", borderRadius: 9, textAlign: "center", cursor: "pointer",
    border: `1px solid ${a ? GOLD : LINE}`, background: a ? "rgba(201,168,76,.10)" : "transparent",
    color: a ? GOLD : MUT, fontFamily: "'Instrument Sans',sans-serif", fontSize: 12.5,
    fontWeight: 600, letterSpacing: ".04em" }),
};

function Field({ label, value, onChange, prefix, suffix, note, placeholder }) {
  return (
    <div>
      <label style={s.label}>{label}</label>
      <div style={{ position: "relative" }}>
        {prefix && <span style={{ position: "absolute", left: 12, top: 10, color: MUT, fontSize: 14 }}>{prefix}</span>}
        <input style={{ ...s.input, paddingLeft: prefix ? 28 : 12, paddingRight: suffix ? 30 : 12 }}
          inputMode="decimal" value={value} placeholder={placeholder} onChange={onChange} />
        {suffix && <span style={{ position: "absolute", right: 12, top: 10, color: MUT, fontSize: 14 }}>{suffix}</span>}
      </div>
      {note && <div style={s.note}>{note}</div>}
    </div>
  );
}

export default function CadenzPriceCalc() {
  const [m, setM] = useState(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => { (async () => {
    try { const r = await window.storage.get(KEY);
      if (r && r.value) setM((x) => ({ ...x, ...JSON.parse(r.value) }));
    } catch (e) {} finally { setLoaded(true); }
  })(); }, []);
  useEffect(() => { if (!loaded) return;
    (async () => { try { await window.storage.set(KEY, JSON.stringify(m)); } catch (e) {} })();
  }, [m, loaded]);

  const upd = (f, v) => setM((x) => ({ ...x, [f]: v }));
  const tc = num(m.tipoCambio) || 1;

  const C = num(m.costoUSD);
  const p = (num(m.comisionPct) + num(m.iibbPct) + num(m.impuestosPct) + num(m.cuotasPct) + num(m.devolPct)) / 100;
  const fVar = (num(m.packagingARS) + num(m.envioARS) + num(m.cacARS)) / tc;

  let precioUSD = 0, infeasible = false;
  if (m.mode === "markup") precioUSD = C * (1 + num(m.markupPct) / 100);
  else if (m.mode === "manual") precioUSD = m.precioCur === "USD" ? num(m.precio) : num(m.precio) / tc;
  else { const den = (1 - p) - num(m.targetMargenPct) / 100;
    if (den > 0) precioUSD = (C + fVar) / den; else infeasible = true; }

  const contribUSD = precioUSD - C - precioUSD * p - fVar;
  const margen = precioUSD > 0 ? (contribUSD / precioUSD) * 100 : 0;
  const markupImpl = C > 0 ? (precioUSD / C - 1) * 100 : 0;
  const ok = precioUSD > 0 && contribUSD > 0 && !infeasible;

  let health = { c: MUT, t: "Cargá costo y modo" };
  if (precioUSD > 0 && !infeasible) {
    if (margen >= 20) health = { c: GOLD, t: "En tu ideal (≥20%)" };
    else if (margen >= 12) health = { c: BRONZE, t: "Entre piso e ideal (12–20%)" };
    else if (margen > 0) health = { c: RED, t: "Debajo de tu piso (<12%)" };
    else health = { c: RED, t: "Perdés plata" };
  }

  const otrasPct = num(m.comisionPct) + num(m.impuestosPct) + num(m.devolPct);
  const lines = [
    { l: "Precio de venta", v: precioUSD, sign: "+", strong: true },
    { l: "Costo del producto", v: C, sign: "−" },
    { l: `Comisión + imp. + devol. (${pct(otrasPct)})`, v: precioUSD * otrasPct / 100, sign: "−" },
    { l: `IIBB (${pct(num(m.iibbPct))})`, v: precioUSD * num(m.iibbPct) / 100, sign: "−" },
    { l: `Costo financiero cuotas (${pct(num(m.cuotasPct))})`, v: precioUSD * num(m.cuotasPct) / 100, sign: "−" },
    { l: "Packaging", v: num(m.packagingARS) / tc, sign: "−" },
    { l: "Envío que absorbés", v: num(m.envioARS) / tc, sign: "−" },
    { l: "CAC", v: num(m.cacARS) / tc, sign: "−" },
  ];

  const modeInput = () => {
    if (m.mode === "markup") return (
      <Field label="Markup sobre el costo" value={m.markupPct} onChange={(e) => upd("markupPct", e.target.value)}
        suffix="%" note="Tu referencia: 250%. El margen real sale abajo." />);
    if (m.mode === "margen") return (
      <Field label="Margen neto que querés" value={m.targetMargenPct} onChange={(e) => upd("targetMargenPct", e.target.value)}
        suffix="%" note="Te calcula el precio para llegar ahí. Ideal 20%, piso 12%." />);
    return (
      <div>
        <label style={s.label}>Precio de venta</label>
        <div style={{ display: "flex", gap: 8 }}>
          <input style={{ ...s.input, flex: 1 }} inputMode="decimal" value={m.precio}
            placeholder={m.precioCur === "ARS" ? "ej. 120000" : "ej. 95"}
            onChange={(e) => upd("precio", e.target.value)} />
          {["ARS", "USD"].map((c) => (
            <div key={c} onClick={() => upd("precioCur", c)} style={{ padding: "0 11px", display: "flex",
              alignItems: "center", fontSize: 12.5, cursor: "pointer", borderRadius: 8, marginLeft: 4,
              border: `1px solid ${m.precioCur === c ? GOLD : LINE}`, color: m.precioCur === c ? GOLD : MUT,
              fontFamily: "'Instrument Sans',sans-serif", fontWeight: 600 }}>{c}</div>
          ))}
        </div>
        <div style={s.note}>Ponés el precio y ves qué te deja.</div>
      </div>
    );
  };

  return (
    <div style={s.page}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&family=DM+Sans:wght@400;500&display=swap');
        input::placeholder{color:#4d4d49;}
        input:focus-visible{border-color:${GOLD}!important;box-shadow:0 0 0 3px rgba(201,168,76,.15);}
        *{-webkit-tap-highlight-color:transparent;}
      `}</style>
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        <div style={s.wm}>CADENZ</div>
        <h1 style={s.h1}>Calculadora de precio</h1>
        <div style={s.sub}>Costo y costos por venta → precio, ganancia y margen. Calculá desde un markup, desde el margen que querés, o poné el precio.</div>

        <div style={s.card}>
          <div style={s.row2}>
            <div>
              <label style={s.label}>Tipo de cambio (ARS/USD)</label>
              <input style={s.input} inputMode="decimal" value={m.tipoCambio}
                onChange={(e) => upd("tipoCambio", e.target.value)} />
              <div style={s.note}>Si se mueve el dólar, actualizá acá.</div>
            </div>
            <div>
              <label style={s.label}>Producto (opcional)</label>
              <input style={s.input} value={m.nombre} placeholder="ej. Inerza"
                onChange={(e) => upd("nombre", e.target.value)} />
            </div>
          </div>

          <label style={s.label}>¿Cómo querés fijar el precio?</label>
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <div style={s.pill(m.mode === "markup")} onClick={() => upd("mode", "markup")}>Por markup</div>
            <div style={s.pill(m.mode === "margen")} onClick={() => upd("mode", "margen")}>Por margen</div>
            <div style={s.pill(m.mode === "manual")} onClick={() => upd("mode", "manual")}>Manual</div>
          </div>
          <div style={s.row2}>
            <Field label="Costo landed por unidad (USD)" value={m.costoUSD}
              onChange={(e) => upd("costoUSD", e.target.value)} prefix="$" placeholder="ej. 24"
              note="FOB + flete + IVA aduana, por unidad." />
            {modeInput()}
          </div>

          <div style={{ ...s.title, marginTop: 4 }}>Costos por venta</div>
          <div style={s.row2}>
            <Field label="Comisión de pago (%)" value={m.comisionPct} onChange={(e) => upd("comisionPct", e.target.value)} suffix="%" note="MercadoPago ≈ 4,31%." />
            <Field label="IIBB (%)" value={m.iibbPct} onChange={(e) => upd("iibbPct", e.target.value)} suffix="%" note="Ingresos Brutos s/ venta." />
          </div>
          <div style={s.row2}>
            <Field label="Costo financiero cuotas (%)" value={m.cuotasPct} onChange={(e) => upd("cuotasPct", e.target.value)} suffix="%" note="0 si vendés solo contado." />
            <Field label="Impuestos / IVA s/ venta (%)" value={m.impuestosPct} onChange={(e) => upd("impuestosPct", e.target.value)} suffix="%" note="0 si es pass-through. Contador." />
          </div>
          <div style={s.row2}>
            <Field label="Devoluciones (%)" value={m.devolPct} onChange={(e) => upd("devolPct", e.target.value)} suffix="%" />
            <Field label="Packaging (ARS/unidad)" value={m.packagingARS} onChange={(e) => upd("packagingARS", e.target.value)} prefix="$" />
          </div>
          <div style={s.row2}>
            <Field label="Envío que absorbés (ARS)" value={m.envioARS} onChange={(e) => upd("envioARS", e.target.value)} prefix="$" />
            <Field label="CAC — adquirir cliente (ARS)" value={m.cacARS} onChange={(e) => upd("cacARS", e.target.value)} prefix="$" note="Benchmark 15.000–30.000." />
          </div>
        </div>

        {/* Resultado */}
        <div style={{ ...s.card, background: CARD2, borderColor: "#2c2620" }}>
          {infeasible ? (
            <div style={{ color: RED, fontSize: 14 }}>
              Ese margen no se alcanza: los gastos variables ({pct(p * 100)}) ya se comen más de lo que pedís. Bajá el margen objetivo o los gastos.
            </div>
          ) : (
            <>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "flex-end" }}>
                <div>
                  <div style={{ fontSize: 12.5, color: MUT }}>Precio de venta</div>
                  <div style={{ fontFamily: "'Instrument Sans',sans-serif", fontSize: 36, fontWeight: 600, color: GOLD, lineHeight: 1.1 }}>
                    {precioUSD > 0 ? ars(precioUSD * tc) : "—"}
                  </div>
                  {precioUSD > 0 && <div style={{ fontSize: 12.5, color: MUT }}>{usd(precioUSD)}</div>}
                </div>
                <div>
                  <div style={{ fontSize: 12.5, color: MUT }}>Ganancia por unidad</div>
                  <div style={{ fontFamily: "'Instrument Sans',sans-serif", fontSize: 26, fontWeight: 600, color: ok ? TXT : RED, lineHeight: 1.2 }}>
                    {precioUSD > 0 ? ars(contribUSD * tc) : "—"}
                  </div>
                  {precioUSD > 0 && <div style={{ fontSize: 12, color: MUT }}>{usd(contribUSD)}</div>}
                </div>
              </div>

              <div style={{ display: "flex", gap: 20, marginTop: 14, flexWrap: "wrap" }}>
                <div>
                  <span style={{ fontSize: 12.5, color: MUT }}>Margen neto </span>
                  <span style={{ color: health.c, fontWeight: 600, fontSize: 15 }}>{precioUSD > 0 ? pct(margen) : "—"}</span>
                  <span style={{ fontSize: 11.5, color: health.c, marginLeft: 8 }}>{health.t}</span>
                </div>
                <div>
                  <span style={{ fontSize: 12.5, color: MUT }}>Markup s/ costo </span>
                  <span style={{ color: TXT, fontWeight: 600, fontSize: 15 }}>{C > 0 ? pct(markupImpl) : "—"}</span>
                </div>
              </div>

              <div style={{ marginTop: 16, borderTop: `1px solid ${LINE}`, paddingTop: 12 }}>
                {lines.map((b, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13,
                    padding: "4px 0", color: b.strong ? TXT : MUT, fontWeight: b.strong ? 600 : 400 }}>
                    <span>{b.l}</span>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>{b.sign} {ars(b.v * tc)}</span>
                  </div>
                ))}
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, padding: "8px 0 0",
                  borderTop: `1px solid ${LINE}`, marginTop: 6, color: GOLD, fontWeight: 600 }}>
                  <span>Te queda</span>
                  <span style={{ fontVariantNumeric: "tabular-nums" }}>{ars(contribUSD * tc)} · {usd(contribUSD)}</span>
                </div>
              </div>
            </>
          )}
        </div>

        <div style={{ fontSize: 11.5, color: "#5f5f5b", lineHeight: 1.5 }}>
          La ganancia por unidad es lo que deja cada venta tras sus costos propios (los costos fijos mensuales los cubrís con el volumen, aparte). El margen se mide vs ideal 20% / piso 12%. Se guarda solo.
        </div>
      </div>
    </div>
  );
}

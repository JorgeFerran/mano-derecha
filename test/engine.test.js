import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildAll, getAssumptions, iedmtRate, planFuel } from '../public/js/engine/plan.js';
import { parseDate, addDays, todayDate } from '../public/js/engine/dates.js';
import { MODELS } from '../public/js/data/models.js';
import { SPAIN, UKC, DEC } from '../public/js/data/places.js';

const date = addDays(todayDate(), 45);
const inp = (o) => ({ country: 'uk', modelId: 'mx5', variantId: 'nc', year: 2015, price: 6000, co2: 187, city: 'madrid', pick: 'london',
  people: 1, drivers: 1, priority: 'balanced', how: 'auto', pace: 'auto', channel: 'auto', date, ...o });

test('hay al menos 30 modelos con ids únicos y datos completos', () => {
  assert.ok(MODELS.length >= 30, `solo hay ${MODELS.length}`);
  assert.equal(new Set(MODELS.map((m) => m.id)).size, MODELS.length);
  for (const m of MODELS) {
    assert.ok(m.variants.length, m.id);
    assert.ok([1, 2, 3].includes(m.rust), m.id);
    for (const v of m.variants) {
      assert.ok(v.y[0] <= v.y[1], m.id + v.id);
      assert.ok(Number.isFinite(v.co2), m.id + v.id);
      assert.ok(v.issues.length >= 2, m.id + v.id);
      if (v.fuel === 'ev') assert.ok(v.kwh > 0 && v.battery > 0, m.id + v.id);
    }
  }
});

test('todos los modelos, países y ciudades dan totales finitos', () => {
  const A = getAssumptions({});
  for (const m of MODELS) for (const v of m.variants) for (const co of ['uk', 'de']) {
    const R = buildAll(inp({ country: co, modelId: m.id, variantId: v.id, co2: v.co2, pick: co === 'uk' ? 'glasgow' : 'berlin', city: 'cadiz' }), A, todayDate());
    for (const k of R.order) assert.ok(Number.isFinite(R.plans[k].total) && R.plans[k].total > 6000, `${m.id}/${v.id}/${co}/${k}`);
  }
  for (const city of Object.keys(SPAIN)) for (const pick of Object.keys(UKC)) buildAll(inp({ city, pick }), A, todayDate());
  for (const city of Object.keys(SPAIN)) for (const pick of Object.keys(DEC)) buildAll(inp({ city, pick, country: 'de' }), A, todayDate());
});

test('tramos del impuesto de matriculación', () => {
  assert.equal(iedmtRate(0), 0);
  assert.equal(iedmtRate(120), 0);
  assert.equal(iedmtRate(121), 0.0475);
  assert.equal(iedmtRate(160), 0.0975);
  assert.equal(iedmtRate(200), 0.1475);
});

test('Reino Unido: arancel e IVA; Alemania: sin ellos', () => {
  const A = getAssumptions({ fx: 1.2 });
  const uk = buildAll(inp({}), A, todayDate()).plans.carrier.tax;
  assert.equal(Math.round(uk.priceEUR), 7200);
  assert.ok(uk.duty > 0 && uk.iva > 0);
  const ukOrigin = buildAll(inp({ originProof: true }), A, todayDate()).plans.carrier.tax;
  assert.equal(ukOrigin.duty, 0);
  const de = buildAll(inp({ country: 'de', pick: 'munich', price: 8000 }), A, todayDate()).plans.carrier.tax;
  assert.equal(de.duty, 0); assert.equal(de.iva, 0);
});

test('eléctrico: energía en kWh y sin impuesto de matriculación', () => {
  const R = buildAll(inp({ modelId: 'model3', variantId: 'm3lr', co2: 0, year: 2022, price: 22000 }), getAssumptions({}), todayDate());
  assert.equal(R.type, 'ev');
  assert.equal(R.plans.onenight.tax.iedmt, 0);
  assert.ok(R.plans.onenight.fuel.total > 50 && R.plans.onenight.fuel.total < 600);
  assert.ok(R.plans.onenight.lines.some((l) => /Electricidad/.test(l[0])));
});

test('aviso de comunidad que sube el impuesto y del Leaf', () => {
  const A = getAssumptions({});
  const bcn = buildAll(inp({ city: 'barcelona' }), A, todayDate());
  assert.ok(bcn.warns.some((w) => /comunidad/.test(w[1])));
  const leaf = buildAll(inp({ modelId: 'leaf', variantId: 'leaf40', co2: 0 }), A, todayDate());
  assert.ok(leaf.warns.some((w) => /CHAdeMO/.test(w[1])));
});

test('el plan de repostaje compra donde es más barato', () => {
  const r = planFuel([{ key: 'uk', km: 200, price: 1.8 }, { key: 'fr', km: 900, price: 2.0 }, { key: 'es', km: 500, price: 1.5 }], 8, 50);
  assert.ok(r.rows[0].fill, 'llena en UK, más barato que Francia');
  assert.ok(!r.rows[1].fill, 'en Francia solo lo justo');
  assert.ok(r.saving >= 0);
  assert.ok(parseDate('2027-01-01') instanceof Date);
});

import { readFileSync, writeFileSync } from 'node:fs';
const [,, pkg, out] = process.argv;
const data = JSON.parse(readFileSync(pkg + '/data/simple-icons.json', 'utf8'));
const list = Array.isArray(data) ? data : data.icons;
const MAP = { Audi: 'audi', BMW: 'bmw', 'CUPRA / SEAT': 'seat', Ford: 'ford', Honda: 'honda', Hyundai: 'hyundai', MINI: 'mini', Mazda: 'mazda', Mitsubishi: 'mitsubishi', Nissan: 'nissan', Porsche: 'porsche', Subaru: 'subaru', Tesla: 'tesla', Toyota: 'toyota', Volkswagen: 'volkswagen', Volvo: 'volvo', 'Škoda': 'skoda' };
const out_ = {};
for (const [make, slug] of Object.entries(MAP)) {
  const svg = readFileSync(`${pkg}/icons/${slug}.svg`, 'utf8');
  const d = svg.match(/ d="([^"]+)"/)[1];
  const meta = list.find((x) => x.slug === slug) || list.find((x) => x.title.toLowerCase() === slug);
  out_[make] = { hex: '#' + meta.hex, d };
}
const MONO = { 'Mercedes-Benz': ['MB', '#4a4f55'], Jaguar: ['J', '#1f3d2b'], 'Land Rover': ['LR', '#005a2b'], Lotus: ['L', '#0b6b3a'] };
for (const [make, [txt, hex]] of Object.entries(MONO)) out_[make] = { hex, mono: txt };
const body = `/**
 * Logos de marca (generado con scripts de desarrollo a partir de Simple Icons, CC0).
 * Los logotipos son marcas registradas de sus dueños; se usan solo para identificar
 * la marca del coche. Las marcas sin logo en Simple Icons llevan un monograma.
 */
export const BRANDS = ${JSON.stringify(out_, null, 0).replace(/\},"/g, '},\n  "').replace(/^\{/, '{\n  ').replace(/\}$/, '\n}')};
`;
writeFileSync(out, body);
console.log(Object.keys(out_).length, 'marcas');

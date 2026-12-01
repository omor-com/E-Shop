-- E-Shop Initial Catalog Seed Data
-- Safe to re-run (idempotent via ON CONFLICT DO NOTHING).

INSERT INTO products (
  id, slug, name, category, price_cents, stock, image_url,
  short_spec, description, dimensions, materials, variants, featured
) VALUES
  (
    'prod_studio_speaker',
    'monolith-nearfield-monitor',
    'Monolith Nearfield Monitor',
    'Audio',
    42000,
    18,
    '/src/assets/images/product_studio_speaker_1796091595839.jpg',
    '45W Class-D · CNC Aluminum',
    'Precision desktop reference monitor milled from bead-blasted 6061 aluminum with a tactile solid-steel rotary attenuator and low-resonance acoustic chamber.',
    '142 x 210 x 165 mm',
    'Anodized 6061 Aluminum, Brushed Steel',
    '["Obsidian Black", "Raw Silver"]'::jsonb,
    TRUE
  ),
  (
    'prod_architect_lamp',
    'cantilever-brass-task-lamp',
    'Cantilever Task Lamp',
    'Lighting',
    28500,
    24,
    '/src/assets/images/product_architect_lamp_1796091597735.jpg',
    '2700K High-CRI · Brass Pivot',
    'Dual-arm cantilevered studio luminaire featuring friction-calibrated solid brass knuckles, weighted steel base, and glare-free 97 CRI warm LED optics.',
    '540 x 480 x 180 mm',
    'Powder-Coated Steel, Unlacquered Brass',
    '["Matte Black / Brass", "Chalk / Brass"]'::jsonb,
    TRUE
  ),
  (
    'prod_mechanical_keyboard',
    'tactile-65-chassis',
    'Tactile 65 CNC Chassis',
    'Audio',
    31000,
    14,
    '/src/assets/images/product_mechanical_keyboard_1796091596994.jpg',
    'Gasket Mount · USB-C QMK',
    '65% mechanical input instrument machined from a solid aluminum billet with brass dampening weight, hot-swap PCB, and double-shot PBT keycaps.',
    '318 x 114 x 28 mm',
    'CNC Aluminum, PBT Keycaps, Brass Weight',
    '["Silver / Cobalt", "Graphite / Slate"]'::jsonb,
    TRUE
  ),
  (
    'prod_ceramic_carafe',
    'stoneware-pour-over-set',
    'Stoneware Pour-Over Set',
    'Objects',
    9800,
    36,
    '/src/assets/images/product_ceramic_carafe_1796091598362.jpg',
    '600ml · Kiln-Fired Slate',
    'Two-piece ribbed ceramic dripper and thermal server paired with a turned American walnut heat collar for clean daily extraction.',
    '125 x 205 mm (600ml)',
    'Matte Stoneware, Oiled Walnut',
    '["Slate Gray", "Bone White"]'::jsonb,
    FALSE
  ),
  (
    'prod_analog_clock',
    'bauhaus-steel-chronometer',
    'Steel Desk Chronometer',
    'Objects',
    16500,
    22,
    '/src/assets/images/product_analog_clock_1796091598104.jpg',
    'Sweep Quartz · Mineral Glass',
    'Silent-sweep desk timepiece housed in a brushed stainless steel bezel with crisp typographic indices and a cobalt sweep second hand.',
    '110 x 110 x 48 mm',
    'Brushed 316L Steel, Mineral Crystal',
    '["Brushed Steel", "Matte Black"]'::jsonb,
    FALSE
  ),
  (
    'prod_leather_folio',
    'architect-leather-folio',
    'Architect Leather Folio',
    'Objects',
    14500,
    29,
    '/src/assets/images/product_leather_folio_1796091597760.jpg',
    'A5 Grid · Machined Pen Loop',
    'Structured vegetable-tanned full-grain folio stitched with waxed linen thread, complete with an anodized aluminum clasp and replaceable A5 dot-grid insert.',
    '175 x 232 x 22 mm',
    'Vegetable-Tanned Leather, Anodized Alloy',
    '["Charcoal", "Espresso"]'::jsonb,
    FALSE
  )
ON CONFLICT (id) DO NOTHING;

-- E-Shop Initial Catalog Seed Data (Bangladeshi Marketplace Edition)
-- Safe to re-run (idempotent via ON CONFLICT DO NOTHING).

INSERT INTO products (
  id, slug, name, brand_or_author, category, price_cents, stock, image_url,
  short_spec, description, dimensions, materials, variants, featured
) VALUES
  (
    'prod_bangla_classics',
    'bangla-sahitya-heritage-box-set',
    'Bangla Sahitya Heritage Box Set (5 Vol.)',
    'Collector Edition · Hardcover',
    'Books',
    145000,
    42,
    '/src/assets/images/bd_books_boxset_1796092546258.jpg',
    '5 Hardcover Volumes · Archival Slipcase',
    'Five enduring Bengali literary classics bound in cloth-textured hardcover with gold-foil spine lettering and acid-free 90gsm cream paper inside a rigid slipcase.',
    '225 x 155 x 135 mm',
    'Linen Hardcover, 90gsm Cream Paper',
    '["Collector Slipcase", "Gift Wrapped Edition"]'::jsonb,
    TRUE
  ),
  (
    'prod_anc_earbuds',
    'auralis-pro-anc-earbuds',
    'Auralis Pro ANC Wireless Earbuds',
    'Auralis Audio · Official Warranty',
    'Electronics',
    349000,
    28,
    '/src/assets/images/bd_anc_earbuds_1796092546217.jpg',
    '42dB Hybrid ANC · 36h USB-C Battery',
    'Low-latency Bluetooth 5.3 active noise-cancelling earbuds tuned for crisp vocal clarity during Dhaka commutes, paired with a matte anodized charging case.',
    '62 x 46 x 26 mm',
    'Matte Polycarbonate, Silicone Tips',
    '["Graphite Black", "Stone Gray"]'::jsonb,
    TRUE
  ),
  (
    'prod_jamdani_panjabi',
    'sonargaon-handloom-jamdani-panjabi',
    'Sonargaon Handloom Jamdani Panjabi',
    'Karigor Loom · Handwoven',
    'Fashion',
    285000,
    19,
    '/src/assets/images/bd_jamdani_panjabi_1796092547494.jpg',
    '100% Combed Cotton · Geometric Jamdani',
    'Breathable 80-count handloom cotton panjabi featuring tonal Jamdani geometric motifs along the placket and mandarin collar, tailored for tropical comfort.',
    'Sizes M / L / XL',
    'Handloom Combed Cotton, Shell Buttons',
    '["Size M", "Size L", "Size XL"]'::jsonb,
    TRUE
  ),
  (
    'prod_gan_charger',
    'voltcore-65w-gan-fast-charger',
    'VoltCore 65W GaN 3-Port Charger',
    'VoltCore Tech · 18-Month Warranty',
    'Electronics',
    189000,
    35,
    '/src/assets/images/bd_gan_charger_1796092547160.jpg',
    'Dual USB-C PD 3.0 · Braided 2m Cable',
    'Ultra-compact Gallium Nitride laptop and smartphone fast charger with surge protection for unstable grids and a 100W braided USB-C cable included.',
    '54 x 52 x 30 mm',
    'Flame-Retardant PC, Braided Nylon Cable',
    '["UK/BD 3-Pin Plug", "US 2-Pin Plug"]'::jsonb,
    FALSE
  ),
  (
    'prod_nakshi_throw',
    'rajshahi-nakshi-kantha-throw',
    'Rajshahi Hand-Stitched Nakshi Throw',
    'Gramin Craft · Artisan Guild',
    'Home & Living',
    220000,
    16,
    '/src/assets/images/bd_nakshi_throw_1796092547585.jpg',
    '100% Organic Cotton · Hand Embroidered',
    'Multi-layered breathable cotton throw hand-stitched by Rajshahi craftspeople in warm terracotta geometric running stitches with knotted fringe.',
    '150 x 220 cm',
    '100% Hand-Spun Cotton',
    '["Terracotta & Cream", "Indigo & Cream"]'::jsonb,
    FALSE
  ),
  (
    'prod_tech_playbook',
    'the-startup-engineering-playbook',
    'The Startup & Technology Playbook',
    'David Chen · International Edition',
    'Books',
    98000,
    54,
    '/src/assets/images/bd_tech_playbook_1796092547736.jpg',
    'Hardcover · 412 Pages · English',
    'Practical manual covering software architecture, unit economics, product distribution, and scaling engineering teams from zero to regional market leadership.',
    '235 x 160 x 32 mm',
    'Navy Cloth Hardcover, Matte Offset',
    '["Hardcover", "Paperback"]'::jsonb,
    FALSE
  )
ON CONFLICT (id) DO NOTHING;

-- NextGen Cricket Academy — Default shop products
-- Run AFTER docs/shop-schema.sql
-- Safe to re-run (uses ON CONFLICT DO NOTHING via unique name check)

insert into shop_products (name, description, price_inr, category, in_stock, active, sort_order)
values
  (
    'Cricket Bat — Kashmir Willow',
    'Full-size Kashmir willow bat suitable for practice and club matches. Good for beginners and intermediate players.',
    1800, 'Bat', true, true, 10
  ),
  (
    'Cricket Bat — English Willow',
    'English willow bat for serious club and competitive play. Light pick-up, great stroke play.',
    4500, 'Bat', true, true, 20
  ),
  (
    'Leather Cricket Ball',
    'Red leather cricket ball for net practice and matches. Durable seam, standard weight.',
    350, 'Ball', true, true, 30
  ),
  (
    'Tennis Cricket Ball',
    'Heavy tennis ball ideal for batting practice, street cricket and beginners.',
    80, 'Ball', true, true, 40
  ),
  (
    'Batting Gloves',
    'Foam-padded batting gloves for comfortable grip and protection. Available in sizes S, M, L.',
    650, 'Protection', true, true, 50
  ),
  (
    'Batting Pads',
    'Lightweight batting pads with multi-layer foam. Suitable for all formats.',
    900, 'Protection', true, true, 60
  ),
  (
    'Batting Helmet',
    'Cricket helmet with steel grille and foam lining. Adjustable chin strap.',
    1200, 'Protection', true, true, 70
  ),
  (
    'Kit Bag',
    'Large-capacity cricket kit bag with bat compartment and multiple pockets.',
    1100, 'Accessories', true, true, 80
  ),
  (
    'Batting Grip',
    'Replacement bat grip. Easy to fit, non-slip rubber.',
    60, 'Accessories', true, true, 90
  ),
  (
    'Thigh Guard',
    'Foam thigh guard for batting protection. Lightweight and adjustable.',
    400, 'Protection', true, true, 100
  );

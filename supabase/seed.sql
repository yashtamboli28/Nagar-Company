-- Seed approved commercial, heavy, agricultural & industrial categories ONLY
insert into public.categories (name, slug, description, sort_order, is_active) values
  ('Truck Wheel Rims', 'truck-wheel-rims', 'Heavy-duty steel tube-type and tubeless wheel rims for long-haul freight, tippers, and multi-axle commercial trucks.', 1, true),
  ('Bus Wheel Rims', 'bus-wheel-rims', 'Precision-balanced wheel rims for city transit buses and intercity coaches.', 2, true),
  ('LCV Wheel Rims', 'lcv-wheel-rims', 'Durable wheel rims for light commercial vehicles, mini-trucks, and pickup cargo platforms.', 3, true),
  ('Trailer Wheel Rims', 'trailer-wheel-rims', 'High-load commercial trailer and semi-trailer wheel rims for container, tanker, and flatbed haulage.', 4, true),
  ('Tractor & Agricultural Wheel Rims', 'tractor-agricultural-wheel-rims', 'Reinforced deep-dish front and rear rims for tractors, trolleys, and farm implements.', 5, true),
  ('Industrial Wheel Rims', 'industrial-wheel-rims', 'Heavy-section split and multi-piece rims for forklifts, loaders, cranes, and material handling equipment.', 6, true)
on conflict (slug) do nothing;

insert into public.business_settings (id, company_name, tagline, phone, whatsapp, email)
values (1, 'NAGAR & COMPANY', 'STRONGER • SAFER • LONGER', '+91 8302666504', '918302666504', 'sales@nagarcompany.in')
on conflict (id) do nothing;

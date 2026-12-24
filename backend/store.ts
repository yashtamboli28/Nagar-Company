import fs from 'fs';
import path from 'path';
import type {
  Address,
  AdminDashboardData,
  BusinessSettings,
  CartItem,
  Category,
  ContactEnquiry,
  InventoryTransaction,
  NotificationLog,
  Order,
  OrderItem,
  OrderStatus,
  Payment,
  PaymentMethod,
  PaymentStatus,
  Product,
  Profile,
  Refund,
  ShippingAddressSnapshot,
} from '../src/shared/types.ts';
import { generateId, hashPassword, slugify } from './security.ts';

interface StoredProfile extends Profile {
  password_hash: string;
}

interface StoredAdminUser {
  id: string;
  full_name: string;
  email: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

interface StoredCart {
  id: string;
  user_id: string;
  updated_at: string;
}

interface StoredCartItem {
  id: string;
  cart_id: string;
  user_id: string;
  product_id: string;
  quantity: number;
  created_at: string;
  updated_at: string;
}

interface DatabaseSchema {
  profiles: StoredProfile[];
  admin_users: StoredAdminUser[];
  addresses: Address[];
  categories: Category[];
  products: Product[];
  carts: StoredCart[];
  cart_items: StoredCartItem[];
  orders: Order[];
  payments: Payment[];
  refunds: Refund[];
  notifications: NotificationLog[];
  contact_enquiries: ContactEnquiry[];
  inventory_transactions: InventoryTransaction[];
  business_settings: BusinessSettings;
  processed_webhooks: string[];
  order_sequence: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'nagar_db.json');

function buildInitialSeed(): DatabaseSchema {
  const now = new Date();
  const iso = (daysAgo: number) => {
    const d = new Date(now.getTime() - daysAgo * 86400000);
    return d.toISOString();
  };

  const categories: Category[] = [
    {
      id: 'cat_truck',
      name: 'Truck Wheel Rims',
      slug: 'truck-wheel-rims',
      description: 'Heavy-duty steel tube-type and tubeless wheel rims engineered for long-haul freight, tippers, and multi-axle commercial trucks.',
      image_url: '/assets/brand/rim-truck.png',
      sort_order: 1,
      is_active: true,
      created_at: iso(180),
      updated_at: iso(5),
    },
    {
      id: 'cat_bus',
      name: 'Bus Wheel Rims',
      slug: 'bus-wheel-rims',
      description: 'Precision-balanced wheel rims designed for city transit buses, luxury intercity coaches, and passenger carrier chassis.',
      image_url: '/assets/brand/rim-bus.png',
      sort_order: 2,
      is_active: true,
      created_at: iso(180),
      updated_at: iso(5),
    },
    {
      id: 'cat_lcv',
      name: 'LCV Wheel Rims',
      slug: 'lcv-wheel-rims',
      description: 'Durable wheel rims manufactured for light commercial vehicles, mini-trucks, delivery vans, and pickup cargo platforms.',
      image_url: '/assets/brand/rim-lcv.png',
      sort_order: 3,
      is_active: true,
      created_at: iso(180),
      updated_at: iso(5),
    },
    {
      id: 'cat_trailer',
      name: 'Trailer Wheel Rims',
      slug: 'trailer-wheel-rims',
      description: 'High-load commercial trailer and semi-trailer wheel rims constructed for flatbed, tanker, container, and skeleton haulage.',
      image_url: '/assets/brand/rim-truck.png',
      sort_order: 4,
      is_active: true,
      created_at: iso(180),
      updated_at: iso(5),
    },
    {
      id: 'cat_agri',
      name: 'Tractor & Agricultural Wheel Rims',
      slug: 'tractor-agricultural-wheel-rims',
      description: 'Reinforced deep-dish front and rear wheel rims built for agricultural tractors, trolleys, harvesters, and field implements.',
      image_url: '/assets/brand/rim-agri.png',
      sort_order: 5,
      is_active: true,
      created_at: iso(180),
      updated_at: iso(5),
    },
    {
      id: 'cat_industrial',
      name: 'Industrial Wheel Rims',
      slug: 'industrial-wheel-rims',
      description: 'Heavy-section split and multi-piece rims for forklifts, loaders, cranes, port trailers, and off-highway material handling equipment.',
      image_url: '/assets/brand/rim-industrial.png',
      sort_order: 6,
      is_active: true,
      created_at: iso(180),
      updated_at: iso(5),
    },
  ];

  const makeProduct = (
    data: Omit<Product, 'slug' | 'images' | 'created_at' | 'updated_at' | 'category_name'> & {
      daysAgo: number;
    }
  ): Product => {
    const { daysAgo, ...rest } = data;
    return {
      ...rest,
      slug: slugify(rest.name),
      images: [
        {
          id: `img_${rest.id}_1`,
          product_id: rest.id,
          image_url: rest.image_url,
          alt_text: `${rest.name} front view`,
          sort_order: 1,
        },
      ],
      created_at: iso(daysAgo),
      updated_at: iso(Math.min(daysAgo, 3)),
    };
  };

  const products: Product[] = [
    makeProduct({
      id: 'prod_trk_225_825',
      name: '22.5 x 8.25 Heavy-Duty Truck Tubeless Rim',
      sku: 'NC-TRK-225825',
      description: 'Full-section commercial steel tubeless wheel rim engineered with precision butt-welded barrel construction and anti-corrosion cathodic prime coat. Supplied for highway haulage and multi-axle rigid trucks.',
      category_id: 'cat_truck',
      price: 5450,
      stock_quantity: 48,
      low_stock_threshold: 10,
      material: 'High-Tensile Steel (ST52 Grade)',
      finish: 'Electro-Coated Silver Metallic',
      rim_diameter: '22.5"',
      rim_width: '8.25"',
      bolt_pattern: '10 x 335 mm PCD',
      offset: '165 mm',
      centre_bore: '281 mm',
      load_capacity: '3,550 kg',
      weight_kg: '41.5 kg',
      vehicle_application: 'Heavy Commercial Truck (HCV)',
      compatibility: 'Compatible with 295/80R22.5 and 11R22.5 tubeless commercial tyres.',
      specifications: {
        'Rim Type': 'Drop Centre Tubeless',
        'Number of Bolt Holes': '10 Stud',
        'Disc Thickness': '14 mm',
        'Valve Hole': '15.8 mm',
        'Coating': 'CED Primer + Metallic Powder Coat',
        'Application': 'Steer / Drive / Trailer Axle',
      },
      image_url: '/assets/brand/rim-truck.png',
      is_featured: true,
      is_active: true,
      daysAgo: 120,
    }),
    makeProduct({
      id: 'prod_trk_200_750',
      name: '20 x 7.50 Heavy Truck Multi-Piece Rim',
      sku: 'NC-TRK-20750',
      description: 'Three-piece tube-type commercial truck wheel rim engineered for rugged regional cargo routes, mining tippers, and heavy axle loads requiring reliable lock-ring retention.',
      category_id: 'cat_truck',
      price: 4950,
      stock_quantity: 32,
      low_stock_threshold: 8,
      material: 'Forged Disc & Rolled Steel Rim',
      finish: 'Industrial Metallic Grey',
      rim_diameter: '20"',
      rim_width: '7.50"',
      bolt_pattern: '10 x 335 mm PCD',
      offset: '160 mm',
      centre_bore: '281 mm',
      load_capacity: '3,250 kg',
      weight_kg: '44.0 kg',
      vehicle_application: 'Heavy Commercial Truck / Tipper',
      compatibility: 'Compatible with 10.00-20 and 11.00-20 tube-type truck tyres.',
      specifications: {
        'Rim Type': 'Multi-Piece Tube Type',
        'Number of Bolt Holes': '10 Stud',
        'Lock Ring': 'Supplied with Matched Side & Lock Ring',
        'Disc Thickness': '13.5 mm',
        'Coating': 'Anti-Rust Industrial Primer',
      },
      image_url: '/assets/brand/rim-truck.png',
      is_featured: true,
      is_active: true,
      daysAgo: 110,
    }),
    makeProduct({
      id: 'prod_bus_225_750',
      name: '22.5 x 7.50 Commercial Bus & Coach Rim',
      sku: 'NC-BUS-225750',
      description: 'Dynamic-balanced ventilation-hole bus wheel rim engineered to dissipate brake heat effectively during continuous intercity highway and stop-go urban transit operations.',
      category_id: 'cat_bus',
      price: 5150,
      stock_quantity: 28,
      low_stock_threshold: 8,
      material: 'High-Tensile Structural Steel',
      finish: 'Bright Silver Metallic Coat',
      rim_diameter: '22.5"',
      rim_width: '7.50"',
      bolt_pattern: '10 x 335 mm PCD',
      offset: '158 mm',
      centre_bore: '281 mm',
      load_capacity: '3,150 kg',
      weight_kg: '37.8 kg',
      vehicle_application: 'Transit Bus & Intercity Coach',
      compatibility: 'Suitable for 295/80R22.5 and 10R22.5 bus radial tyres.',
      specifications: {
        'Rim Type': 'Tubeless Ventilated Disc',
        'Number of Bolt Holes': '10 Stud',
        'Cooling Vents': '8 Precision-Stamped Ventilation Holes',
        'Disc Thickness': '12.5 mm',
        'Runout Inspection': 'Radial & Lateral Checked',
      },
      image_url: '/assets/brand/rim-bus.png',
      is_featured: true,
      is_active: true,
      daysAgo: 100,
    }),
    makeProduct({
      id: 'prod_bus_195_675',
      name: '19.5 x 6.75 Midi-Bus Commercial Wheel Rim',
      sku: 'NC-BUS-195675',
      description: 'Lightweight yet rigid steel disc wheel built for staff buses, school buses, and medium-capacity regional passenger coaches.',
      category_id: 'cat_bus',
      price: 3850,
      stock_quantity: 22,
      low_stock_threshold: 6,
      material: 'Rolled Carbon Steel',
      finish: 'Epoxy Silver Finish',
      rim_diameter: '19.5"',
      rim_width: '6.75"',
      bolt_pattern: '8 x 275 mm PCD',
      offset: '142 mm',
      centre_bore: '221 mm',
      load_capacity: '2,240 kg',
      weight_kg: '27.4 kg',
      vehicle_application: 'Midi-Bus / School & Staff Carrier',
      compatibility: 'Compatible with 245/70R19.5 and 265/70R19.5 commercial bus tyres.',
      specifications: {
        'Rim Type': 'Drop Centre Tubeless',
        'Number of Bolt Holes': '8 Stud',
        'Disc Thickness': '10 mm',
        'Finish Process': 'Shot Blasted + Epoxy Coat',
      },
      image_url: '/assets/brand/rim-bus.png',
      is_featured: false,
      is_active: true,
      daysAgo: 90,
    }),
    makeProduct({
      id: 'prod_lcv_160_550',
      name: '16 x 5.50 LCV Steel Cargo Wheel Rim',
      sku: 'NC-LCV-16550',
      description: 'Reinforced light commercial vehicle wheel rim built for daily urban freight delivery, pickup trucks, and small cargo carriers.',
      category_id: 'cat_lcv',
      price: 2150,
      stock_quantity: 64,
      low_stock_threshold: 12,
      material: 'Automotive Grade Steel',
      finish: 'Silver Powder Coat',
      rim_diameter: '16"',
      rim_width: '5.50"',
      bolt_pattern: '6 x 205 mm PCD',
      offset: '115 mm',
      centre_bore: '161 mm',
      load_capacity: '1,450 kg',
      weight_kg: '16.2 kg',
      vehicle_application: 'Light Commercial Vehicle (LCV)',
      compatibility: 'Compatible with 7.00-16, 7.50-16, and 215/75R16C commercial tyres.',
      specifications: {
        'Rim Type': 'Single-Piece Steel Disc',
        'Number of Bolt Holes': '6 Stud',
        'Disc Thickness': '8.5 mm',
        'Coating': 'Zinc Phosphate + Silver Powder Coat',
      },
      image_url: '/assets/brand/rim-lcv.png',
      is_featured: true,
      is_active: true,
      daysAgo: 85,
    }),
    makeProduct({
      id: 'prod_lcv_175_600',
      name: '17.5 x 6.00 Medium Cargo LCV Tubeless Rim',
      sku: 'NC-LCV-175600',
      description: 'Tubeless steel wheel rim for 4-to-7 tonne light and intermediate commercial trucks delivering strong fatigue resistance and accurate hub centering.',
      category_id: 'cat_lcv',
      price: 2950,
      stock_quantity: 40,
      low_stock_threshold: 10,
      material: 'High-Tensile Steel',
      finish: 'Electro-Coated Silver',
      rim_diameter: '17.5"',
      rim_width: '6.00"',
      bolt_pattern: '6 x 222.25 mm PCD',
      offset: '128 mm',
      centre_bore: '164 mm',
      load_capacity: '1,950 kg',
      weight_kg: '21.8 kg',
      vehicle_application: 'Light / Intermediate Commercial Truck',
      compatibility: 'Compatible with 215/75R17.5 and 235/75R17.5 radial tyres.',
      specifications: {
        'Rim Type': 'Drop Centre Tubeless',
        'Number of Bolt Holes': '6 Stud',
        'Disc Thickness': '9.5 mm',
        'Centering': 'Hub Centric',
      },
      image_url: '/assets/brand/rim-lcv.png',
      is_featured: false,
      is_active: true,
      daysAgo: 78,
    }),
    makeProduct({
      id: 'prod_trl_225_900',
      name: '22.5 x 9.00 Wide-Base Trailer Wheel Rim',
      sku: 'NC-TRL-225900',
      description: 'Extra-wide heavy trailer wheel rim manufactured for container flatbed, tanker, and long-haul skeleton trailers carrying maximum gross combination weight.',
      category_id: 'cat_trailer',
      price: 6250,
      stock_quantity: 18,
      low_stock_threshold: 6,
      material: 'Heavy-Gauge Alloyed Steel',
      finish: 'Industrial Metallic Silver',
      rim_diameter: '22.5"',
      rim_width: '9.00"',
      bolt_pattern: '10 x 335 mm PCD',
      offset: '172 mm',
      centre_bore: '281 mm',
      load_capacity: '4,125 kg',
      weight_kg: '46.5 kg',
      vehicle_application: 'Semi-Trailer / Container Flatbed',
      compatibility: 'Compatible with 315/80R22.5 and 295/80R22.5 trailer axle tyres.',
      specifications: {
        'Rim Type': 'Heavy Tubeless Wide Base',
        'Number of Bolt Holes': '10 Stud',
        'Disc Thickness': '15 mm',
        'Weld Type': 'Submerged Arc Butt-Weld',
      },
      image_url: '/assets/brand/rim-truck.png',
      is_featured: false,
      is_active: true,
      daysAgo: 70,
    }),
    makeProduct({
      id: 'prod_trl_200_800',
      name: '20 x 8.00 Heavy-Haul Trailer Axle Rim',
      sku: 'NC-TRL-20800',
      description: 'Heavy-duty steel trailer wheel built to absorb repeated shock loads across industrial corridors, ports, and quarry access roads.',
      category_id: 'cat_trailer',
      price: 5400,
      stock_quantity: 5,
      low_stock_threshold: 8,
      material: 'Structural High-Tensile Steel',
      finish: 'Cathodic Grey Primer',
      rim_diameter: '20"',
      rim_width: '8.00"',
      bolt_pattern: '10 x 335 mm PCD',
      offset: '165 mm',
      centre_bore: '281 mm',
      load_capacity: '3,650 kg',
      weight_kg: '47.2 kg',
      vehicle_application: 'Heavy Trailer & Low-Bed Carrier',
      compatibility: 'Compatible with 11.00-20 and 12.00-20 heavy commercial trailer tyres.',
      specifications: {
        'Rim Type': 'Multi-Piece Tube Type',
        'Number of Bolt Holes': '10 Stud',
        'Disc Thickness': '14.5 mm',
        'Application': 'Multi-Axle Heavy Haulage',
      },
      image_url: '/assets/brand/rim-truck.png',
      is_featured: false,
      is_active: true,
      daysAgo: 62,
    }),
    makeProduct({
      id: 'prod_agr_280_100',
      name: 'W10 x 28 Rear Agricultural Tractor Rim',
      sku: 'NC-AGR-2810W',
      description: 'Thick-gauge rear tractor wheel rim featuring reinforced mounting lugs and weather-sealed finish for mud, field moisture, and heavy farm implements.',
      category_id: 'cat_agri',
      price: 6850,
      stock_quantity: 26,
      low_stock_threshold: 6,
      material: 'Heavy-Section Rolled Steel',
      finish: 'Protective Metallic Silver',
      rim_diameter: '28"',
      rim_width: '10.00"',
      bolt_pattern: '6 x 205 mm / 8 Lug Ring',
      offset: 'Adjustable Track',
      centre_bore: '152 mm',
      load_capacity: '2,800 kg',
      weight_kg: '52.0 kg',
      vehicle_application: 'Agricultural Tractor (Rear Axle)',
      compatibility: 'Compatible with 12.4-28 and 13.6-28 rear tractor drive tyres.',
      specifications: {
        'Rim Type': 'W-Profile Deep Well Rear Rim',
        'Track Adjustment': 'Multi-Position Heavy Lugs',
        'Rim Thickness': '6.5 mm Rolled Barrel',
        'Corrosion Shield': 'Triple-Stage Field Paint Coat',
      },
      image_url: '/assets/brand/rim-agri.png',
      is_featured: true,
      is_active: true,
      daysAgo: 55,
    }),
    makeProduct({
      id: 'prod_agr_160_450',
      name: '16 x 4.50 Tractor Front & Trolley Wheel Rim',
      sku: 'NC-AGR-16450',
      description: 'Heavy-duty agricultural front steer and tractor-trolley wheel rim engineered for uneven rural roads and loaded harvest transport.',
      category_id: 'cat_agri',
      price: 2650,
      stock_quantity: 54,
      low_stock_threshold: 10,
      material: 'Rolled Carbon Steel',
      finish: 'Silver Industrial Enamel',
      rim_diameter: '16"',
      rim_width: '4.50"',
      bolt_pattern: '6 x 152.4 mm PCD',
      offset: '20 mm',
      centre_bore: '117 mm',
      load_capacity: '1,350 kg',
      weight_kg: '14.8 kg',
      vehicle_application: 'Tractor Front / Agricultural Trolley',
      compatibility: 'Compatible with 6.00-16 and 6.50-16 tractor front steer tyres.',
      specifications: {
        'Rim Type': 'Welded Disc Steer Rim',
        'Number of Bolt Holes': '6 Stud',
        'Disc Thickness': '9 mm',
        'Application': 'Front Steer & Farm Implement Trailers',
      },
      image_url: '/assets/brand/rim-agri.png',
      is_featured: false,
      is_active: true,
      daysAgo: 45,
    }),
    makeProduct({
      id: 'prod_ind_200_700',
      name: '20 x 7.00 Forklift & Loader Industrial Rim',
      sku: 'NC-IND-20700',
      description: 'Multi-piece reinforced industrial wheel rim designed for high-capacity forklifts, yard loaders, mobile cranes, and steel-plant material handlers.',
      category_id: 'cat_industrial',
      price: 7850,
      stock_quantity: 14,
      low_stock_threshold: 5,
      material: 'Heavy-Gauge Industrial Steel',
      finish: 'Charcoal & Silver Protective Coat',
      rim_diameter: '20"',
      rim_width: '7.00"',
      bolt_pattern: '8 x 275 mm PCD',
      offset: '130 mm',
      centre_bore: '220 mm',
      load_capacity: '4,500 kg',
      weight_kg: '58.4 kg',
      vehicle_application: 'Forklift / Loader / Port Equipment',
      compatibility: 'Compatible with 9.00-20 and 10.00-20 solid or pneumatic industrial tyres.',
      specifications: {
        'Rim Type': 'Heavy Multi-Piece Lock Ring',
        'Number of Bolt Holes': '8 Stud',
        'Disc Thickness': '18 mm Heavy Plate',
        'Operating Environment': 'Warehouses, Ports, Yards & Plants',
      },
      image_url: '/assets/brand/rim-industrial.png',
      is_featured: true,
      is_active: true,
      daysAgo: 35,
    }),
    makeProduct({
      id: 'prod_ind_150_650',
      name: '15 x 6.50 Heavy Split Industrial Wheel Rim',
      sku: 'NC-IND-15650',
      description: 'Two-piece bolted split wheel rim allowing rapid field tyre servicing on industrial tow tractors, airport baggage carts, and skid-steer carriers.',
      category_id: 'cat_industrial',
      price: 4450,
      stock_quantity: 4,
      low_stock_threshold: 6,
      material: 'High-Strength Pressed Steel',
      finish: 'Metallic Silver Epoxy',
      rim_diameter: '15"',
      rim_width: '6.50"',
      bolt_pattern: '6 x 205 mm PCD',
      offset: '0 mm',
      centre_bore: '160 mm',
      load_capacity: '2,600 kg',
      weight_kg: '24.6 kg',
      vehicle_application: 'Industrial Material Handling / Tow Tractor',
      compatibility: 'Compatible with 8.25-15 pneumatic and solid resilient industrial tyres.',
      specifications: {
        'Rim Type': '2-Piece Bolted Split Rim',
        'Assembly Hardware': 'High-Tensile Flange Bolts Included',
        'Plate Thickness': '12 mm',
        'Serviceability': 'Rapid In-Yard Tyre Replacement',
      },
      image_url: '/assets/brand/rim-industrial.png',
      is_featured: false,
      is_active: true,
      daysAgo: 25,
    }),
  ];

  // Unreachable random password hash for read-only seed customer records
  const unreachableHash = () => hashPassword(generateId('seed_locked'));

  const profiles: StoredProfile[] = [
    {
      id: 'cust_demo_1',
      full_name: 'Rajesh Sharma',
      email: 'rajesh.sharma@example.in',
      phone: '9829011223',
      role: 'customer',
      email_verified: true,
      password_hash: unreachableHash(),
      created_at: iso(105),
      updated_at: iso(20),
    },
    {
      id: 'cust_demo_2',
      full_name: 'Mahendra Patel',
      email: 'mahendra.patel@example.in',
      phone: '9825044556',
      role: 'customer',
      email_verified: true,
      password_hash: unreachableHash(),
      created_at: iso(74),
      updated_at: iso(12),
    },
    {
      id: 'cust_demo_3',
      full_name: 'Suresh Deshmukh',
      email: 'suresh.deshmukh@example.in',
      phone: '9822077889',
      role: 'customer',
      email_verified: true,
      password_hash: unreachableHash(),
      created_at: iso(42),
      updated_at: iso(4),
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord_seed_1001',
      order_number: 'NC-2026-1001',
      user_id: 'cust_demo_1',
      customer_name: 'Rajesh Sharma',
      customer_email: 'rajesh.sharma@example.in',
      customer_phone: '9829011223',
      subtotal: 43600,
      shipping_charge: 0,
      tax_amount: 7848,
      total_amount: 51448,
      payment_method: 'razorpay',
      payment_status: 'Paid',
      order_status: 'Delivered',
      shipping_address_snapshot: {
        full_name: 'Rajesh Sharma',
        phone: '9829011223',
        email: 'rajesh.sharma@example.in',
        address_line: 'Plot 14, Transport Nagar',
        city: 'Jaipur',
        state: 'Rajasthan',
        pincode: '302003',
        landmark: 'Near NH-48 Gate',
      },
      items: [
        {
          id: 'oi_1001_1',
          order_id: 'ord_seed_1001',
          product_id: 'prod_trk_225_825',
          product_name: '22.5 x 8.25 Heavy-Duty Truck Tubeless Rim',
          sku: 'NC-TRK-225825',
          image_url: '/assets/brand/rim-truck.png',
          unit_price: 5450,
          quantity: 8,
          line_total: 43600,
        },
      ],
      status_history: [
        {
          id: 'osh_1001_1',
          order_id: 'ord_seed_1001',
          status: 'Pending',
          note: 'Order placed online.',
          changed_by: 'System',
          created_at: iso(82),
        },
        {
          id: 'osh_1001_2',
          order_id: 'ord_seed_1001',
          status: 'Confirmed',
          note: 'Online payment verified.',
          changed_by: 'Owner Admin',
          created_at: iso(81),
        },
        {
          id: 'osh_1001_3',
          order_id: 'ord_seed_1001',
          status: 'Delivered',
          note: 'Dispatched via freight and confirmed delivered.',
          changed_by: 'Owner Admin',
          created_at: iso(76),
        },
      ],
      created_at: iso(82),
      updated_at: iso(76),
    },
    {
      id: 'ord_seed_1002',
      order_number: 'NC-2026-1002',
      user_id: 'cust_demo_2',
      customer_name: 'Mahendra Patel',
      customer_email: 'mahendra.patel@example.in',
      customer_phone: '9825044556',
      subtotal: 27400,
      shipping_charge: 0,
      tax_amount: 4932,
      total_amount: 32332,
      payment_method: 'bank_transfer',
      payment_status: 'Paid',
      order_status: 'Shipped',
      utr_reference: 'UTR429088112233',
      shipping_address_snapshot: {
        full_name: 'Mahendra Patel',
        phone: '9825044556',
        email: 'mahendra.patel@example.in',
        address_line: 'GIDC Phase II, Ring Road',
        city: 'Rajkot',
        state: 'Gujarat',
        pincode: '360003',
        landmark: 'Opposite Agro Implements Yard',
      },
      items: [
        {
          id: 'oi_1002_1',
          order_id: 'ord_seed_1002',
          product_id: 'prod_agr_280_100',
          product_name: 'W10 x 28 Rear Agricultural Tractor Rim',
          sku: 'NC-AGR-2810W',
          image_url: '/assets/brand/rim-agri.png',
          unit_price: 6850,
          quantity: 4,
          line_total: 27400,
        },
      ],
      status_history: [
        {
          id: 'osh_1002_1',
          order_id: 'ord_seed_1002',
          status: 'Pending',
          note: 'Bank transfer UTR submitted.',
          changed_by: 'System',
          created_at: iso(44),
        },
        {
          id: 'osh_1002_2',
          order_id: 'ord_seed_1002',
          status: 'Shipped',
          note: 'Payment verified and dispatched from warehouse.',
          changed_by: 'Owner Admin',
          created_at: iso(40),
        },
      ],
      created_at: iso(44),
      updated_at: iso(40),
    },
    {
      id: 'ord_seed_1003',
      order_number: 'NC-2026-1003',
      user_id: 'cust_demo_3',
      customer_name: 'Suresh Deshmukh',
      customer_email: 'suresh.deshmukh@example.in',
      customer_phone: '9822077889',
      subtotal: 20600,
      shipping_charge: 0,
      tax_amount: 3708,
      total_amount: 24308,
      payment_method: 'razorpay',
      payment_status: 'Paid',
      order_status: 'Delivered',
      shipping_address_snapshot: {
        full_name: 'Suresh Deshmukh',
        phone: '9822077889',
        email: 'suresh.deshmukh@example.in',
        address_line: 'MIDC Sector 7, Chakan',
        city: 'Pune',
        state: 'Maharashtra',
        pincode: '410501',
      },
      items: [
        {
          id: 'oi_1003_1',
          order_id: 'ord_seed_1003',
          product_id: 'prod_bus_225_750',
          product_name: '22.5 x 7.50 Commercial Bus & Coach Rim',
          sku: 'NC-BUS-225750',
          image_url: '/assets/brand/rim-bus.png',
          unit_price: 5150,
          quantity: 4,
          line_total: 20600,
        },
      ],
      status_history: [
        {
          id: 'osh_1003_1',
          order_id: 'ord_seed_1003',
          status: 'Delivered',
          note: 'Fleet delivery completed.',
          changed_by: 'Owner Admin',
          created_at: iso(18),
        },
      ],
      created_at: iso(24),
      updated_at: iso(18),
    },
    {
      id: 'ord_seed_1004',
      order_number: 'NC-2026-1004',
      user_id: 'cust_demo_1',
      customer_name: 'Rajesh Sharma',
      customer_email: 'rajesh.sharma@example.in',
      customer_phone: '9829011223',
      subtotal: 15700,
      shipping_charge: 850,
      tax_amount: 2826,
      total_amount: 19376,
      payment_method: 'cod',
      payment_status: 'Pending',
      order_status: 'Pending',
      shipping_address_snapshot: {
        full_name: 'Rajesh Sharma',
        phone: '9829011223',
        email: 'rajesh.sharma@example.in',
        address_line: 'Plot 14, Transport Nagar',
        city: 'Jaipur',
        state: 'Rajasthan',
        pincode: '302003',
      },
      items: [
        {
          id: 'oi_1004_1',
          order_id: 'ord_seed_1004',
          product_id: 'prod_ind_200_700',
          product_name: '20 x 7.00 Forklift & Loader Industrial Rim',
          sku: 'NC-IND-20700',
          image_url: '/assets/brand/rim-industrial.png',
          unit_price: 7850,
          quantity: 2,
          line_total: 15700,
        },
      ],
      status_history: [
        {
          id: 'osh_1004_1',
          order_id: 'ord_seed_1004',
          status: 'Pending',
          note: 'Cash on Delivery order awaiting owner confirmation.',
          changed_by: 'System',
          created_at: iso(3),
        },
      ],
      created_at: iso(3),
      updated_at: iso(3),
    },
  ];

  const payments: Payment[] = orders.map((o) => ({
    id: `pay_${o.id}`,
    order_id: o.id,
    order_number: o.order_number,
    user_id: o.user_id,
    method: o.payment_method,
    status: o.payment_status,
    amount: o.total_amount,
    transaction_id: o.payment_method === 'razorpay' ? `pay_demo_${o.order_number}` : undefined,
    utr_reference: o.utr_reference,
    signature_verified: o.payment_method === 'razorpay',
    verified_at: o.payment_status === 'Paid' ? o.updated_at : undefined,
    created_at: o.created_at,
    updated_at: o.updated_at,
  }));

  const business_settings: BusinessSettings = {
    company_name: 'NAGAR & COMPANY',
    tagline: 'STRONGER • SAFER • LONGER',
    description: 'Manufacturers and suppliers of heavy-duty wheel rims for trucks, buses, LCVs, trailers, tractors, agricultural, and industrial applications.',
    logo_url: '/assets/brand/nagar-logo.png',
    phone: '+91 8302666504',
    whatsapp: '918302666504',
    email: 'sales@nagarcompany.in',
    address: 'Industrial Area, Transport & Engineering Hub',
    city: 'Jaipur',
    state: 'Rajasthan',
    pincode: '302013',
    gstin: 'Configure in Admin Settings',
    tax_rate_percent: 18,
    shipping_flat_rate: 850,
    free_shipping_threshold: 20000,
    cod_enabled: true,
    bank_transfer_enabled: true,
    razorpay_enabled: true,
    bank_account_name: 'NAGAR & COMPANY',
    bank_name: 'Configure Bank Name in Admin Settings',
    bank_account_number: 'Configure Account Number',
    bank_ifsc: 'Configure IFSC',
    bank_branch: 'Configure Branch',
    maps_embed_query: 'Jaipur, Rajasthan, India',
    updated_at: iso(1),
  };

  return {
    profiles,
    admin_users: [],
    addresses: [],
    categories,
    products,
    carts: [],
    cart_items: [],
    orders,
    payments,
    refunds: [],
    notifications: [],
    contact_enquiries: [],
    inventory_transactions: [],
    business_settings,
    processed_webhooks: [],
    order_sequence: 1004,
  };
}

class DataStore {
  private db: DatabaseSchema;

  constructor() {
    this.db = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as DatabaseSchema;
        if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.categories)) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('Failed to read data store, initializing fresh seed:', err);
    }
    const seed = buildInitialSeed();
    this.saveSync(seed);
    return seed;
  }

  private saveSync(data: DatabaseSchema = this.db): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmp, DB_FILE);
  }

  private commit(): void {
    this.saveSync(this.db);
  }

  // ---------- Helpers ----------
  private toPublicProfile(p: StoredProfile): Profile {
    const { password_hash: _pw, ...rest } = p;
    return rest;
  }

  private enrichProduct(p: Product): Product {
    const cat = this.db.categories.find((c) => c.id === p.category_id);
    return {
      ...p,
      category_name: cat?.name || 'Commercial Rims',
    };
  }

  // ---------- Settings ----------
  getSettings(): BusinessSettings {
    return { ...this.db.business_settings };
  }

  getPublicSettings(): Omit<BusinessSettings, 'bank_account_number'> & {
    bank_account_number: string;
    razorpay_configured: boolean;
    razorpay_key_id?: string;
    email_configured: boolean;
    whatsapp_configured: boolean;
  } {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
    const secret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
    return {
      ...this.db.business_settings,
      razorpay_configured: Boolean(keyId && secret),
      razorpay_key_id: keyId || undefined,
      email_configured: Boolean(process.env.RESEND_API_KEY?.trim()),
      whatsapp_configured: Boolean(
        process.env.WHATSAPP_ACCESS_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
      ),
    };
  }

  updateSettings(patch: Partial<BusinessSettings>): BusinessSettings {
    this.db.business_settings = {
      ...this.db.business_settings,
      ...patch,
      updated_at: new Date().toISOString(),
    };
    this.commit();
    return this.getSettings();
  }

  // ---------- Customer Auth & Profiles ----------
  normalizePhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (digits.length > 10 && digits.startsWith('91')) {
      return digits.slice(-10);
    }
    return digits;
  }

  findProfileByEmail(email: string): StoredProfile | undefined {
    const normalized = email.trim().toLowerCase();
    if (!normalized) return undefined;
    return this.db.profiles.find((p) => p.email && p.email.toLowerCase() === normalized);
  }

  findProfileByPhone(phone: string): StoredProfile | undefined {
    const normalized = this.normalizePhone(phone);
    if (!normalized) return undefined;
    return this.db.profiles.find((p) => this.normalizePhone(p.phone) === normalized);
  }

  findProfileByIdentifier(identifier: string): StoredProfile | undefined {
    const trimmed = identifier.trim();
    if (!trimmed) return undefined;
    if (trimmed.includes('@')) {
      return this.findProfileByEmail(trimmed);
    }
    return this.findProfileByPhone(trimmed);
  }

  findProfileById(id: string): Profile | undefined {
    const found = this.db.profiles.find((p) => p.id === id);
    return found ? this.toPublicProfile(found) : undefined;
  }

  createCustomer(input: {
    full_name: string;
    email?: string;
    phone: string;
    password_hash: string;
  }): Profile {
    const now = new Date().toISOString();
    const cleanEmail = (input.email || '').trim().toLowerCase();
    const profile: StoredProfile = {
      id: generateId('cust'),
      full_name: input.full_name,
      email: cleanEmail,
      phone: this.normalizePhone(input.phone) || input.phone.trim(),
      role: 'customer',
      email_verified: Boolean(cleanEmail),
      password_hash: input.password_hash,
      created_at: now,
      updated_at: now,
    };
    this.db.profiles.push(profile);
    this.commit();
    return this.toPublicProfile(profile);
  }

  updateProfile(id: string, patch: { full_name?: string; phone?: string; email?: string }): Profile | undefined {
    const profile = this.db.profiles.find((p) => p.id === id);
    if (!profile) return undefined;
    if (patch.full_name !== undefined) profile.full_name = patch.full_name;
    if (patch.phone !== undefined) profile.phone = this.normalizePhone(patch.phone) || patch.phone.trim();
    if (patch.email !== undefined) profile.email = patch.email.trim().toLowerCase();
    profile.updated_at = new Date().toISOString();
    this.commit();
    return this.toPublicProfile(profile);
  }

  updateCustomerPassword(id: string, newPasswordHash: string): boolean {
    const profile = this.db.profiles.find((p) => p.id === id);
    if (!profile) return false;
    profile.password_hash = newPasswordHash;
    profile.updated_at = new Date().toISOString();
    this.commit();
    return true;
  }

  getCustomerPasswordHash(id: string): string | undefined {
    return this.db.profiles.find((p) => p.id === id)?.password_hash;
  }

  // ---------- Admin Account (env override or one-time claimed bootstrap) ----------
  hasClaimedAdmin(): boolean {
    return this.db.admin_users.length > 0;
  }

  isAdminConfiguredViaEnv(): boolean {
    return Boolean(process.env.ADMIN_SETUP_PASSWORD?.trim());
  }

  getAdminByEmail(email: string): StoredAdminUser | undefined {
    const norm = email.trim().toLowerCase();
    return this.db.admin_users.find((a) => a.email.toLowerCase() === norm);
  }

  bootstrapAdmin(input: { full_name: string; email: string; password_hash: string }): StoredAdminUser {
    if (this.db.admin_users.length > 0) {
      throw new Error('Administrator account has already been configured.');
    }
    const now = new Date().toISOString();
    const admin: StoredAdminUser = {
      id: generateId('adm'),
      full_name: input.full_name.trim(),
      email: input.email.trim().toLowerCase(),
      password_hash: input.password_hash,
      created_at: now,
      updated_at: now,
    };
    this.db.admin_users.push(admin);
    this.commit();
    return admin;
  }

  // ---------- Addresses ----------
  listAddresses(userId: string): Address[] {
    return this.db.addresses.filter((a) => a.user_id === userId);
  }

  addAddress(userId: string, input: Omit<Address, 'id' | 'user_id' | 'created_at'>): Address {
    if (input.is_default) {
      this.db.addresses.forEach((a) => {
        if (a.user_id === userId) a.is_default = false;
      });
    }
    const addr: Address = {
      ...input,
      id: generateId('addr'),
      user_id: userId,
      created_at: new Date().toISOString(),
    };
    this.db.addresses.push(addr);
    this.commit();
    return addr;
  }

  deleteAddress(userId: string, addressId: string): boolean {
    const before = this.db.addresses.length;
    this.db.addresses = this.db.addresses.filter((a) => !(a.id === addressId && a.user_id === userId));
    if (this.db.addresses.length === before) return false;
    this.commit();
    return true;
  }

  // ---------- Categories ----------
  listCategories(includeInactive = false): Category[] {
    const cats = includeInactive
      ? this.db.categories
      : this.db.categories.filter((c) => c.is_active);
    return [...cats]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => ({
        ...c,
        product_count: this.db.products.filter(
          (p) => p.category_id === c.id && (includeInactive || p.is_active)
        ).length,
      }));
  }

  createCategory(input: {
    name: string;
    description: string;
    image_url: string;
    sort_order: number;
    is_active: boolean;
  }): Category {
    const lower = input.name.toLowerCase();
    if (/\b(car|cars|passenger|sedan|hatchback|suv)\b/.test(lower)) {
      throw new Error(
        'Passenger-car and SUV rim categories are strictly excluded by company policy.'
      );
    }
    const now = new Date().toISOString();
    const cat: Category = {
      id: generateId('cat'),
      name: input.name.trim(),
      slug: slugify(input.name),
      description: input.description.trim(),
      image_url: input.image_url,
      sort_order: input.sort_order,
      is_active: input.is_active,
      created_at: now,
      updated_at: now,
    };
    this.db.categories.push(cat);
    this.commit();
    return { ...cat, product_count: 0 };
  }

  updateCategory(id: string, patch: Partial<Category>): Category | undefined {
    const cat = this.db.categories.find((c) => c.id === id);
    if (!cat) return undefined;
    if (patch.name) {
      if (/\b(car|cars|passenger|sedan|hatchback|suv)\b/.test(patch.name.toLowerCase())) {
        throw new Error('Passenger-car and SUV rim categories are strictly excluded.');
      }
      cat.name = patch.name.trim();
      cat.slug = slugify(patch.name);
    }
    if (patch.description !== undefined) cat.description = patch.description.trim();
    if (patch.image_url !== undefined) cat.image_url = patch.image_url;
    if (patch.sort_order !== undefined) cat.sort_order = patch.sort_order;
    if (patch.is_active !== undefined) cat.is_active = patch.is_active;
    cat.updated_at = new Date().toISOString();
    this.commit();
    return {
      ...cat,
      product_count: this.db.products.filter((p) => p.category_id === cat.id).length,
    };
  }

  // ---------- Products ----------
  listProducts(filters: {
    includeInactive?: boolean;
    category?: string;
    search?: string;
    vehicle_application?: string;
    rim_diameter?: string;
    rim_width?: string;
    material?: string;
    finish?: string;
    min_price?: number;
    max_price?: number;
    in_stock?: boolean;
    featured?: boolean;
    sort?: string;
  }): Product[] {
    let items = this.db.products.map((p) => this.enrichProduct(p));

    if (!filters.includeInactive) {
      const activeCats = new Set(
        this.db.categories.filter((c) => c.is_active).map((c) => c.id)
      );
      items = items.filter((p) => p.is_active && activeCats.has(p.category_id));
    }

    if (filters.category && filters.category !== 'all') {
      items = items.filter(
        (p) => p.category_id === filters.category || p.category_name?.toLowerCase() === filters.category?.toLowerCase()
      );
    }

    if (filters.featured) {
      items = items.filter((p) => p.is_featured);
    }

    if (filters.in_stock) {
      items = items.filter((p) => p.stock_quantity > 0);
    }

    if (filters.vehicle_application) {
      const q = filters.vehicle_application.toLowerCase();
      items = items.filter((p) => p.vehicle_application.toLowerCase().includes(q));
    }

    if (filters.rim_diameter) {
      items = items.filter((p) => p.rim_diameter === filters.rim_diameter);
    }

    if (filters.rim_width) {
      items = items.filter((p) => p.rim_width === filters.rim_width);
    }

    if (filters.material) {
      const q = filters.material.toLowerCase();
      items = items.filter((p) => p.material.toLowerCase().includes(q));
    }

    if (filters.finish) {
      const q = filters.finish.toLowerCase();
      items = items.filter((p) => p.finish.toLowerCase().includes(q));
    }

    if (filters.min_price !== undefined && Number.isFinite(filters.min_price)) {
      items = items.filter((p) => p.price >= (filters.min_price as number));
    }

    if (filters.max_price !== undefined && Number.isFinite(filters.max_price)) {
      items = items.filter((p) => p.price <= (filters.max_price as number));
    }

    if (filters.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q) ||
          p.vehicle_application.toLowerCase().includes(q) ||
          (p.category_name || '').toLowerCase().includes(q)
      );
    }

    switch (filters.sort) {
      case 'price_asc':
        items.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        items.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        items.sort((a, b) => b.created_at.localeCompare(a.created_at));
        break;
      case 'featured':
        items.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.price - b.price);
        break;
      default:
        items.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || b.created_at.localeCompare(a.created_at));
    }

    return items;
  }

  getProductByIdOrSlug(idOrSlug: string, includeInactive = false): Product | undefined {
    const found = this.db.products.find(
      (p) => (p.id === idOrSlug || p.slug === idOrSlug) && (includeInactive || p.is_active)
    );
    return found ? this.enrichProduct(found) : undefined;
  }

  createProduct(
    input: Omit<Product, 'id' | 'slug' | 'images' | 'created_at' | 'updated_at' | 'category_name'> & {
      gallery_urls?: string[];
    },
    performedBy: string
  ): Product {
    const check = `${input.name} ${input.vehicle_application} ${input.compatibility}`.toLowerCase();
    if (/\b(passenger car|hatchback|sedan|suv rim|car rim)\b/.test(check)) {
      throw new Error('Passenger-car and SUV wheel rims cannot be added to the catalog.');
    }
    const id = generateId('prod');
    const now = new Date().toISOString();
    const gallery = (input.gallery_urls?.length ? input.gallery_urls : [input.image_url]).map(
      (url, idx) => ({
        id: generateId('img'),
        product_id: id,
        image_url: url,
        alt_text: `${input.name} view ${idx + 1}`,
        sort_order: idx + 1,
      })
    );
    const { gallery_urls: _g, ...rest } = input;
    const product: Product = {
      ...rest,
      id,
      slug: `${slugify(input.name)}-${id.slice(-4)}`,
      images: gallery,
      created_at: now,
      updated_at: now,
    };
    this.db.products.push(product);
    if (product.stock_quantity > 0) {
      this.db.inventory_transactions.unshift({
        id: generateId('inv'),
        product_id: product.id,
        product_name: product.name,
        sku: product.sku,
        delta: product.stock_quantity,
        previous_stock: 0,
        new_stock: product.stock_quantity,
        reason: 'Initial product stock',
        performed_by: performedBy,
        created_at: now,
      });
    }
    this.commit();
    return this.enrichProduct(product);
  }

  updateProduct(
    id: string,
    patch: Partial<Product> & { gallery_urls?: string[] },
    performedBy: string
  ): Product | undefined {
    const prod = this.db.products.find((p) => p.id === id);
    if (!prod) return undefined;
    const prevStock = prod.stock_quantity;
    if (patch.name !== undefined) {
      if (/\b(passenger car|hatchback|sedan|suv rim|car rim)\b/.test(patch.name.toLowerCase())) {
        throw new Error('Passenger-car and SUV wheel rims cannot be added.');
      }
      prod.name = patch.name.trim();
    }
    const { gallery_urls, id: _i, created_at: _c, category_name: _cn, ...rest } = patch;
    Object.assign(prod, rest);
    if (gallery_urls && gallery_urls.length > 0) {
      prod.images = gallery_urls.map((url, idx) => ({
        id: generateId('img'),
        product_id: prod.id,
        image_url: url,
        alt_text: `${prod.name} view ${idx + 1}`,
        sort_order: idx + 1,
      }));
      prod.image_url = gallery_urls[0];
    }
    prod.updated_at = new Date().toISOString();
    if (patch.stock_quantity !== undefined && patch.stock_quantity !== prevStock) {
      this.db.inventory_transactions.unshift({
        id: generateId('inv'),
        product_id: prod.id,
        product_name: prod.name,
        sku: prod.sku,
        delta: prod.stock_quantity - prevStock,
        previous_stock: prevStock,
        new_stock: prod.stock_quantity,
        reason: 'Admin stock adjustment',
        performed_by: performedBy,
        created_at: prod.updated_at,
      });
    }
    this.commit();
    return this.enrichProduct(prod);
  }

  deleteProduct(id: string): boolean {
    const before = this.db.products.length;
    this.db.products = this.db.products.filter((p) => p.id !== id);
    if (this.db.products.length === before) return false;
    this.commit();
    return true;
  }

  adjustStock(
    productId: string,
    delta: number,
    reason: string,
    performedBy: string
  ): Product | undefined {
    const prod = this.db.products.find((p) => p.id === productId);
    if (!prod) return undefined;
    const prev = prod.stock_quantity;
    const next = Math.max(0, prev + delta);
    prod.stock_quantity = next;
    prod.updated_at = new Date().toISOString();
    this.db.inventory_transactions.unshift({
      id: generateId('inv'),
      product_id: prod.id,
      product_name: prod.name,
      sku: prod.sku,
      delta: next - prev,
      previous_stock: prev,
      new_stock: next,
      reason,
      performed_by: performedBy,
      created_at: prod.updated_at,
    });
    this.commit();
    return this.enrichProduct(prod);
  }

  listInventoryTransactions(): InventoryTransaction[] {
    return this.db.inventory_transactions.slice(0, 100);
  }

  // ---------- Cart ----------
  getCart(userId: string): { items: CartItem[]; subtotal: number; tax_amount: number; shipping_charge: number; total_amount: number } {
    const rawItems = this.db.cart_items.filter((ci) => ci.user_id === userId);
    const items: CartItem[] = [];
    let subtotal = 0;
    for (const ci of rawItems) {
      const prod = this.getProductByIdOrSlug(ci.product_id, false);
      if (!prod) continue;
      const lineTotal = prod.price * ci.quantity;
      subtotal += lineTotal;
      items.push({
        id: ci.id,
        product_id: ci.product_id,
        quantity: ci.quantity,
        product: prod,
        line_total: lineTotal,
      });
    }
    const { tax_amount, shipping_charge, total_amount } = this.calculateTotals(subtotal);
    return { items, subtotal, tax_amount, shipping_charge, total_amount };
  }

  calculateTotals(subtotal: number): {
    tax_amount: number;
    shipping_charge: number;
    total_amount: number;
  } {
    const s = this.db.business_settings;
    const tax_amount = Math.round((subtotal * s.tax_rate_percent) / 100);
    const shipping_charge =
      subtotal === 0 || subtotal >= s.free_shipping_threshold ? 0 : s.shipping_flat_rate;
    const total_amount = subtotal + tax_amount + shipping_charge;
    return { tax_amount, shipping_charge, total_amount };
  }

  upsertCartItem(userId: string, productId: string, quantity: number): CartItem {
    const prod = this.db.products.find((p) => p.id === productId && p.is_active);
    if (!prod) throw new Error('Product not found or unavailable.');
    if (quantity > prod.stock_quantity) {
      throw new Error(`Only ${prod.stock_quantity} unit(s) available in stock.`);
    }
    let cart = this.db.carts.find((c) => c.user_id === userId);
    const now = new Date().toISOString();
    if (!cart) {
      cart = { id: generateId('cart'), user_id: userId, updated_at: now };
      this.db.carts.push(cart);
    }
    let existing = this.db.cart_items.find(
      (ci) => ci.user_id === userId && ci.product_id === productId
    );
    if (existing) {
      existing.quantity = Math.min(prod.stock_quantity, existing.quantity + quantity);
      existing.updated_at = now;
    } else {
      existing = {
        id: generateId('ci'),
        cart_id: cart.id,
        user_id: userId,
        product_id: productId,
        quantity,
        created_at: now,
        updated_at: now,
      };
      this.db.cart_items.push(existing);
    }
    this.commit();
    return {
      id: existing.id,
      product_id: existing.product_id,
      quantity: existing.quantity,
      product: this.enrichProduct(prod),
      line_total: prod.price * existing.quantity,
    };
  }

  updateCartItemQuantity(userId: string, itemId: string, quantity: number): CartItem | undefined {
    const ci = this.db.cart_items.find((x) => x.id === itemId && x.user_id === userId);
    if (!ci) return undefined;
    const prod = this.db.products.find((p) => p.id === ci.product_id && p.is_active);
    if (!prod) throw new Error('Product unavailable.');
    if (quantity <= 0) {
      this.db.cart_items = this.db.cart_items.filter((x) => x.id !== itemId);
      this.commit();
      return undefined;
    }
    if (quantity > prod.stock_quantity) {
      throw new Error(`Only ${prod.stock_quantity} unit(s) available in stock.`);
    }
    ci.quantity = quantity;
    ci.updated_at = new Date().toISOString();
    this.commit();
    return {
      id: ci.id,
      product_id: ci.product_id,
      quantity: ci.quantity,
      product: this.enrichProduct(prod),
      line_total: prod.price * ci.quantity,
    };
  }

  removeCartItem(userId: string, itemId: string): boolean {
    const before = this.db.cart_items.length;
    this.db.cart_items = this.db.cart_items.filter((x) => !(x.id === itemId && x.user_id === userId));
    if (this.db.cart_items.length === before) return false;
    this.commit();
    return true;
  }

  clearCart(userId: string): void {
    this.db.cart_items = this.db.cart_items.filter((x) => x.user_id !== userId);
    this.commit();
  }

  // ---------- Orders (Atomic Server-Side Calculation & Stock Reservation) ----------
  createOrder(input: {
    user_id: string;
    items: Array<{ product_id: string; quantity: number }>;
    shipping_address: ShippingAddressSnapshot;
    payment_method: PaymentMethod;
    utr_reference?: string;
    notes?: string;
  }): Order {
    const s = this.db.business_settings;
    if (input.payment_method === 'cod' && !s.cod_enabled) {
      throw new Error('Cash on Delivery is currently disabled.');
    }
    if (input.payment_method === 'bank_transfer' && !s.bank_transfer_enabled) {
      throw new Error('Manual bank transfer is currently disabled.');
    }
    if (input.payment_method === 'razorpay' && !s.razorpay_enabled) {
      throw new Error('Online payment is currently disabled.');
    }
    if (!input.items.length) {
      throw new Error('Order must contain at least one product.');
    }

    // Validate stock and compute authoritative prices from database
    const verifiedLines: Array<{ prod: Product; qty: number }> = [];
    for (const reqItem of input.items) {
      const prod = this.db.products.find((p) => p.id === reqItem.product_id && p.is_active);
      if (!prod) {
        throw new Error(`Product ${reqItem.product_id} is no longer available.`);
      }
      if (!Number.isInteger(reqItem.quantity) || reqItem.quantity < 1) {
        throw new Error('Invalid product quantity.');
      }
      if (prod.stock_quantity < reqItem.quantity) {
        throw new Error(`Insufficient stock for ${prod.name}. Available: ${prod.stock_quantity}.`);
      }
      verifiedLines.push({ prod, qty: reqItem.quantity });
    }

    const now = new Date().toISOString();
    const orderId = generateId('ord');
    this.db.order_sequence += 1;
    const orderNumber = `NC-${new Date().getFullYear()}-${this.db.order_sequence}`;

    let subtotal = 0;
    const orderItems: OrderItem[] = verifiedLines.map(({ prod, qty }) => {
      const lineTotal = prod.price * qty;
      subtotal += lineTotal;
      return {
        id: generateId('oi'),
        order_id: orderId,
        product_id: prod.id,
        product_name: prod.name,
        sku: prod.sku,
        image_url: prod.image_url,
        unit_price: prod.price,
        quantity: qty,
        line_total: lineTotal,
      };
    });

    const { tax_amount, shipping_charge, total_amount } = this.calculateTotals(subtotal);

    // Reserve stock atomically
    for (const { prod, qty } of verifiedLines) {
      const prev = prod.stock_quantity;
      prod.stock_quantity = prev - qty;
      prod.updated_at = now;
      this.db.inventory_transactions.unshift({
        id: generateId('inv'),
        product_id: prod.id,
        product_name: prod.name,
        sku: prod.sku,
        delta: -qty,
        previous_stock: prev,
        new_stock: prod.stock_quantity,
        reason: `Order ${orderNumber} placed`,
        order_id: orderId,
        performed_by: input.shipping_address.full_name,
        created_at: now,
      });
    }

    const order: Order = {
      id: orderId,
      order_number: orderNumber,
      user_id: input.user_id,
      customer_name: input.shipping_address.full_name,
      customer_email: input.shipping_address.email,
      customer_phone: input.shipping_address.phone,
      subtotal,
      shipping_charge,
      tax_amount,
      total_amount,
      payment_method: input.payment_method,
      payment_status: 'Pending',
      order_status: 'Pending',
      utr_reference: input.utr_reference,
      shipping_address_snapshot: input.shipping_address,
      items: orderItems,
      status_history: [
        {
          id: generateId('osh'),
          order_id: orderId,
          status: 'Pending',
          note:
            input.payment_method === 'cod'
              ? 'Cash on Delivery order placed.'
              : input.payment_method === 'bank_transfer'
              ? `Manual bank transfer submitted${input.utr_reference ? ` (UTR: ${input.utr_reference})` : ''}.`
              : 'Order created awaiting online payment verification.',
          changed_by: 'System',
          created_at: now,
        },
      ],
      notes: input.notes,
      created_at: now,
      updated_at: now,
    };

    const payment: Payment = {
      id: generateId('pay'),
      order_id: orderId,
      order_number: orderNumber,
      user_id: input.user_id,
      method: input.payment_method,
      status: 'Pending',
      amount: total_amount,
      utr_reference: input.utr_reference,
      signature_verified: false,
      created_at: now,
      updated_at: now,
    };

    this.db.orders.unshift(order);
    this.db.payments.unshift(payment);
    this.clearCart(input.user_id);
    this.commit();
    return this.enrichOrder(order);
  }

  private enrichOrder(order: Order): Order {
    const payment = this.db.payments.find((p) => p.order_id === order.id);
    const refunds = this.db.refunds.filter((r) => r.order_id === order.id);
    return { ...order, payment, refunds };
  }

  listOrdersByUser(userId: string): Order[] {
    return this.db.orders.filter((o) => o.user_id === userId).map((o) => this.enrichOrder(o));
  }

  listAllOrders(): Order[] {
    return this.db.orders.map((o) => this.enrichOrder(o));
  }

  getOrderById(id: string): Order | undefined {
    const found = this.db.orders.find((o) => o.id === id);
    return found ? this.enrichOrder(found) : undefined;
  }

  attachProviderOrderId(orderId: string, providerOrderId: string): void {
    const payment = this.db.payments.find((p) => p.order_id === orderId);
    if (payment) {
      payment.provider_order_id = providerOrderId;
      payment.updated_at = new Date().toISOString();
      this.commit();
    }
  }

  markPaymentVerified(params: {
    orderId: string;
    transactionId: string;
    verifiedBy: string;
    signatureVerified: boolean;
    note?: string;
  }): Order | undefined {
    const order = this.db.orders.find((o) => o.id === params.orderId);
    if (!order) return undefined;
    const payment = this.db.payments.find((p) => p.order_id === params.orderId);
    const now = new Date().toISOString();

    if (payment) {
      if (payment.status === 'Paid' && payment.transaction_id === params.transactionId) {
        return this.enrichOrder(order); // Idempotent
      }
      payment.status = 'Paid';
      payment.transaction_id = params.transactionId;
      payment.signature_verified = params.signatureVerified;
      payment.verified_at = now;
      payment.updated_at = now;
      if (params.note) payment.notes = params.note;
    }

    order.payment_status = 'Paid';
    if (order.order_status === 'Pending') {
      order.order_status = 'Confirmed';
      order.status_history.push({
        id: generateId('osh'),
        order_id: order.id,
        status: 'Confirmed',
        note: params.note || 'Payment verified and order confirmed.',
        changed_by: params.verifiedBy,
        created_at: now,
      });
    }
    order.updated_at = now;
    this.commit();
    return this.enrichOrder(order);
  }

  recordPaymentFailure(orderId: string, reason: string): void {
    const order = this.db.orders.find((o) => o.id === orderId);
    const payment = this.db.payments.find((p) => p.order_id === orderId);
    const now = new Date().toISOString();
    if (payment && payment.status !== 'Paid') {
      payment.status = 'Failed';
      payment.notes = reason;
      payment.updated_at = now;
    }
    if (order && order.payment_status !== 'Paid') {
      order.payment_status = 'Failed';
      order.updated_at = now;
    }
    this.commit();
  }

  updateOrderStatus(params: {
    orderId: string;
    status: OrderStatus;
    note: string;
    changedBy: string;
    paymentStatus?: PaymentStatus;
  }): Order | undefined {
    const order = this.db.orders.find((o) => o.id === params.orderId);
    if (!order) return undefined;
    const prevStatus = order.order_status;
    const now = new Date().toISOString();
    order.order_status = params.status;
    if (params.paymentStatus) {
      order.payment_status = params.paymentStatus;
      const payment = this.db.payments.find((p) => p.order_id === order.id);
      if (payment) {
        payment.status = params.paymentStatus;
        if (params.paymentStatus === 'Paid') payment.verified_at = now;
        payment.updated_at = now;
      }
    }
    order.status_history.push({
      id: generateId('osh'),
      order_id: order.id,
      status: params.status,
      note: params.note || `Status updated from ${prevStatus} to ${params.status}.`,
      changed_by: params.changedBy,
      created_at: now,
    });
    order.updated_at = now;

    // Restore stock atomically on first cancellation/return
    if (
      (params.status === 'Cancelled' || params.status === 'Returned') &&
      prevStatus !== 'Cancelled' &&
      prevStatus !== 'Returned'
    ) {
      for (const item of order.items) {
        const prod = this.db.products.find((p) => p.id === item.product_id);
        if (prod) {
          const prev = prod.stock_quantity;
          prod.stock_quantity = prev + item.quantity;
          prod.updated_at = now;
          this.db.inventory_transactions.unshift({
            id: generateId('inv'),
            product_id: prod.id,
            product_name: prod.name,
            sku: prod.sku,
            delta: item.quantity,
            previous_stock: prev,
            new_stock: prod.stock_quantity,
            reason: `Stock restored (${order.order_number} ${params.status})`,
            order_id: order.id,
            performed_by: params.changedBy,
            created_at: now,
          });
        }
      }
    }

    this.commit();
    return this.enrichOrder(order);
  }

  processRefund(params: {
    orderId: string;
    amount: number;
    reason: string;
    processedBy: string;
  }): Refund | undefined {
    const order = this.db.orders.find((o) => o.id === params.orderId);
    const payment = this.db.payments.find((p) => p.order_id === params.orderId);
    if (!order || !payment) return undefined;
    const now = new Date().toISOString();
    const clampedAmount = Math.min(order.total_amount, Math.max(0, params.amount));
    const refund: Refund = {
      id: generateId('ref'),
      order_id: order.id,
      payment_id: payment.id,
      amount: clampedAmount,
      reason: params.reason,
      status: 'Processed',
      processed_by: params.processedBy,
      created_at: now,
    };
    this.db.refunds.unshift(refund);
    const totalRefunded = this.db.refunds
      .filter((r) => r.order_id === order.id)
      .reduce((sum, r) => sum + r.amount, 0);
    const newPayStatus: PaymentStatus =
      totalRefunded >= order.total_amount ? 'Refunded' : 'Partially Refunded';
    payment.status = newPayStatus;
    payment.updated_at = now;
    order.payment_status = newPayStatus;
    order.updated_at = now;
    order.status_history.push({
      id: generateId('osh'),
      order_id: order.id,
      status: order.order_status,
      note: `Refund of INR ${clampedAmount} processed: ${params.reason}`,
      changed_by: params.processedBy,
      created_at: now,
    });
    this.commit();
    return refund;
  }

  hasProcessedWebhook(eventId: string): boolean {
    return this.db.processed_webhooks.includes(eventId);
  }

  markWebhookProcessed(eventId: string): void {
    this.db.processed_webhooks.push(eventId);
    if (this.db.processed_webhooks.length > 500) {
      this.db.processed_webhooks = this.db.processed_webhooks.slice(-500);
    }
    this.commit();
  }

  listPayments(): Payment[] {
    return this.db.payments;
  }

  // ---------- Customers ----------
  listCustomers(): Array<
    Profile & { total_orders: number; total_purchases: number; orders: Order[] }
  > {
    return this.db.profiles.map((p) => {
      const custOrders = this.db.orders
        .filter((o) => o.user_id === p.id)
        .map((o) => this.enrichOrder(o));
      const totalPurchases = custOrders
        .filter((o) => o.order_status !== 'Cancelled')
        .reduce((sum, o) => sum + o.total_amount, 0);
      return {
        ...this.toPublicProfile(p),
        total_orders: custOrders.length,
        total_purchases: totalPurchases,
        orders: custOrders,
      };
    });
  }

  // ---------- Enquiries & Notifications ----------
  createEnquiry(input: Omit<ContactEnquiry, 'id' | 'status' | 'created_at'>): ContactEnquiry {
    const enquiry: ContactEnquiry = {
      ...input,
      id: generateId('enq'),
      status: 'New',
      created_at: new Date().toISOString(),
    };
    this.db.contact_enquiries.unshift(enquiry);
    this.commit();
    return enquiry;
  }

  listEnquiries(): ContactEnquiry[] {
    return this.db.contact_enquiries;
  }

  updateEnquiryStatus(id: string, status: ContactEnquiry['status']): ContactEnquiry | undefined {
    const e = this.db.contact_enquiries.find((x) => x.id === id);
    if (!e) return undefined;
    e.status = status;
    this.commit();
    return e;
  }

  recordNotification(entry: NotificationLog): void {
    this.db.notifications.unshift(entry);
    if (this.db.notifications.length > 300) {
      this.db.notifications = this.db.notifications.slice(0, 300);
    }
    this.commit();
  }

  listNotifications(): NotificationLog[] {
    return this.db.notifications;
  }

  // ---------- Analytics ----------
  getDashboardData(): AdminDashboardData {
    const orders = this.db.orders;
    const activeOrders = orders.filter((o) => o.order_status !== 'Cancelled');
    const totalRevenue = activeOrders.reduce((s, o) => s + o.total_amount, 0);
    const lowStockItems = this.db.products
      .filter((p) => p.is_active && p.stock_quantity <= p.low_stock_threshold)
      .map((p) => this.enrichProduct(p));

    // Monthly revenue across last 6 months from real orders
    const monthsMap = new Map<string, { revenue: number; orders: number }>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      monthsMap.set(key, { revenue: 0, orders: 0 });
    }
    for (const o of activeOrders) {
      const d = new Date(o.created_at);
      const key = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      const prev = monthsMap.get(key) || { revenue: 0, orders: 0 };
      prev.revenue += o.total_amount;
      prev.orders += 1;
      monthsMap.set(key, prev);
    }

    // Best-selling products
    const productStats = new Map<string, { name: string; sku: string; units: number; revenue: number }>();
    const categoryStats = new Map<string, { category: string; revenue: number; units: number }>();
    for (const o of activeOrders) {
      for (const item of o.items) {
        const cur = productStats.get(item.product_id) || {
          name: item.product_name,
          sku: item.sku,
          units: 0,
          revenue: 0,
        };
        cur.units += item.quantity;
        cur.revenue += item.line_total;
        productStats.set(item.product_id, cur);

        const prod = this.db.products.find((p) => p.id === item.product_id);
        const cat = this.db.categories.find((c) => c.id === prod?.category_id);
        const catName = cat?.name || 'Other Commercial';
        const cCur = categoryStats.get(catName) || { category: catName, revenue: 0, units: 0 };
        cCur.revenue += item.line_total;
        cCur.units += item.quantity;
        categoryStats.set(catName, cCur);
      }
    }

    return {
      metrics: {
        total_revenue: totalRevenue,
        total_orders: orders.length,
        total_products: this.db.products.length,
        total_customers: this.db.profiles.length,
        pending_orders: orders.filter((o) =>
          ['Pending', 'Confirmed', 'Processing'].includes(o.order_status)
        ).length,
        completed_orders: orders.filter((o) => o.order_status === 'Delivered').length,
        cancelled_orders: orders.filter((o) => o.order_status === 'Cancelled').length,
        pending_payments: orders.filter((o) => o.payment_status === 'Pending').length,
        low_stock_products: lowStockItems.length,
      },
      monthly_revenue: Array.from(monthsMap.entries()).map(([month, v]) => ({
        month,
        revenue: v.revenue,
        orders: v.orders,
      })),
      best_selling: Array.from(productStats.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 6),
      category_sales: Array.from(categoryStats.values()).sort((a, b) => b.revenue - a.revenue),
      recent_orders: orders.slice(0, 6).map((o) => this.enrichOrder(o)),
      low_stock_items: lowStockItems,
    };
  }
}

export const db = new DataStore();

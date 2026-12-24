import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Factory, Phone, ShieldCheck, Truck } from 'lucide-react';
import { api } from '../lib/api';
import { useStore } from '../context/StoreContext';
import type { Product } from '../shared/types';
import { ProductCard } from '../components/ProductCard';

export function HomePage() {
  const { categories, config } = useStore();
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getProducts({ featured: true })
      .then((data) => {
        if (active && Array.isArray(data)) setFeatured(data.slice(0, 6));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const phoneDisplay = config?.phone || '+91 8302666504';

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative bg-[#F4F6F8] border-b border-[#BFC8D2]/70 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="space-y-3">
                <p className="text-xs sm:text-sm font-semibold tracking-widest text-[#E53935]">
                  STRONGER &bull; SAFER &bull; LONGER
                </p>
                <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-[#12345A] leading-[0.98] text-balance">
                  NAGAR <span className="text-[#E53935]">&amp;</span> COMPANY
                </h1>
                <p className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#2878B9]">
                  MANUFACTURERS &amp; SUPPLIERS OF ALL TYPES OF WHEEL RIMS
                </p>
              </div>

              <p className="text-base text-[#202938]/85 leading-relaxed max-w-xl">
                Discover quality-engineered wheel rims designed for strength, durability, reliability, and performance across commercial, agricultural, and industrial applications.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md transition-colors whitespace-nowrap"
                >
                  Explore Our Products
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#12345A] bg-white border border-[#12345A]/30 hover:border-[#12345A] rounded-md transition-colors whitespace-nowrap"
                >
                  <Phone className="w-4 h-4 text-[#E53935]" />
                  Contact Us
                </Link>
              </div>

              <div className="pt-2 text-xs text-[#202938]/70 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>Trucks</span>
                <span aria-hidden="true">&middot;</span>
                <span>Buses</span>
                <span aria-hidden="true">&middot;</span>
                <span>LCVs</span>
                <span aria-hidden="true">&middot;</span>
                <span>Trailers</span>
                <span aria-hidden="true">&middot;</span>
                <span>Tractors &amp; Agriculture</span>
                <span aria-hidden="true">&middot;</span>
                <span>Industrial Equipment</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-center">
              <div className="w-full h-full bg-white border border-[#BFC8D2]/70 rounded-lg p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-sm">
                <div className="flex-1 flex items-center justify-center py-4">
                  <img
                    src="/assets/brand/nagar-mark.png"
                    alt="NAGAR & COMPANY Heavy-Duty Wheel Rim Emblem"
                    className="w-full max-w-lg h-auto object-contain"
                  />
                </div>
                <div className="grid grid-cols-5 gap-3 pt-5 border-t border-[#BFC8D2]/50">
                  {[
                    { src: '/assets/brand/rim-truck.png', label: 'Truck' },
                    { src: '/assets/brand/rim-bus.png', label: 'Bus' },
                    { src: '/assets/brand/rim-lcv.png', label: 'LCV' },
                    { src: '/assets/brand/rim-agri.png', label: 'Agri' },
                    { src: '/assets/brand/rim-industrial.png', label: 'Industrial' },
                  ].map((item) => (
                    <div key={item.label} className="text-center space-y-1">
                      <div className="aspect-square bg-[#F4F6F8] rounded-md p-1.5 flex items-center justify-center border border-[#BFC8D2]/40">
                        <img
                          src={item.src}
                          alt={`${item.label} wheel rim`}
                          className="w-full h-full object-contain mix-blend-multiply"
                        />
                      </div>
                      <p className="text-[11px] font-semibold text-[#12345A]">{item.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Capability Strip */}
      <section className="bg-white border-b border-[#BFC8D2]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: Factory, title: 'Direct Manufacturer Supply', desc: 'Fixed, transparent pricing straight from our manufacturing line.' },
            { icon: ShieldCheck, title: 'Heavy-Load Tested Steel', desc: 'Built for demanding commercial, agricultural, and yard conditions.' },
            { icon: Truck, title: 'Pan-India Freight Dispatch', desc: 'Reliable palletized transport for single sets and fleet orders.' },
            { icon: CheckCircle2, title: 'Direct Sales Support', desc: `Speak with our team at ${phoneDisplay} for fitment guidance.` },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3.5">
                <Icon className="w-5 h-5 text-[#E53935] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-sans text-sm font-semibold text-[#12345A]">{item.title}</h2>
                  <p className="text-xs text-[#202938]/75 mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Product Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#2878B9]">PRODUCT RANGE</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#12345A] mt-1">
              Commercial, Agricultural &amp; Industrial Categories
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#12345A] hover:text-[#2878B9] whitespace-nowrap"
          >
            View full catalog
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/products?category=${encodeURIComponent(cat.id)}`}
              className="group bg-white border border-[#BFC8D2]/70 rounded-lg overflow-hidden hover:shadow-md transition-shadow flex flex-col"
            >
              <div className="aspect-[16/10] bg-[#F4F6F8] p-6 flex items-center justify-center border-b border-[#BFC8D2]/40">
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-auto object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-105"
                />
              </div>
              <div className="p-5 flex flex-col flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-2xl font-bold text-[#12345A] group-hover:text-[#2878B9] transition-colors">
                    {cat.name}
                  </h3>
                  <span className="font-mono-num text-xs text-[#202938]/65 shrink-0">
                    {cat.product_count ?? 0} models
                  </span>
                </div>
                <p className="text-sm text-[#202938]/75 mt-2 line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#E53935]">
                  Browse category
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="bg-[#F4F6F8] border-y border-[#BFC8D2]/60 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#E53935]">FEATURED CATALOG</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#12345A] mt-1">
                Popular Heavy-Duty Wheel Rims
              </h2>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#12345A] hover:text-[#2878B9] whitespace-nowrap"
            >
              Explore all products
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-96 bg-white border border-[#BFC8D2]/50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Why Choose & Manufacturing Capabilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-5">
          <p className="text-xs font-semibold tracking-wider text-[#2878B9]">
            WHY CHOOSE NAGAR &amp; COMPANY
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#12345A] leading-tight">
            Built Strictly for Commercial, Agricultural &amp; Industrial Strength
          </h2>
          <p className="text-sm sm:text-base text-[#202938]/80 leading-relaxed">
            NAGAR &amp; COMPANY focuses exclusively on heavy-service wheel rims. We supply fleet operators, transport contractors, agricultural dealerships, and industrial yards with consistent fitment geometry, durable surface protection, and reliable order fulfillment.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/manufacturing"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md transition-colors"
            >
              Manufacturing Process
            </Link>
            <Link
              to="/about"
              className="px-5 py-2.5 text-sm font-semibold text-[#12345A] border border-[#12345A]/30 hover:border-[#12345A] rounded-md transition-colors"
            >
              About Our Company
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
          {[
            {
              num: '01',
              title: 'Precision Forming & Welding',
              body: 'Controlled rim rolling, disc pressing, and full-penetration butt welding deliver structural consistency under sustained axle loads.',
            },
            {
              num: '02',
              title: 'Corrosion-Resistant Coatings',
              body: 'Surface cleaning, shot blasting, primer coats, and metallic powder finishes protect wheels against highway brine, mud, and industrial wear.',
            },
            {
              num: '03',
              title: 'Dimensional Quality Checks',
              body: 'Every batch undergoes bolt-pattern PCD verification, centre-bore alignment checks, and radial/lateral runout inspection.',
            },
            {
              num: '04',
              title: 'Reliable Order Tracking',
              body: 'Register online to purchase at fixed prices, choose Razorpay online payment, Cash on Delivery, or bank transfer, and download GST invoices.',
            },
          ].map((step) => (
            <div
              key={step.num}
              className="p-6 bg-[#F4F6F8] border border-[#BFC8D2]/60 rounded-lg space-y-2"
            >
              <span className="font-mono-num text-xs font-semibold text-[#E53935]">
                {step.num}
              </span>
              <h3 className="font-display text-2xl font-bold text-[#12345A]">
                {step.title}
              </h3>
              <p className="text-sm text-[#202938]/80 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Customer Testimonials & CTA */}
      <section className="bg-[#12345A] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-6">
            <blockquote className="p-6 bg-white/5 border border-white/15 rounded-lg space-y-3">
              <p className="text-sm text-white/90 leading-relaxed">
                &ldquo;We shifted our heavy truck fleet replacements to 22.5 x 8.25 tubeless rims from NAGAR &amp; COMPANY. Fitment accuracy on 10-stud axles and coating durability across monsoon routes have been dependable.&rdquo;
              </p>
              <footer className="text-xs text-[#BFC8D2]">
                <strong className="text-white block">Vikram Singh Rathore</strong>
                Fleet Manager &middot; Commercial Roadlines
              </footer>
            </blockquote>
            <blockquote className="p-6 bg-white/5 border border-white/15 rounded-lg space-y-3">
              <p className="text-sm text-white/90 leading-relaxed">
                &ldquo;Consistent supply of tractor rear W10 x 28 rims and trailer rims with clear SKU specifications and fast dispatch makes ordering for our agricultural yard straightforward.&rdquo;
              </p>
              <footer className="text-xs text-[#BFC8D2]">
                <strong className="text-white block">Harish Patel</strong>
                Proprietor &middot; Agro Implements Supply
              </footer>
            </blockquote>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold tracking-wider text-[#BFC8D2]">BULK &amp; FLEET ORDERS</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
              Need Specific PCD, Width or Industrial Rim Fitment?
            </h2>
            <p className="text-sm text-[#BFC8D2] leading-relaxed">
              Call our sales team directly at <span className="font-mono-num text-white">{phoneDisplay}</span> or submit your rim requirement through our contact form.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/contact"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#E53935] hover:bg-red-700 rounded-md transition-colors"
              >
                Request Sales Assistance
              </Link>
              <Link
                to="/products"
                className="px-5 py-2.5 text-sm font-semibold text-white border border-white/30 hover:bg-white/10 rounded-md transition-colors"
              >
                Shop Catalog
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck, Target } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function AboutPage() {
  const { categories, config } = useStore();

  return (
    <div className="bg-white">
      <section className="bg-[#F4F6F8] border-b border-[#BFC8D2]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold tracking-wider text-[#E53935]">
              ABOUT {config?.company_name || 'NAGAR & COMPANY'}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#12345A] leading-tight">
              Dedicated Manufacturer &amp; Supplier of Heavy-Service Wheel Rims
            </h1>
            <p className="text-base text-[#202938]/80 leading-relaxed max-w-2xl">
              {config?.company_name || 'NAGAR & COMPANY'} manufactures and supplies dependable steel wheel rims for commercial transport, heavy haulage, agricultural machinery, and industrial material-handling applications. Our focus is simple: deliver stronger, safer, and longer-lasting wheel assemblies backed by honest specifications and reliable supply.
            </p>
            <div className="pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md transition-colors"
              >
                Explore Our Wheel Rims
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#BFC8D2]/70 rounded-lg p-8 flex items-center justify-center">
            <img
              src="/assets/brand/nagar-logo.png"
              alt="NAGAR & COMPANY"
              className="w-full max-w-md h-auto object-contain"
            />
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="p-8 bg-[#F4F6F8] border border-[#BFC8D2]/60 rounded-lg space-y-3">
          <Target className="w-6 h-6 text-[#E53935]" />
          <h2 className="font-display text-3xl font-bold text-[#12345A]">Our Mission</h2>
          <p className="text-sm sm:text-base text-[#202938]/80 leading-relaxed">
            To manufacture structurally sound, accurately fitted wheel rims for commercial fleets, agricultural operators, and industrial equipment users — supported by transparent fixed pricing, responsive customer communication, and dependable dispatch.
          </p>
        </div>

        <div className="p-8 bg-[#F4F6F8] border border-[#BFC8D2]/60 rounded-lg space-y-3">
          <ShieldCheck className="w-6 h-6 text-[#2878B9]" />
          <h2 className="font-display text-3xl font-bold text-[#12345A]">Our Vision</h2>
          <p className="text-sm sm:text-base text-[#202938]/80 leading-relaxed">
            To be a trusted long-term wheel-rim supply partner across India, recognized for consistent build quality across trucks, buses, LCVs, trailers, tractors, and industrial equipment.
          </p>
        </div>
      </section>

      <section className="bg-[#F4F6F8] border-y border-[#BFC8D2]/60 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="text-xs font-semibold tracking-wider text-[#2878B9]">PRODUCT SPECIALIZATION</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#12345A] mt-1">
              Categories We Manufacture &amp; Supply
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/products?category=${encodeURIComponent(cat.id)}`}
                className="bg-white border border-[#BFC8D2]/70 rounded-lg p-5 flex items-center gap-4 hover:shadow-sm transition-shadow"
              >
                <div className="w-20 h-20 bg-[#F4F6F8] rounded-md p-2 shrink-0 flex items-center justify-center">
                  <img
                    src={cat.image_url}
                    alt={cat.name}
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-[#12345A]">{cat.name}</h3>
                  <p className="text-xs text-[#202938]/70 line-clamp-2 mt-1">{cat.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#12345A] mb-8">
          Core Company Strengths
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            'Focused exclusively on commercial, heavy, agricultural, and industrial wheel rims',
            'Clear technical specification sheets including PCD, offset, centre bore, and material grade',
            'Direct single-vendor ordering with fixed pricing and GST invoice generation',
            'Flexible online and offline payment options with order tracking from confirmation to dispatch',
            'Dedicated phone and WhatsApp sales assistance for fleet and dealer fitment enquiries',
            'Consistent protective finishing suitable for Indian highway, rural, and industrial environments',
          ].map((strength) => (
            <div key={strength} className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#E53935] shrink-0 mt-0.5" />
              <p className="text-sm sm:text-base text-[#202938]/85">{strength}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

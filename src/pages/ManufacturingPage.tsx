import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

const STAGES = [
  {
    num: '01',
    title: 'Raw Material Selection',
    description:
      'High-tensile rolled steel sections and heavy-gauge plate stock are selected according to rim category, target axle load, and dimensional wall-thickness requirements.',
    detail: 'Steel coils, heavy discs & lock-ring profiles',
  },
  {
    num: '02',
    title: 'Rim Forming & Disc Pressing',
    description:
      'Rim barrels are accurately rolled, flared, and calibrated to exact diameter and bead-seat profiles while centre discs are formed with clean ventilation holes and bolt-hole pitches.',
    detail: 'Drop-centre, multi-piece & W-profile barrels',
  },
  {
    num: '03',
    title: 'Precision Welding & Assembly',
    description:
      'Butt-welding joins the rim band seamlessly before the formed centre disc is aligned concentrically and welded to achieve proper offset and structural rigidity.',
    detail: 'Controlled bead alignment & concentricity',
  },
  {
    num: '04',
    title: 'Quality Inspection',
    description:
      'Completed rims undergo dimensional verification covering PCD bolt spacing, centre-bore diameter, bead seating, weld integrity, and radial/lateral runout checking.',
    detail: 'Dimensional & runout inspection checkpoints',
  },
  {
    num: '05',
    title: 'Surface Preparation & Finishing',
    description:
      'Wheels are cleaned, surface-conditioned, primed for corrosion resistance, and finished in protective industrial coatings designed to endure road grit, moisture, and field exposure.',
    detail: 'Primer coat & durable metallic finish',
  },
  {
    num: '06',
    title: 'Packaging & Dispatch',
    description:
      'Finished wheel rims are labelled by SKU and specification, stacked securely to prevent edge transit damage, and dispatched to fleet operators, dealers, and industrial yards.',
    detail: 'Protected freight-ready packing',
  },
];

export function ManufacturingPage() {
  return (
    <div className="bg-white">
      <section className="bg-[#12345A] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold tracking-wider text-[#BFC8D2]">
              MANUFACTURING &amp; QUALITY ASSURANCE
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight">
              Engineered Process for Reliable Heavy-Duty Wheel Rims
            </h1>
            <p className="text-sm sm:text-base text-[#BFC8D2] leading-relaxed max-w-2xl">
              From material preparation through dimensional inspection and protective finishing, every step at NAGAR &amp; COMPANY is structured around consistent strength, fitment accuracy, and service longevity across commercial, agricultural, and industrial equipment.
            </p>
          </div>
          <div className="lg:col-span-5 bg-white rounded-lg p-6 grid grid-cols-3 gap-4">
            {[
              { src: '/assets/brand/rim-truck.png', label: 'Truck & Trailer' },
              { src: '/assets/brand/rim-agri.png', label: 'Agricultural' },
              { src: '/assets/brand/rim-industrial.png', label: 'Industrial' },
            ].map((item) => (
              <div key={item.label} className="text-center space-y-1.5">
                <div className="aspect-square bg-[#F4F6F8] rounded-md p-2 flex items-center justify-center">
                  <img
                    src={item.src}
                    alt={item.label}
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                </div>
                <p className="text-[11px] font-semibold text-[#12345A]">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-10">
          <p className="text-xs font-semibold tracking-wider text-[#2878B9]">PRODUCTION WORKFLOW</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#12345A] mt-1">
            Six-Stage Manufacturing &amp; Inspection Sequence
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {STAGES.map((stage) => (
            <div
              key={stage.num}
              className="p-6 bg-[#F4F6F8] border border-[#BFC8D2]/70 rounded-lg flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <span className="font-mono-num text-xs font-bold text-[#E53935]">
                  Stage {stage.num}
                </span>
                <h3 className="font-display text-2xl font-bold text-[#12345A]">
                  {stage.title}
                </h3>
                <p className="text-sm text-[#202938]/80 leading-relaxed">{stage.description}</p>
              </div>
              <p className="text-xs font-medium text-[#2878B9] pt-3 border-t border-[#BFC8D2]/60">
                {stage.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#F4F6F8] border-y border-[#BFC8D2]/60 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#12345A]">
              Quality Assurance Checkpoints
            </h2>
            <p className="text-sm text-[#202938]/80 leading-relaxed">
              Every wheel rim series supplied through our catalog lists only verified dimensional and compatibility data provided by our production records.
            </p>
            <ul className="space-y-2.5 pt-2">
              {[
                'Rim diameter, width, and bead-seat profile verification',
                'Bolt-hole PCD and centre-bore alignment accuracy',
                'Weld seam visual and structural integrity review',
                'Surface coating adhesion and finish consistency check',
                'Match-pairing of multi-piece rims with side and lock rings',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#202938]/85">
                  <CheckCircle2 className="w-4 h-4 text-[#E53935] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 bg-white border border-[#BFC8D2]/70 rounded-lg p-8 space-y-4">
            <h3 className="font-display text-2xl font-bold text-[#12345A]">
              Require Bulk Supply or Technical Drawings?
            </h3>
            <p className="text-sm text-[#202938]/80 leading-relaxed">
              Share your required rim dimensions, bolt pattern, vehicle type, and order quantity with our sales team for direct manufacturer coordination.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md transition-colors"
              >
                Contact Sales Team
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/products"
                className="px-5 py-2.5 text-sm font-semibold text-[#12345A] border border-[#12345A]/30 rounded-md hover:bg-[#F4F6F8]"
              >
                Browse Products
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

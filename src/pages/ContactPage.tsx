import { useState, type FormEvent } from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import { useStore } from '../context/StoreContext';

export function ContactPage() {
  const { config, notify } = useStore();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [error, setError] = useState('');

  const phoneDisplay = config?.phone || '+91 8302666504';
  const emailDisplay = config?.email || 'sales@nagarcompany.in';
  const whatsappDigits = (config?.whatsapp || '918302666504').replace(/[^0-9]/g, '');
  const addressDisplay = `${config?.address || 'Industrial Area, Transport & Engineering Hub'}, ${config?.city || 'Jaipur'}, ${config?.state || 'Rajasthan'} - ${config?.pincode || '302013'}`;
  const mapsQuery = encodeURIComponent(config?.maps_embed_query || `${config?.city || 'Jaipur'}, ${config?.state || 'Rajasthan'}, India`);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSubmittedMsg('');
    try {
      const res = await api.submitContact({
        name: form.name,
        email: form.email,
        phone: form.phone,
        company: form.company || undefined,
        subject: form.subject,
        message: form.message,
      });
      setSubmittedMsg(res.message);
      notify('Enquiry submitted successfully.', 'success');
      setForm({ name: '', email: '', phone: '', company: '', subject: '', message: '' });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F4F6F8] min-h-screen">
      <div className="bg-white border-b border-[#BFC8D2]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <p className="text-xs font-semibold tracking-wider text-[#E53935]">GET IN TOUCH</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#12345A] mt-1">
            Contact NAGAR &amp; COMPANY
          </h1>
          <p className="text-sm sm:text-base text-[#202938]/75 mt-2 max-w-2xl">
            Reach our sales team for product fitment assistance, bulk commercial fleet orders, agricultural dealership inquiries, or industrial rim supply.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Contact Details + Map */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-6 space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#12345A]">Sales &amp; Dispatch Desk</h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#E53935] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#12345A]">Phone</p>
                  <a
                    href={`tel:${phoneDisplay.replace(/\s+/g, '')}`}
                    className="font-mono-num text-[#202938]/85 hover:text-[#2878B9]"
                  >
                    {phoneDisplay}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#2878B9] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#12345A]">Email</p>
                  <a href={`mailto:${emailDisplay}`} className="text-[#202938]/85 hover:text-[#2878B9]">
                    {emailDisplay}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#12345A] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#12345A]">Business Address</p>
                  <p className="text-[#202938]/80 leading-relaxed">{addressDisplay}</p>
                </div>
              </div>
            </div>

            <a
              href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent('Hello NAGAR & COMPANY, I would like to discuss a wheel rim order.')}`}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Chat on WhatsApp
            </a>
          </div>

          <div className="bg-white border border-[#BFC8D2]/70 rounded-lg overflow-hidden">
            <iframe
              title="NAGAR & COMPANY Location Map"
              src={`https://maps.google.com/maps?q=${mapsQuery}&t=&z=12&ie=UTF8&iwloc=&output=embed`}
              className="w-full h-64 border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-[#BFC8D2]/70 rounded-lg p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="font-display text-3xl font-bold text-[#12345A]">Send an Enquiry</h2>
              <p className="text-xs text-[#202938]/70 mt-1">
                Submissions are stored directly in our admin dashboard and dispatched to our sales team.
              </p>
            </div>

            {submittedMsg && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 rounded-md">
                {submittedMsg}
              </div>
            )}
            {error && (
              <div className="p-4 bg-red-50 border border-[#E53935]/40 text-sm text-[#E53935] rounded-md">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#12345A]">Full Name *</label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#12345A]">Mobile Number *</label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="10-digit mobile number"
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#12345A]">Email Address *</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#12345A]">Company / Fleet Name</label>
                <input
                  type="text"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#12345A]">Subject *</label>
              <input
                required
                type="text"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="e.g. Bulk quotation for 22.5 x 8.25 truck rims"
                className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#12345A]">Message *</label>
              <textarea
                required
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Mention vehicle type, rim size, PCD, quantity, and delivery city..."
                className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Enquiry'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

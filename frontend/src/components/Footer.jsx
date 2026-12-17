import { Link } from 'react-router-dom';
import { Hammer, HeartHandshake } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2 text-[#7C2D12] font-display font-bold text-xl">
            <Hammer className="w-5 h-5 text-[#C2410C]" /> HunarHub
          </div>
          <p className="text-sm text-stone-600 mt-2 leading-relaxed">
            Empowering India&apos;s cobblers, kumhars, tailors, artisans, and local vendors with direct
            digital discovery, service bookings, and handmade sales.
          </p>
        </div>
        <div>
          <h4 className="font-bold text-sm text-stone-900 mb-3">Quick Links</h4>
          <div className="flex flex-col gap-2 text-sm text-stone-600">
            <Link to="/browse" className="hover:text-[#C2410C]">Browse Micro-Entrepreneurs</Link>
            <Link to="/products" className="hover:text-[#C2410C]">Handmade Product Marketplace</Link>
            <Link to="/register" className="hover:text-[#C2410C]">Register as Entrepreneur</Link>
          </div>
        </div>
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-[#9A3412] font-bold text-sm">
            <HeartHandshake className="w-4 h-4" /> Zero Middlemen Guarantee
          </div>
          <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
            100% direct Cash on Delivery &amp; Pay on Service bookings directly supporting local
            households and craftspeople across India.
          </p>
        </div>
      </div>
      <div className="border-t border-stone-100 py-4 text-center text-xs text-stone-500">
        HunarHub — Digital Marketplace for Local Micro-Entrepreneurs · All Prices in INR (₹)
      </div>
    </footer>
  );
}

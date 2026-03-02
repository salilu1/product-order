"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  MessageSquare,
  Clock,
  Send,
  Globe,
} from "lucide-react";

export default function ContactPage() {
  const contactMethods = [
    {
      icon: <Mail className="w-6 h-6 text-blue-600" />,
      label: "Email Support",
      value: "support@merkato.com",
      description: "Response within 24 hours",
    },
    {
      icon: <Phone className="w-6 h-6 text-emerald-600" />,
      label: "Phone / Telegram",
      value: "+251 900 000 000",
      description: "Mon-Fri, 8am - 6pm",
    },
    {
      icon: <MapPin className="w-6 h-6 text-rose-600" />,
      label: "Main Office",
      value: "Addis Ababa, Ethiopia",
      description: "Bole, Edna Mall Area",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FDFDFD] relative overflow-hidden">
      {/* Aesthetic Background */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-50/50 rounded-full blur-[120px] -z-10" />

      <div className="max-w-6xl mx-auto px-6 py-14 lg:py-20">
        {/* Navigation */}
        <Link
          href="/"
          className="group inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-slate-400 hover:text-slate-900 transition-all mb-12"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Return to Shopping
        </Link>

        <div className="grid lg:grid-cols-12 gap-16">
          {/* Left Column: Info & Methods */}
          <div className="lg:col-span-5 space-y-12">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-100 rounded-full mb-6">
                <MessageSquare size={12} className="text-blue-600" />
                <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">
                  Customer Care
                </span>
              </div>
              <h1 className="text-5xl md:text-6xl font-black text-slate-900 tracking-tighter leading-[0.9] mb-6">
                Get in <br /> <span className="text-blue-600">touch.</span>
              </h1>
              <p className="text-slate-500 font-medium text-lg leading-relaxed">
                Have a question about a product or a recent order? Our team is
                standing by to assist you.
              </p>
            </div>

            <div className="space-y-6">
              {contactMethods.map((method, i) => (
                <div
                  key={i}
                  className="group flex items-start gap-5 p-4 rounded-[2rem] hover:bg-white hover:shadow-xl hover:shadow-slate-100 transition-all duration-300 border border-transparent hover:border-slate-50"
                >
                  <div className="bg-slate-50 p-4 rounded-2xl group-hover:scale-110 transition-transform">
                    {method.icon}
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      {method.label}
                    </p>
                    <p className="text-slate-900 font-bold text-lg">
                      {method.value}
                    </p>
                    <p className="text-slate-400 text-xs font-medium mt-1">
                      {method.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-8 bg-slate-900 rounded-[2.5rem] text-white relative overflow-hidden">
              <Clock className="absolute -right-4 -bottom-4 w-32 h-32 text-white/5" />
              <p className="text-sm font-bold opacity-60 uppercase tracking-widest mb-2">
                Instant Help
              </p>
              <p className="text-lg font-medium leading-snug">
                For the fastest response, reach out via our Telegram channel.
              </p>
            </div>
          </div>

          {/* Right Column: Contact Form Card */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-[3rem] border border-slate-100 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.06)] p-8 md:p-12 relative">
              <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">
                      Your Name
                    </label>
                    <input
                      type="text"
                      placeholder="Abebe Kebede"
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-600 focus:bg-white transition-all font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="abebe@example.com"
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-600 focus:bg-white transition-all font-medium"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">
                    Subject
                  </label>
                  <select className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-600 focus:bg-white transition-all font-medium appearance-none">
                    <option>Order Status Inquiry</option>
                    <option>Product Question</option>
                    <option>Payment Issue (Chapa)</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">
                    How can we help?
                  </label>
                  <textarea
                    rows={5}
                    placeholder="Tell us more about your inquiry..."
                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-600 focus:bg-white transition-all font-medium resize-none"
                  />
                </div>

                <button className="w-full group flex items-center justify-center gap-3 bg-slate-900 hover:bg-blue-600 text-white font-black py-5 rounded-2xl transition-all active:scale-[0.98] shadow-xl shadow-slate-200">
                  Send Message
                  <Send className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </button>
              </form>
            </div>

            {/* Trust Badges */}
            <div className="mt-12 flex flex-wrap justify-center gap-8 opacity-40 grayscale hover:grayscale-0 transition-all">
              <div className="flex items-center gap-2 font-black text-slate-900">
                <Globe size={20} /> GLOBAL SHIPPING
              </div>
              <div className="flex items-center gap-2 font-black text-slate-900">
                <Mail size={20} /> 24/7 SUPPORT
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

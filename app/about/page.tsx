"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ShieldCheck,
  Zap,
  Heart,
  Globe,
  CreditCard,
  CheckCircle2,
} from "lucide-react";

export default function AboutPage() {
  const values = [
    {
      icon: <Zap className="w-6 h-6 text-amber-500" />,
      title: "Fast Processing",
      description:
        "We value your time. Orders are processed instantly to ensure the quickest delivery possible.",
    },
    {
      icon: <ShieldCheck className="w-6 h-6 text-blue-500" />,
      title: "Secure Payments",
      description:
        "Partnered with Chapa to provide world-class encryption for every transaction you make.",
    },
    {
      icon: <Heart className="w-6 h-6 text-rose-500" />,
      title: "Customer First",
      description:
        "Our support team is dedicated to making your shopping experience smooth and enjoyable.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FDFDFD]">
      {/* Subtle Background Elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[500px] bg-gradient-to-b from-blue-50/50 to-transparent -z-10 blur-3xl" />

      <div className="max-w-5xl mx-auto px-6 py-14 lg:py-20">
        {/* Navigation */}
        <Link
          href="/"
          className="group inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-400 hover:text-slate-900 transition-all mb-12"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Store
        </Link>

        {/* Hero Section */}
        <div className="mb-20 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-100 rounded-full shadow-sm mb-6 animate-in fade-in slide-in-from-bottom-4">
            <Globe className="w-4 h-4 text-blue-600" />
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
              Based in Ethiopia
            </span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter mb-8 leading-[0.9]">
            We’re redefining <br />
            <span className="text-blue-600 italic font-serif pr-4">
              Merkato
            </span>
            Shopping.
          </h1>
          <p className="max-w-2xl text-lg md:text-xl text-slate-500 font-medium leading-relaxed">
            Welcome to the future of Ethiopian e-commerce. We focus on
            delivering premium products through a seamless, high-tech interface
            designed for you.
          </p>
        </div>

        {/* Core Values Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-20">
          {values.map((value, index) => (
            <div
              key={index}
              className="group p-8 bg-white border border-slate-100 rounded-[2.5rem] shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
            >
              <div className="bg-slate-50 w-14 h-14 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                {value.icon}
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">
                {value.title}
              </h3>
              <p className="text-slate-500 text-sm leading-relaxed font-medium">
                {value.description}
              </p>
            </div>
          ))}
        </div>

        {/* Trust Section / Chapa Highlight */}
        <div className="bg-slate-900 rounded-[3rem] p-8 md:p-16 text-white relative overflow-hidden">
          <div className="relative z-10 grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-black mb-6 leading-tight">
                Securely Integrated <br /> with Chapa.
              </h2>
              <div className="space-y-4">
                {[
                  "Bank-level encryption standards",
                  "Support for Telebirr, CBEBirr, & Cards",
                  "Instant payment verification",
                ].map((text, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span className="text-slate-300 font-medium">{text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-center lg:items-end justify-center">
              <div className="bg-white/10 backdrop-blur-md border border-white/10 p-8 rounded-[2rem] text-center w-full max-w-xs">
                <CreditCard className="w-12 h-12 text-blue-400 mx-auto mb-4" />
                <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">
                  Payment Provider
                </p>
                <p className="text-2xl font-black italic">CHAPA</p>
              </div>
            </div>
          </div>

          {/* Background Decoration */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/20 rounded-full blur-[80px] -mr-32 -mt-32" />
        </div>

        {/* Mission Footer */}
        <div className="mt-20 text-center">
          <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4">
            Our Mission
          </p>
          <p className="text-2xl md:text-3xl font-bold text-slate-800 max-w-3xl mx-auto leading-relaxed">
            &quot;To make shopping in Ethiopia{" "}
            <span className="text-blue-600">smooth, safe, and enjoyable</span>{" "}
            for every single customer.&quot;
          </p>
        </div>
      </div>
    </div>
  );
}

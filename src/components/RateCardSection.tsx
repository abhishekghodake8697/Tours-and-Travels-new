"use client";

import {
  Tag,
  CheckCircle2,
  FileText,
  Info,
} from "lucide-react";
import { RateConfig, Bus, BusinessInfo } from "@/types";
import { FareCalculator } from "./FareCalculator";

interface RateCardSectionProps {
  rates: RateConfig;
  buses: Bus[];
  business: BusinessInfo;
}

export function RateCardSection({
  rates,
  buses,
  business,
}: RateCardSectionProps) {
  return (
    <section id="rates" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      {/* Section Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-400 text-xs font-bold uppercase tracking-wider">
          <Tag className="w-3.5 h-3.5" />
          <span>Transparent Tariff</span>
        </div>
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
          Clear, Honest Rates With Zero Hidden Surprises
        </h2>
        <p className="text-sm sm:text-base text-slate-300">
          Simple per-KM pricing with no hidden charges. All vehicles come with professional highway drivers included.
        </p>
      </div>

      {/* Interactive Live Fare Calculator */}
      <FareCalculator rates={rates} buses={buses} business={business} />

      {/* Terms & Important Disclaimers */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 space-y-4">
        <div className="flex items-center gap-2 text-amber-400 font-extrabold text-sm uppercase tracking-wider">
          <FileText className="w-4 h-4" />
          <span>Billing Terms &amp; Transparent Conditions</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-300">
          {rates.terms.map((term, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
              <span>{term}</span>
            </div>
          ))}
        </div>

        <div className="p-3 rounded-xl bg-amber-400/5 border border-amber-400/20 text-xs text-amber-300/90 flex items-start gap-2 mt-4">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{rates.notes}</span>
        </div>
      </div>
    </section>
  );
}

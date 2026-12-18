function svgDataUri(body: string, bg = "#f8f7f4"): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 135" fill="none"><rect width="240" height="135" rx="8" fill="${bg}"/>${body}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const THUMBNAILS = {
  navbar: svgDataUri(
    `<rect x="16" y="48" width="208" height="38" rx="6" fill="#ffffff" stroke="#cfccc3"/>
     <rect x="28" y="61" width="36" height="12" rx="3" fill="#111318"/>
     <rect x="86" y="64" width="20" height="6" rx="3" fill="#94a3b8"/>
     <rect x="114" y="64" width="20" height="6" rx="3" fill="#94a3b8"/>
     <rect x="142" y="64" width="20" height="6" rx="3" fill="#94a3b8"/>
     <rect x="176" y="59" width="36" height="16" rx="4" fill="#e04826"/>`
  ),
  hero: svgDataUri(
    `<rect x="22" y="26" width="54" height="8" rx="4" fill="#e04826"/>
     <rect x="22" y="42" width="166" height="14" rx="4" fill="#f8fafc"/>
     <rect x="22" y="62" width="128" height="14" rx="4" fill="#f8fafc"/>
     <rect x="22" y="84" width="144" height="7" rx="3.5" fill="#94a3b8"/>
     <rect x="22" y="100" width="64" height="16" rx="4" fill="#e04826"/>
     <rect x="94" y="100" width="54" height="16" rx="4" stroke="#64748b"/>`,
    "#111318"
  ),
  splitFeature: svgDataUri(
    `<rect x="18" y="28" width="44" height="7" rx="3.5" fill="#e04826"/>
     <rect x="18" y="42" width="84" height="10" rx="3" fill="#111318"/>
     <rect x="18" y="58" width="90" height="6" rx="3" fill="#94a3b8"/>
     <rect x="18" y="70" width="76" height="6" rx="3" fill="#94a3b8"/>
     <rect x="18" y="86" width="54" height="14" rx="4" fill="#111318"/>
     <rect x="128" y="24" width="94" height="86" rx="6" fill="#efede7" stroke="#cfccc3"/>
     <path d="M138 92 L162 62 L182 82 L198 66 L212 92 Z" fill="#cbd5e1"/>`
  ),
  metrics: svgDataUri(
    `<rect x="20" y="22" width="72" height="7" rx="3.5" fill="#94a3b8"/>
     <rect x="20" y="38" width="60" height="72" rx="6" fill="#f8f7f4" stroke="#cfccc3"/>
     <rect x="90" y="38" width="60" height="72" rx="6" fill="#f8f7f4" stroke="#cfccc3"/>
     <rect x="160" y="38" width="60" height="72" rx="6" fill="#f8f7f4" stroke="#cfccc3"/>
     <rect x="30" y="52" width="38" height="14" rx="3" fill="#111318"/>
     <rect x="100" y="52" width="38" height="14" rx="3" fill="#e04826"/>
     <rect x="170" y="52" width="38" height="14" rx="3" fill="#111318"/>`,
    "#ffffff"
  ),
  featureGrid: svgDataUri(
    `<rect x="20" y="20" width="96" height="10" rx="3" fill="#111318"/>
     <rect x="20" y="42" width="60" height="72" rx="6" fill="#ffffff" stroke="#cfccc3"/>
     <rect x="90" y="42" width="60" height="72" rx="6" fill="#ffffff" stroke="#cfccc3"/>
     <rect x="160" y="42" width="60" height="72" rx="6" fill="#ffffff" stroke="#cfccc3"/>
     <circle cx="34" cy="56" r="6" fill="#e04826"/>
     <circle cx="104" cy="56" r="6" fill="#111318"/>
     <circle cx="174" cy="56" r="6" fill="#13734d"/>`
  ),
  pricing: svgDataUri(
    `<rect x="66" y="18" width="108" height="10" rx="3" fill="#111318"/>
     <rect x="20" y="38" width="60" height="78" rx="6" fill="#ffffff" stroke="#cfccc3"/>
     <rect x="90" y="34" width="60" height="84" rx="6" fill="#111318" stroke="#e04826" stroke-width="1.5"/>
     <rect x="160" y="38" width="60" height="78" rx="6" fill="#ffffff" stroke="#cfccc3"/>
     <rect x="102" y="96" width="36" height="12" rx="3" fill="#e04826"/>`
  ),
  testimonial: svgDataUri(
    `<rect x="28" y="24" width="184" height="87" rx="8" fill="#ffffff" stroke="#cfccc3"/>
     <rect x="44" y="38" width="46" height="8" rx="4" fill="#e04826"/>
     <rect x="44" y="56" width="152" height="9" rx="3" fill="#111318"/>
     <rect x="44" y="71" width="128" height="9" rx="3" fill="#111318"/>
     <circle cx="52" cy="94" r="8" fill="#1e293b"/>
     <rect x="66" y="90" width="56" height="8" rx="3" fill="#64748b"/>`
  ),
  faq: svgDataUri(
    `<rect x="24" y="18" width="84" height="10" rx="3" fill="#111318"/>
     <rect x="24" y="38" width="192" height="22" rx="5" fill="#ffffff" stroke="#cfccc3"/>
     <rect x="24" y="66" width="192" height="22" rx="5" fill="#ffffff" stroke="#cfccc3"/>
     <rect x="24" y="94" width="192" height="22" rx="5" fill="#ffffff" stroke="#cfccc3"/>`
  ),
  richText: svgDataUri(
    `<rect x="34" y="24" width="58" height="7" rx="3.5" fill="#e04826"/>
     <rect x="34" y="40" width="172" height="11" rx="3" fill="#111318"/>
     <rect x="34" y="59" width="160" height="7" rx="3" fill="#64748b"/>
     <rect x="34" y="72" width="168" height="7" rx="3" fill="#64748b"/>
     <rect x="34" y="85" width="122" height="7" rx="3" fill="#64748b"/>
     <rect x="34" y="98" width="90" height="7" rx="3" fill="#94a3b8"/>`
  ),
  callout: svgDataUri(
    `<rect x="20" y="34" width="200" height="66" rx="8" fill="#e04826"/>
     <rect x="36" y="50" width="110" height="12" rx="3" fill="#ffffff"/>
     <rect x="36" y="68" width="90" height="7" rx="3" fill="#fdebe6"/>
     <rect x="156" y="56" width="48" height="22" rx="4" fill="#111318"/>`
  ),
  divider: svgDataUri(
    `<line x1="20" y1="67" x2="220" y2="67" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6 4"/>
     <rect x="92" y="59" width="56" height="16" rx="4" fill="#f8f7f4" stroke="#cfccc3"/>`
  ),
  footer: svgDataUri(
    `<rect x="20" y="36" width="60" height="12" rx="3" fill="#ffffff"/>
     <rect x="20" y="56" width="90" height="7" rx="3" fill="#94a3b8"/>
     <rect x="140" y="38" width="22" height="6" rx="3" fill="#cbd5e1"/>
     <rect x="170" y="38" width="22" height="6" rx="3" fill="#cbd5e1"/>
     <rect x="200" y="38" width="20" height="6" rx="3" fill="#cbd5e1"/>
     <line x1="20" y1="86" x2="220" y2="86" stroke="#334155"/>
     <rect x="20" y="96" width="84" height="6" rx="3" fill="#64748b"/>`,
    "#111318"
  ),
  featureCard: svgDataUri(
    `<rect x="48" y="20" width="144" height="95" rx="8" fill="#ffffff" stroke="#cfccc3"/>
     <circle cx="70" cy="42" r="9" fill="#e04826"/>
     <rect x="61" y="62" width="96" height="10" rx="3" fill="#111318"/>
     <rect x="61" y="80" width="112" height="7" rx="3" fill="#64748b"/>
     <rect x="61" y="93" width="88" height="7" rx="3" fill="#64748b"/>`
  ),
  pricingCard: svgDataUri(
    `<rect x="58" y="16" width="124" height="103" rx="8" fill="#111318" stroke="#e04826" stroke-width="1.5"/>
     <rect x="74" y="30" width="50" height="7" rx="3" fill="#ff9c84"/>
     <rect x="74" y="45" width="70" height="16" rx="3" fill="#ffffff"/>
     <rect x="74" y="70" width="88" height="6" rx="3" fill="#94a3b8"/>
     <rect x="74" y="90" width="92" height="16" rx="4" fill="#e04826"/>`
  ),
  faqItem: svgDataUri(
    `<rect x="24" y="30" width="192" height="74" rx="8" fill="#ffffff" stroke="#cfccc3"/>
     <rect x="40" y="46" width="140" height="10" rx="3" fill="#111318"/>
     <rect x="40" y="66" width="160" height="7" rx="3" fill="#64748b"/>
     <rect x="40" y="79" width="126" height="7" rx="3" fill="#64748b"/>`
  ),
};

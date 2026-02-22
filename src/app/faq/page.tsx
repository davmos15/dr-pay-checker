import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'FAQ — Dr PayChecker',
  description: 'Frequently asked questions about Dr PayChecker — the free EBA pay verification tool for Australian hospital doctors.',
};

const faqs = [
  {
    q: 'What EBAs are supported?',
    a: 'We currently support the Doctors in Training (VPHS) - AMA - Single Interest Employers Agreement 2022-2026 (Victoria), with rates effective from 1 March 2025. More EBAs will be added over time. If your EBA isn\'t listed, you can upload custom rates.',
  },
  {
    q: 'Is my data safe?',
    a: 'Absolutely. All processing happens entirely in your browser using client-side JavaScript. Your payslip data, shift information, personal details, and any uploaded files are never sent to any server, never stored anywhere, and never transmitted over the internet. When you close the tab, all data is gone.',
  },
  {
    q: 'How accurate is this?',
    a: 'Our calculation engine implements the key EBA clauses including ordinary hours, weekly overtime, shift penalties (with Friday pro-rata), night duty allowance, Friday PM penalty, weekend penalties, public holiday loading, on-call allowances, CME allowances, and meal allowances. It has been verified against real payslips. However, it may not account for every individual arrangement, workplace-specific agreements, or very recent EBA amendments.',
  },
  {
    q: 'What if I find a discrepancy?',
    a: 'First, double-check your shift entries are correct. Then contact your payroll department or medical workforce unit with the specific line items that don\'t match. You can use the Print/Save feature to create a PDF of your results. For further advice, contact your union (e.g., AMA Victoria).',
  },
  {
    q: 'How does overtime work?',
    a: 'Under this EBA, overtime is calculated on a WEEKLY basis — not per day. A 10-hour rostered shift does not trigger daily overtime. Only when your total hours for the week exceed your ordinary hours (38h for HMO/MO/SMO, 43h for Registrar) does overtime apply. Overtime is attributed to the last shift(s) of the week.',
  },
  {
    q: 'What is the highest-penalty rule?',
    a: 'Clause 42.7(d) states that where a doctor is entitled to more than one penalty for the same hours, only the higher-value penalty is payable. For example, if an hour qualifies for both overtime (150%) and night duty (25%), only the overtime is paid. Our engine automatically applies this rule.',
  },
  {
    q: 'How does the Friday shift penalty work?',
    a: 'For Friday shifts, the afternoon shift penalty (flat $ per shift) is pro-rated based on the proportion of ordinary hours that fall before 6pm. For example, if you work 14:00–22:30 (8.5h ordinary) on Friday, 4 hours are before 6pm, so you get 4/8.5 ≈ 47% of the full shift penalty.',
  },
  {
    q: 'What if my classification changes mid-fortnight?',
    a: 'The tool supports different classifications for Week 1 and Week 2. In Step 1, uncheck "Same classification for Week 2" and select the appropriate classification for each week. Each week\'s hours will be calculated at the respective rate.',
  },
  {
    q: 'Who built this?',
    a: 'Dr PayChecker was built by a fellow doctor who got tired of manually checking payslips against the EBA. It\'s a free, independent project not affiliated with any hospital, health service, government body, or union.',
  },
  {
    q: 'Can I contribute or report a bug?',
    a: 'Yes! Email us at feedback@drpaychecker.com with any issues, suggestions, or if you\'d like to contribute data for additional EBAs.',
  },
];

export default function FAQPage() {
  return (
    <div className="py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-[#1e3a5f] mb-8">Frequently Asked Questions</h1>

        <div className="space-y-4">
          {faqs.map((item) => (
            <details key={item.q} className="bg-white border border-gray-200 rounded-lg group">
              <summary className="px-5 py-4 cursor-pointer font-medium text-[#1e3a5f] hover:bg-gray-50 list-none flex items-center justify-between">
                {item.q}
                <svg className="w-5 h-5 text-gray-400 group-open:rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </summary>
              <p className="px-5 pb-4 text-gray-600 text-sm leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}

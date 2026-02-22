import Link from 'next/link';

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-to-b from-[#1e3a5f] to-[#2a5080] text-white py-16 md:py-24">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-5xl font-bold leading-tight mb-4">
            Are you being paid correctly?
          </h1>
          <p className="text-lg md:text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Upload your payslip and shifts &mdash; we&rsquo;ll check every line against your EBA
          </p>
          <Link
            href="/check"
            className="inline-block bg-teal-500 hover:bg-teal-400 text-white text-lg font-semibold px-8 py-4 rounded-lg shadow-lg transition-colors"
          >
            Check My Pay &rarr;
          </Link>
          <div className="mt-8 flex flex-wrap justify-center gap-6 text-sm text-blue-200">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-teal-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              100% private — your data never leaves your browser
            </div>
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-teal-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Free to use
            </div>
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-teal-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Built for Australian hospital doctors
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 bg-gray-50">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold text-center text-[#1e3a5f] mb-12">
            How It Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: '1',
                title: 'Select your EBA and classification',
                desc: 'Choose your Enterprise Bargaining Agreement and your pay classification for each week of the fortnight.',
              },
              {
                step: '2',
                title: 'Upload your shifts and payslip',
                desc: 'Enter your shifts manually, upload a CSV, or scan a PDF/photo. Optionally upload your payslip for comparison.',
              },
              {
                step: '3',
                title: 'See exactly what you\'re owed',
                desc: 'Get a line-by-line breakdown of what your EBA says you should have been paid, with any discrepancies flagged.',
              },
            ].map((item) => (
              <div key={item.step} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center">
                <div className="w-12 h-12 bg-[#1e3a5f] text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  {item.step}
                </div>
                <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                <p className="text-gray-600 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Preview */}
      <section id="faq" className="py-16">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold text-center text-[#1e3a5f] mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {[
              {
                q: 'What EBAs are supported?',
                a: 'We currently support the Doctors in Training (VPHS) - AMA - Single Interest Employers Agreement 2022-2026 (Victoria). More EBAs are coming soon. You can also upload custom rates if yours isn\'t listed.',
              },
              {
                q: 'Is my data safe?',
                a: 'Absolutely. All processing happens in your browser. Your payslip data, shift information, and personal details are never sent to any server. Nothing is stored or transmitted.',
              },
              {
                q: 'How accurate is this?',
                a: 'Our calculation engine has been verified against real payslips and implements EBA clauses for ordinary hours, overtime, shift penalties, night duty, public holidays, on-call, and CME allowances. However, it may not cover every individual arrangement — always verify discrepancies with your payroll department.',
              },
              {
                q: 'What if I find a discrepancy?',
                a: 'Contact your payroll department or medical workforce unit with the specific line items. You can also seek advice from your union (e.g., AMA Victoria). Use the print/export feature to save your results.',
              },
            ].map((item) => (
              <details key={item.q} className="bg-white border border-gray-200 rounded-lg">
                <summary className="px-5 py-4 cursor-pointer font-medium text-[#1e3a5f] hover:bg-gray-50">
                  {item.q}
                </summary>
                <p className="px-5 pb-4 text-gray-600 text-sm">{item.a}</p>
              </details>
            ))}
          </div>
          <div className="text-center mt-6">
            <Link href="/faq" className="text-[#1e3a5f] underline hover:text-teal-600 text-sm">
              View all FAQs &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="py-12 bg-gray-50">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-xl font-bold text-[#1e3a5f] mb-3">Get in Touch</h2>
          <p className="text-gray-600 mb-4">
            Questions, feedback, or want to contribute an EBA?
          </p>
          <a
            href="mailto:feedback@drpaychecker.com"
            className="inline-block bg-[#1e3a5f] hover:bg-[#2a5080] text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            Email Us
          </a>
          <p className="mt-4 text-sm text-gray-500 italic">
            Built by a fellow doctor who got sick of checking payslips manually.
          </p>
        </div>
      </section>

      {/* Disclaimer */}
      <section id="disclaimer" className="py-8 bg-yellow-50 border-t border-yellow-200">
        <div className="max-w-3xl mx-auto px-4 text-sm text-yellow-800">
          <p>
            <strong>Disclaimer:</strong> Dr PayChecker is an independent tool that provides estimates
            based on our interpretation of Enterprise Bargaining Agreements. It is not legal, financial,
            or employment advice. Calculations may not account for all individual circumstances, local
            arrangements, or EBA amendments. Always verify discrepancies with your payroll department,
            medical workforce unit, or union (such as AMA Victoria). Dr PayChecker is not affiliated with,
            endorsed by, or connected to any hospital, health service, government body, or union. Use of
            this tool is at your own risk.
          </p>
        </div>
      </section>
    </>
  );
}

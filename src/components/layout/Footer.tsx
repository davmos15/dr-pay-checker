import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-gray-100 border-t border-gray-200 mt-12">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <h3 className="font-bold text-lg text-[#1e3a5f] mb-2">Dr PayChecker</h3>
            <p className="text-sm text-gray-600">
              Free, private pay verification for Australian hospital doctors.
              Built by a fellow doctor who got sick of checking payslips manually.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-semibold text-sm text-gray-700 mb-2">Links</h4>
            <ul className="space-y-1 text-sm">
              <li>
                <Link href="/check" className="text-gray-600 hover:text-[#1e3a5f]">
                  Check My Pay
                </Link>
              </li>
              <li>
                <Link href="/faq" className="text-gray-600 hover:text-[#1e3a5f]">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="text-gray-600 hover:text-[#1e3a5f]">
                  Disclaimer
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold text-sm text-gray-700 mb-2">Contact</h4>
            <p className="text-sm text-gray-600">
              Questions or feedback?{' '}
              <a
                href="mailto:feedback@drpaychecker.com"
                className="text-[#1e3a5f] underline hover:text-teal-600"
              >
                Email us
              </a>
            </p>
            <div className="mt-3">
              <a
                href="https://buymeacoffee.com/drpaychecker"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-sm bg-yellow-400 hover:bg-yellow-500 text-gray-900 px-3 py-1.5 rounded-md font-medium transition-colors"
              >
                Buy me a coffee
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-4 border-t border-gray-200 text-center text-xs text-gray-500">
          <p>
            100% private — your data never leaves your browser. Not affiliated with any hospital or health service.
          </p>
          <p className="mt-1">
            &copy; {new Date().getFullYear()} Dr PayChecker. Not legal, financial, or employment advice.
          </p>
        </div>
      </div>
    </footer>
  );
}

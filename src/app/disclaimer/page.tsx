import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Disclaimer — Dr PayChecker',
  description: 'Legal disclaimer for Dr PayChecker — an independent EBA pay verification tool.',
};

export default function DisclaimerPage() {
  return (
    <div className="py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-[#1e3a5f] mb-8">Disclaimer</h1>

        <div className="prose prose-sm max-w-none text-gray-700 space-y-4">
          <p>
            <strong>Dr PayChecker</strong> is an independent tool that provides estimates based on
            our interpretation of Enterprise Bargaining Agreements (EBAs). It is <strong>not</strong>{' '}
            legal, financial, or employment advice.
          </p>

          <h2 className="text-lg font-semibold text-[#1e3a5f] mt-6">Accuracy</h2>
          <p>
            While we strive to implement EBA clauses as accurately as possible and have verified our
            calculations against real payslips, our calculations may not account for:
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li>All individual circumstances or employment arrangements</li>
            <li>Local or workplace-specific agreements</li>
            <li>EBA amendments or variations not yet reflected in our data</li>
            <li>Specific payroll system rounding conventions</li>
            <li>Part-time pro-rata adjustments in all cases</li>
            <li>Salary packaging arrangements</li>
          </ul>

          <h2 className="text-lg font-semibold text-[#1e3a5f] mt-6">Privacy</h2>
          <p>
            All data processing occurs entirely within your web browser. No payslip data, shift
            information, personal details, or uploaded files are ever transmitted to any server or
            stored anywhere outside your browser. When you close the page, all data is gone.
          </p>

          <h2 className="text-lg font-semibold text-[#1e3a5f] mt-6">Affiliation</h2>
          <p>
            Dr PayChecker is <strong>not affiliated with</strong>, endorsed by, or connected to any
            hospital, health service, government body, medical college, or union. It is an
            independent project created to help doctors verify their pay.
          </p>

          <h2 className="text-lg font-semibold text-[#1e3a5f] mt-6">What to Do if You Find a Discrepancy</h2>
          <p>
            If our tool identifies a potential discrepancy between your payslip and the EBA calculation:
          </p>
          <ol className="list-decimal list-inside space-y-1">
            <li>Double-check that you entered your shifts correctly</li>
            <li>Verify your classification and pay period dates</li>
            <li>Contact your payroll department or medical workforce unit with the specific items</li>
            <li>Seek advice from your union (e.g., AMA Victoria) if needed</li>
          </ol>

          <h2 className="text-lg font-semibold text-[#1e3a5f] mt-6">Limitation of Liability</h2>
          <p>
            Use of this tool is entirely at your own risk. The creators and maintainers of
            Dr PayChecker accept no liability for any loss, damage, or consequence arising from
            the use of this tool or reliance on its calculations.
          </p>

          <div className="mt-8 p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <p className="text-sm text-gray-600">
              By using Dr PayChecker, you acknowledge that you have read and understood this
              disclaimer and agree that the tool provides estimates only and should not be relied
              upon as the sole basis for any employment or financial decisions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

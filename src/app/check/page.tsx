'use client';

import { useState } from 'react';
import StepIndicator from '@/components/checker/StepIndicator';
import PayslipUpload from '@/components/checker/PayslipUpload';
import ShiftInput from '@/components/checker/ShiftInput';
import ResultsSummary from '@/components/checker/ResultsSummary';
import { EBA, Shift, CalculationResult, PayslipUploadData, AdditionalHourEntry } from '@/lib/engine/types';
import { calculatePay } from '@/lib/engine/calculator';
import ebaData from '../../../data/ebas/dit-vphs-ama-2022-2026.json';

const ebas: EBA[] = [ebaData as EBA];

const STEPS = ['Upload Payslip', 'Enter Shifts', 'Results'];

export default function CheckPage() {
  const [step, setStep] = useState(1);
  const [step1Data, setStep1Data] = useState<PayslipUploadData | null>(null);
  const [result, setResult] = useState<CalculationResult | null>(null);

  const handleStep1Continue = (data: PayslipUploadData) => {
    setStep1Data(data);
    setStep(2);
  };

  const handleStep2Continue = (shifts: Shift[], payPeriodStart: string, _additionalHours: AdditionalHourEntry[]) => {
    if (!step1Data) return;

    // Mark public holiday shifts
    const processedShifts = shifts.map(shift => ({
      ...shift,
      isPublicHoliday: shift.isPublicHoliday || step1Data.publicHolidayDates.includes(shift.date),
    }));

    const calcResult = calculatePay({
      shifts: processedShifts,
      eba: step1Data.eba,
      classificationWeek1: step1Data.classificationWeek1,
      classificationWeek2: step1Data.classificationWeek2,
      payPeriodStart,
      publicHolidayDates: step1Data.publicHolidayDates,
    });

    setResult(calcResult);
    setStep(3);
  };

  const handleStartOver = () => {
    setStep(1);
    setStep1Data(null);
    setResult(null);
  };

  return (
    <div className="py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <StepIndicator currentStep={step} steps={STEPS} />

        {step === 1 && (
          <PayslipUpload ebas={ebas} onContinue={handleStep1Continue} />
        )}

        {step === 2 && (
          <ShiftInput
            onContinue={handleStep2Continue}
            onBack={() => setStep(1)}
          />
        )}

        {step === 3 && result && (
          <ResultsSummary
            result={result}
            onBack={() => setStep(2)}
            onStartOver={handleStartOver}
          />
        )}
      </div>
    </div>
  );
}

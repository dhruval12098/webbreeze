"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { useAuth } from '@/app/context/AuthContext';

import StepOne from "../components/booking/StepOne";
import StepTwo from "../components/booking/StepTwo";
import StepThree from "../components/booking/StepThree";
import Confirmation from "../components/booking/Confirmation";

const Page = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const router = useRouter();
  const { isAuthenticated, loading } = useAuth();

  const goToStep = (step) => setCurrentStep(step);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      toast.info('Please log in to continue with your booking', { toastId: 'login' });
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  if (!loading && !isAuthenticated) {
    return null; // The redirect will happen before this renders
  }

  return (
    <div className="w-full min-h-screen flex">
      {currentStep === 1 && <StepOne goToStep={goToStep} />}
      {currentStep === 2 && <StepTwo goToStep={goToStep} />}
      {currentStep === 3 && <StepThree goToStep={goToStep} />}
      {currentStep === 4 && <Confirmation />}
    </div>
  );
};

export default Page;
"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Phone, Shield, ArrowRight, Sparkles, TimerReset } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { authAPI } from "@/lib/api";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

interface LoginFormProps {}

export default function LoginForm({}: LoginFormProps) {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [receivedOtp, setReceivedOtp] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendActive, setResendActive] = useState(false);
  const [timer, setTimer] = useState(30);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const otpInputRef = useRef<HTMLInputElement>(null);
  const { login } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (step === "phone" && phoneInputRef.current) {
      phoneInputRef.current.focus();
    }
    if (step === "otp" && otpInputRef.current) {
      otpInputRef.current.focus();
      setResendActive(false);
      setTimer(30);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(
        () =>
          setTimer((t) => {
            if (t <= 1) {
              clearInterval(timerRef.current!);
              setResendActive(true);
              return 0;
            }
            return t - 1;
          }),
        1000
      );
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [step]);

  const validatePhone = (val: string) => /^\d{10}$/.test(val);
  const validateOTP = (val: string) => /^\d{6}$/.test(val);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 10);
    setPhoneNumber(value);
    if (value.length && !validatePhone(value)) {
      setError("Please enter a valid 10-digit phone number");
    } else {
      setError(null);
    }
  };

  const handleOTPChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
    setOtp(value);
    if (value.length && !validateOTP(value)) {
      setError("Please enter a valid 6-digit OTP");
    } else {
      setError(null);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePhone(phoneNumber)) {
      setError("Please enter a valid 10-digit phone number");
      toast.error("Please enter a valid phone number");
      return;
    }
    setIsLoading(true);
    setError(null);

    try {
      const response = await authAPI.requestOTP(phoneNumber);

      console.log("✅ OTP Response:", response.data);

      if (response.data.success) {
        // Response is auto-converted to camelCase by interceptor
        const {
          otp: generatedOtp,
          expiresInSeconds,
          message,
        } = response.data.data;

        setReceivedOtp(generatedOtp);
        setOtp(generatedOtp);
        toast.success(`🔑 OTP: ${generatedOtp} (Auto-verifying...)`);

        // Automatically verify OTP after receiving it
        setTimeout(async () => {
          try {
            setIsLoading(true);
            const verifyResponse = await authAPI.verifyOTP(phoneNumber, generatedOtp);
            console.log("✅ Verify Response:", verifyResponse.data);

            if (verifyResponse.data.success) {
              const { accessToken, user } = verifyResponse.data.data;
              login(user, accessToken);
              toast.success(`🙏 Welcome, ${user.name || "Devotee"}! Redirecting to temple onboarding...`);
              
              // Redirect to dashboard where temple onboarding will be shown
              setTimeout(() => {
                router.push("/dashboard?onboard=true");
              }, 1000);
            }
          } catch (verifyError: any) {
            console.error("❌ Auto-Verify Error:", verifyError);
            setStep("otp"); // Show OTP form if auto-verify fails
            const errorMessage = verifyError.response?.data?.message || "Failed to verify OTP";
            setError(errorMessage);
            toast.error(errorMessage);
            setIsLoading(false);
          }
        }, 500);
      }
    } catch (error: any) {
      console.error("❌ OTP Error:", error);
      let errorMessage = "Failed to send OTP";
      
      if (error.isNetworkError || error.code === 'ERR_NETWORK') {
        errorMessage = "Network error. Please check if the server is accessible and CORS is configured correctly.";
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
      toast.error(errorMessage);
      setIsLoading(false);
    }
  };

  const handleOTPSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateOTP(otp)) {
      setError("Please enter a valid 6-digit OTP");
      toast.error("Please enter a valid 6-digit OTP");
      return;
    }
    setIsLoading(true);
    setError(null);

    try {
      const response = await authAPI.verifyOTP(phoneNumber, otp);

      console.log("✅ Verify Response:", response.data);

      if (response.data.success) {
        // Response is auto-converted to camelCase by interceptor
        const { accessToken, user, newUser } = response.data.data;

        // Token and user are already saved in authAPI.verifyOTP
        // But also update auth context
        login(user, accessToken);

        if (newUser) {
          toast.success(
            `🙏 Welcome to Temple Connect, ${user.name || "Devotee"}!`
          );
        } else {
          toast.success(`🙏 Welcome back, ${user.name || "Devotee"}!`);
        }

        // Redirect based on role
        setTimeout(() => {
          if (user.role === "SYSTEM_ADMIN" || user.role === "TEMPLE_ADMIN") {
            router.push("/dashboard");
          } else {
            router.push("/dashboard");
          }
        }, 1000);
      } else {
        setError("Invalid response from server");
        toast.error("Invalid response from server");
      }
    } catch (error: any) {
      console.error("❌ Verify Error:", error);
      const errorMessage = error.response?.data?.message || "Invalid OTP";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const resendOTP = async () => {
    if (!resendActive || isLoading) return;
    setIsLoading(true);
    setError(null);

    try {
      const response = await authAPI.requestOTP(phoneNumber);

      if (response.data.success) {
        const { otp: generatedOtp, message } = response.data.data;

        setReceivedOtp(generatedOtp);
        setTimer(30);
        setResendActive(false);

        // Auto-fill OTP in ALL environments (removed NODE_ENV check)
        setOtp(generatedOtp);
        toast.success(`🔑 OTP: ${generatedOtp} (Auto-filled)`);

        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(
          () =>
            setTimer((t) => {
              if (t <= 1) {
                clearInterval(timerRef.current!);
                setResendActive(true);
                return 0;
              }
              return t - 1;
            }),
          1000
        );
      }
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message || "Failed to resend OTP";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="divine-card max-w-md mx-auto"
      role="form"
      aria-label={step === "phone" ? "Phone Login" : "OTP Verification"}
    >
      {/* Header */}
      <div className="text-center mb-8">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="om-symbol mx-auto mb-4"
          aria-hidden="true"
        >
          ॐ
        </motion.div>
        <h1 className="text-3xl font-serif font-bold text-divine mb-2">
          Temple Connect AI
        </h1>
        <p className="text-saffron-600 text-sm">Divine Digital Devotion</p>
      </div>

      {/* Error Feedback */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm"
          role="alert"
        >
          {error}
        </motion.div>
      )}

      {/* OTP Display - Now shows in ALL environments */}
      {step === "otp" && receivedOtp && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-300 rounded-lg p-4 mb-4 shadow-md"
        >
          <p className="text-sm text-green-800 font-medium text-center">
            🔓 OTP Code
          </p>
          <p className="text-3xl text-green-900 font-bold text-center tracking-wider mt-2 mb-2">
            {receivedOtp}
          </p>
          <p className="text-xs text-green-700 text-center">
            ✅ OTP auto-filled • Valid for {timer}s
          </p>
        </motion.div>
      )}

      {step === "phone" ? (
        <motion.form
          key="phone-form"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          onSubmit={handlePhoneSubmit}
          className="space-y-6"
          aria-label="Phone Number Form"
        >
          <div>
            <label
              className="block text-sm font-medium text-saffron-700 mb-2"
              htmlFor="phone-input"
            >
              Phone Number
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-saffron-400 w-5 h-5" />
              <input
                ref={phoneInputRef}
                id="phone-input"
                type="tel"
                value={phoneNumber}
                onChange={handlePhoneChange}
                placeholder="Enter your 10-digit phone number"
                className="divine-input pl-12"
                maxLength={10}
                autoComplete="tel"
                autoFocus
                inputMode="numeric"
                aria-invalid={!!error}
                aria-describedby={error ? "phone-error" : undefined}
              />
            </div>
            <p className="text-xs text-saffron-500 mt-1">
              Enter 10-digit mobile number without +91
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={isLoading || !validatePhone(phoneNumber)}
            className="divine-button w-full flex items-center justify-center space-x-2"
            aria-disabled={isLoading || !validatePhone(phoneNumber)}
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                <span>Sending OTP...</span>
              </>
            ) : (
              <>
                <Shield className="w-5 h-5" />
                <span>Generate OTP</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </motion.button>
        </motion.form>
      ) : (
        <motion.form
          key="otp-form"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          onSubmit={handleOTPSubmit}
          className="space-y-6"
          aria-label="OTP Form"
        >
          <div className="text-center">
            <p className="text-saffron-600 mb-2">
              Enter the 6-digit OTP sent to <br />
              <span className="font-semibold">+91 {phoneNumber}</span>
            </p>
            <div className="flex items-center justify-center gap-2 text-xs text-saffron-400 mb-2">
              <TimerReset className="w-4 h-4" />
              <span>
                {resendActive
                  ? "You can resend OTP now"
                  : `Resend available in ${timer}s`}
              </span>
            </div>
          </div>
          <div>
            <label
              className="block text-sm font-medium text-saffron-700 mb-2"
              htmlFor="otp-input"
            >
              OTP Code
            </label>
            <div className="relative">
              <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 text-saffron-400 w-5 h-5" />
              <input
                ref={otpInputRef}
                id="otp-input"
                type="text"
                value={otp}
                onChange={handleOTPChange}
                placeholder="Enter 6-digit OTP"
                className="divine-input pl-12 text-center text-lg tracking-widest"
                maxLength={6}
                autoFocus
                inputMode="numeric"
                aria-invalid={!!error}
                aria-describedby={error ? "otp-error" : undefined}
              />
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={isLoading || !validateOTP(otp)}
            className="divine-button w-full flex items-center justify-center space-x-2"
            aria-disabled={isLoading || !validateOTP(otp)}
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>Verify & Enter</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </motion.button>
          <div className="text-center">
            <button
              type="button"
              onClick={resendOTP}
              disabled={!resendActive || isLoading}
              className={`text-saffron-600 hover:text-saffron-700 text-sm font-medium transition-colors ${
                !resendActive || isLoading
                  ? "opacity-50 cursor-not-allowed"
                  : ""
              }`}
              aria-disabled={!resendActive || isLoading}
            >
              Didn't receive OTP? Resend
            </button>
          </div>
          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setStep("phone");
                setOtp("");
                setReceivedOtp(null);
                setError(null);
              }}
              className="text-saffron-500 hover:text-saffron-600 text-sm transition-colors"
            >
              ← Change phone number
            </button>
          </div>
        </motion.form>
      )}

      {/* Footer */}
      <div className="mt-8 text-center">
        <p className="text-xs text-saffron-500">
          "Let's build a bridge between devotion and digital — where every click
          feels like a prayer."
        </p>
      </div>
    </motion.div>
  );
}

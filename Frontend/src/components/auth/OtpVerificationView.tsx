import { useAuthStore } from "@/stores/useAuthStore";
import { OtpVerificationCard } from "./OtpVerificationCard";

interface OtpVerificationViewProps {
  email: string;
  onSuccess: () => void;
  onBack: () => void;
}

const OtpVerificationView = ({
  email,
  onSuccess,
  onBack,
}: OtpVerificationViewProps) => {
  const { verifyOtp, resendOtp } = useAuthStore();

  return (
    <OtpVerificationCard
      email={email}
      title="Xác thực email"
      onVerify={async (otp) => {
        await verifyOtp(email, otp);
        onSuccess();
      }}
      onResend={() => resendOtp(email)}
      onBack={onBack}
    />
  );
};

export default OtpVerificationView;
import { AuthFlipPage } from "@/components/auth/AuthFlipPage";

export const metadata = { title: "Create Account" };

export default function RegisterPage() {
  return <AuthFlipPage defaultSide="register" />;
}

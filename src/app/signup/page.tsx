import type { Metadata } from "next";
import { AuthPageClient } from "@/components/sites/airbnb/AuthPageClient";

export const metadata: Metadata = {
  title: "Create Account — Airbnb USA Stays",
  description:
    "Create your verified Airbnb USA Stays account with email verification and 80% deposit fast booking.",
};

export default function SignupPage() {
  return <AuthPageClient initialMode="signup" />;
}

import type { Metadata } from "next";
import { AuthPageClient } from "@/components/sites/airbnb/AuthPageClient";

export const metadata: Metadata = {
  title: "Create Account — HavenUSA Stays",
  description:
    "Create your verified HavenUSA Stays account with email verification and 24-hour free reservation holds.",
};

export default function SignupPage() {
  return <AuthPageClient initialMode="signup" />;
}

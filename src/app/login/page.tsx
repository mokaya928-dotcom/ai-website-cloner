import type { Metadata } from "next";
import { AuthPageClient } from "@/components/sites/airbnb/AuthPageClient";

export const metadata: Metadata = {
  title: "Log In — Airbnb USA Stays",
  description: "Sign in to your verified Airbnb USA Stays account to manage trips and bookings.",
};

export default function LoginPage() {
  return <AuthPageClient initialMode="login" />;
}

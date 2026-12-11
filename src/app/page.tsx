import { AirbnbHomePage } from "@/components/sites/airbnb/AirbnbHomePage";
import { getListingSections } from "@/lib/airbnb/listings";

export default function Home() {
  const initialSections = getListingSections();

  return <AirbnbHomePage initialSections={initialSections} />;
}

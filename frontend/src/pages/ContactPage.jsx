import { PublicLayout } from "../components/layout/PublicLayout";
import { ContactSection } from "../components/landing/ContactSection";

export default function ContactPage() {
  return (
    <PublicLayout>
      <div className="pt-12 lg:pt-20">
        <ContactSection headingLevel="h1" />
      </div>
    </PublicLayout>
  );
}

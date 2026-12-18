import AboutDivider from "@/components/about/about-divider";
import AboutHero from "@/components/about/about-hero";
import ContactForm from "@/components/about/contact-form";
import ContactIntro from "@/components/about/contact-intro";
import Reveal from "@/components/home/reveal";

export default function AcercaPage() {
  return (
    <div className="about fade-in">
      <AboutHero />
      <AboutDivider />
      <Reveal className="about-contact">
        <div className="contact-grid">
          <ContactIntro />
          <ContactForm />
        </div>
      </Reveal>
    </div>
  );
}

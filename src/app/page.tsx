import { Hero, InfoBands } from "@/components/Hero";
import { PhoneShowcase } from "@/components/PhoneShowcase";
import { ScrollStory } from "@/components/ScrollStory";
import { Discovery } from "@/components/Discovery";
import { DualRole, FinalCTA } from "@/components/Roles";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { ScrollRail } from "@/components/Interactions";

export default function Home() {
  return (
    <main className="relative">
      <Nav />
      <ScrollRail />
      <Hero />
      <InfoBands />
      <PhoneShowcase />
      <ScrollStory />
      <Discovery />
      <DualRole />
      <FinalCTA />
      <Footer />
    </main>
  );
}

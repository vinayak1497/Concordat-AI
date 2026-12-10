import Automations from "../components/landing/automations";
import Connectivity from "../components/landing/connectivity";
import Contact from "../components/landing/contact";
import FAQ from "../components/landing/faq";
import Footer from "../components/landing/footer";
import Governance from "../components/landing/governance";
import Hero from "../components/landing/hero";
import Insights from "../components/landing/insights";
import Intelligence from "../components/landing/intelligence";
import { LandingMotion } from "../components/landing/motion";
import Navbar from "../components/landing/navbar";
import Platform from "../components/landing/platform";
import Roles from "../components/landing/roles";
import Statement from "../components/landing/statement";
import Suite from "../components/landing/suite";
import Tour from "../components/landing/tour";
import Workspace from "../components/landing/workspace";

export default function Home() {
  return (
    <LandingMotion>
      <div className="lp">
        <Navbar />
        <main>
          <Hero />
          <Statement />
          <Platform />
          <Suite />
          <Intelligence />
          <Automations />
          <Connectivity />
          <Tour />
          <Workspace />
          <Roles />
          <Governance />
          <Insights />
          <FAQ />
          <Contact />
          <Footer />
        </main>
      </div>
    </LandingMotion>
  );
}

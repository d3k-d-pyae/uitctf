import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import AboutSection from "../components/About";
import Contact from "../components/Contact";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-black text-white">
      <Navbar />

      <AboutSection />

      <Contact />

      <Footer />
    </main>
  );
}

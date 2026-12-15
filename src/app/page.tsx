import Broadcast from "@/components/Broadcast";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Projects from "@/components/sections/Projects";
import Contact from "@/components/sections/Contact";

export default function Home() {
  return (
    <Broadcast>
      <Hero />
      <About />
      <Projects />
      <Contact />
    </Broadcast>
  );
}

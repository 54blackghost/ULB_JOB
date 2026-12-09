import react from "react";
import { NavBar } from "../components/NavBar";
import { HeroSection } from "../components/HeroSection";
import { Newsletter } from '../components/layout/Newsletter';
import { Footer } from "../components/Footer";



export const HomePage = () => {
 
 return(
    <div>
      <NavBar />
      <HeroSection/>
      <Newsletter />
      <Footer/>
    </div>
  );
}

export default HomePage;



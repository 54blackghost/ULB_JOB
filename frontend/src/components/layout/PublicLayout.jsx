import { Newsletter } from "./Newsletter";
import { NavBar } from "../NavBar";
import { Footer } from "../Footer";

export function PublicLayout({ children }) {
  return (
    <>
      <NavBar />
      <main>{children}</main>
      <Newsletter />
      <Footer />
    </>
  );
}

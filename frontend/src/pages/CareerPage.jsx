import { useParams } from "react-router-dom";
import { Career_Page } from "../components/ulb/Career_Page";

export const CareerPage = () => {
  const { slug } = useParams();
  return <Career_Page slug={slug} />;
};
export default CareerPage;

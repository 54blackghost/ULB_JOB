import { useSearchParams } from "react-router-dom";
import { JobPage } from "../../components/ulb/JobPage";

/** Les filtres peuvent venir de la route (/stages) ou de l'adresse (/jobs?category=Bourses). */
export const Jobs = ({ category, remote }) => {
  const [params] = useSearchParams();
  return <JobPage category={category} remote={remote} search={Object.fromEntries(params)} />;
};
export default Jobs;

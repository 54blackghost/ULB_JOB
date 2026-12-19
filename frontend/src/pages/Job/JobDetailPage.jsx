import { useParams } from "react-router-dom";
import { JobDetail } from "../../components/ulb/JobDetail";

export const JobDetailPage = () => {
  const { slug } = useParams();
  return <JobDetail slug={slug} />;
};

export default JobDetailPage;

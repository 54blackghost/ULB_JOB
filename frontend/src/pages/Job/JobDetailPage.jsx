import { JobDetail } from "../../components/ulb/JobDetail";


export const JobDetailPage = () => {
  return (
    <div>
      <JobDetail slug={window.location.pathname.split("/").pop() || ""} />
    </div>
  );
}

export default JobDetailPage;
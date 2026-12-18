import {  Routes, Route } from "react-router-dom";

import LandingPage from "./pages/landingPage";
import HomePage from "./pages/HomePage";
import Jobs from "./pages/Job/Jobs";
import JobDetailPage from "./pages/Job/JobDetailPage";
import CareerPage from "./pages/CareerPage";
import LoginPage from "./features/auth/Login";
import ForgotPage from "./features/auth/forgot";
import SigninPage from "./features/auth/Signin";
import { ResetPage } from "./features/auth/reset";
import { Admin } from "./features/admin/admin";
import AdminJobs from "./components/admin/admin-jobs";
import { JobForm } from "./components/admin/job-form";
import AdminSettings from "./components/admin/admin-settings";
import {AdminUsers} from "./components/admin/admin-users";


function App() {
  return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/homepage" element={<HomePage />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/jobs/:slug" element={<JobDetailPage />} />
        <Route path="/stages" element={<Jobs />} />
        <Route path="/freelance" element={<Jobs />} />
        <Route path="/remote" element={<Jobs />} />
        <Route path="/career-advice" element={<CareerPage />} />
        <Route path="/career-advice/:slug" element={<CareerPage />} />
        
      
        <Route path="/login" element={<LoginPage/>} />
        <Route path="/forgot-password" element={<ForgotPage />} />
        <Route path="/signin" element={<SigninPage />} />
        <Route path="/reset-password" element={<ResetPage />} />





        
        
         <Route path="/admin" element={<Admin />} />
         <Route path="/admin/jobs" element={<AdminJobs/>}/>
         <Route path="/admin/jobs/new" element={<JobForm/>}/>
         <Route path="/admin/jobs/:id/edit" element={<JobForm/>}/>
         <Route path="/admin/users" element={<AdminUsers/>}/>
         <Route path="/admin/settings" element={<AdminSettings/>}/>
        
        
      </Routes>
)

          {/* Routes protégées 
           
        


        
          
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="*" element={<NotFoundPage />} />
          
         

          

        
          */}
      
    
  
}

export default App;

import { BrowserRouter, Routes, Route } from "react-router-dom";

import LandingPage from "./pages/landingPage";
import HomePage from "./pages/HomePage";
import Jobs from "./pages/Job/Jobs";
import JobDetailPage from "./pages/Job/JobDetailPage";
import CareerPage from "./pages/CareerPage";
import LoginPage from "./features/auth/Login";
import ForgotPage from "./features/auth/forgot";
import SigninPage from "./features/auth/Signin";
import { ResetPage } from "./features/auth/reset";


function App() {
  return (
      <BrowserRouter>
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
        
        

        
      </Routes>
    </BrowserRouter>)

          {/* Routes protégées 
           
        


        
          
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="*" element={<NotFoundPage />} />
          
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <DashboardPage />
              </PrivateRoute>
            }
          />

          

          <Route
            path="/applications"
            element={
              <PrivateRoute>
                <ApplicationsPage />
              </PrivateRoute>
            }
          />

          <Route
            path="/recommendations"
            element={
              <PrivateRoute>
                <RecommendationsPage />
              </PrivateRoute>
            }
          />

          <Route
            path="/post-job"
            element={
              <PrivateRoute>
                <PostJobPage />
              </PrivateRoute>
            }
          />
          
          
          */}
      
    
  
}

export default App;

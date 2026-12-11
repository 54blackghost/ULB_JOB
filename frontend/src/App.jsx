import { BrowserRouter, Routes, Route } from "react-router-dom";

import LandingPage from "./pages/landingPage";
import LogPage from "./pages/LogPage";
import SignPage from "./pages/SignPage";
//import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import HomePage from "./pages/HomePage";
import Jobs from "./pages/Job/Jobs";
import JobDetailPage from "./pages/Job/JobDetailPage";
import CareerPage from "./pages/CareerPage";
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
        
      
        <Route path="/login" element={<LogPage />} />
        <Route path="/signup" element={<SignPage />} />
        

        
      </Routes>
    </BrowserRouter>)

          {/* Routes protégées 
           
        


        
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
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

import { BrowserRouter, Routes, Route } from 'react-router-dom'

import { AuthProvider } from './contexts/AuthContext'
import { AuthRedirect } from './components/AuthRedirect'
import { Header } from './components/header'
import { Footer } from './components/footer'
import Home from './pages/Home'
import Login from './pages/Login'
import Admin from './pages/Admin'
import Partner from './pages/Partner'
import Employee from './pages/Employee'
import Register from './pages/Register'
import OfflineError from './pages/OfflineError'
import ForgotPassword from './pages/ForgotPassword'
import NotFound from './pages/NotFound'

function App() {
  return (
    <AuthProvider>
        <BrowserRouter>
          <AuthRedirect />
            <div className="w-full max-h-full relative font-sans text-slate">
              <Header />
              <div className="h-screen flex justify-center pt-28 pb-16">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register/employee" element={<Register type="employee" />} />
                  <Route path="/register/partner" element={<Register type="partner" />} />
                  <Route path="/offline-error" element={<OfflineError />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="*" element={<NotFound />} />
                  <Route path="/admin" element={<Admin />} />
                  <Route path="/partner" element={<Partner />} />
                  <Route path="/employee" element={<Employee />} />
                </Routes>
              </div>
              <Footer />
            </div>
        </BrowserRouter>
    </AuthProvider>
  )
}

export default App
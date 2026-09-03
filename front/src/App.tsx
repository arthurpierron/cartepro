import { BrowserRouter, Routes, Route } from 'react-router-dom'

import { AuthProvider } from './contexts/AuthContext'
import { AuthRedirect } from './components/AuthRedirect'
import Header from './components/header'
import Home from './pages/Home'
import Login from './pages/Login'
import Admin from './pages/Admin'
import PartnerRegister from './pages/PartnerRegister'
// TODO: réactiver une fois `components/checkbox` ajouté (import cassé, bloque tout le bundle)
// import EmployeeActivation from './pages/EmployeeActivation'

function App() {
  return (
    <AuthProvider>
        <BrowserRouter>
          <AuthRedirect />
            <div className="w-full max-h-full relative">
              <Header />
              <div className="h-screen pt-24 px-4 md:px-10 lg:px-20">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register/partner" element={<PartnerRegister />} />
                  {/* TODO: réactiver une fois `components/checkbox` ajouté */}
                  {/* <Route path="/activate/employee" element={<EmployeeActivation />} /> */}
                  <Route path="/admin" element={<Admin />} />
                </Routes>
              </div>
            </div>
        </BrowserRouter>
    </AuthProvider>
  )
}

export default App
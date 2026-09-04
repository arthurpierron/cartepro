import { BrowserRouter, Routes, Route } from 'react-router-dom'

import Header from './components/header'
import Home from './pages/Home'
import Login from './pages/Login'
import Admin from './pages/Admin'
import Partner from './pages/Partner'
import Employee from './pages/Employee'
import PartnerRegister from './pages/PartnerRegister'
import EmployeeActivation from './pages/EmployeeActivation'

function App() {
  return (
    <BrowserRouter>
      <div className="w-full max-h-full relative">
        {/* Le Header est DANS le Router : son bouton de déconnexion utilise useNavigate. */}
        <Header />
        <div className="h-screen pt-24 px-4 md:px-10 lg:px-20">
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/login" element={<Login />} />
            <Route path="/design" element={<Home />} />
            <Route path="/register/partner" element={<PartnerRegister />} />
            <Route path="/activate/employee" element={<EmployeeActivation />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/partner" element={<Partner />} />
            <Route path="/employee" element={<Employee />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  )
}

export default App
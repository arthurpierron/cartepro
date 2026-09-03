import { BrowserRouter, Routes, Route } from 'react-router-dom'

import Header from './components/header'
import Home from './pages/Home'
import Login from './pages/Login'
import Admin from './pages/Admin'
import PartnerRegister from './pages/PartnerRegister'
import EmployeeActivation from './pages/EmployeeActivation'

function App() {
  return (
    <BrowserRouter>
      <div className="w-full max-h-full relative">
        <Header />
        <div className="h-screen pt-24 px-4 md:px-10 lg:px-20">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register/partner" element={<PartnerRegister />} />
            <Route path="/activate/employee" element={<EmployeeActivation />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  )
}

export default App
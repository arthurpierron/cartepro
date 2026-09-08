import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from 'react-router-dom'
import { useNavigate } from "react-router-dom";

import { login } from "../api/auth";
import { useAuth } from "../contexts/AuthContext";
import { ApiError } from "../api/client";

import { Button } from "../components/button";
import { Input } from "../components/input";
import type { LoginData } from "../types/auth";
import { ViewHeader } from "../components/viewheader";
import { InfoBanner } from "../components/infobanner";

function Login() {
  const navigate = useNavigate();
  const { authenticate } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const loginData: LoginData = {
      email,
      password
    };

    try {
      const data = await login(loginData);

      authenticate(data);

      const role = data.role;

      switch (role) {
        case "employee":
          navigate("/employee");
          break;
        case "partner":
          navigate("/partner");
          break;
        case "admin":
          navigate("/admin");
          break;
        default:
          navigate("/not-found");
      }
    } catch (err) {
      console.error("Connexion ko:", err);
      setError(err instanceof ApiError ? err.message : "Identifiants incorrects. Veuillez réessayer.");
    }
  };

  return (
    <div className="w-full lg:w-5/6 bg-white min-h-screen flex flex-col justify-between">
      <div className="p-10 flex flex-col gap-6">
        <ViewHeader
          title="Se connecter"
          subtitle="Salarié, partenaire ou agent : un seul point d'entrée. Votre espace est déterminé par votre compte."
        />
        {error && (<InfoBanner color="danger">
          {error}
        </InfoBanner>)}

        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
            <Input
              label="Courriel"
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jean.dupont@example.com"
            />

          <div>
            <Input
              label="Mot de passe"
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="mot de passe"
            />

            <Button
              onClick={() => setShowPassword(!showPassword)}
              variant="tertiary"
              size="sm"
              className="self-start"
            >
              {showPassword
                ? "Masquer le mot de passe"
                : "Afficher le mot de passe"}
            </Button>
          </div>

          <Button
            variant="primary"
            fullWidth={true}
            type="submit"
          >
            Se connecter
          </Button>
        </form>

        <div className="mt-5 border-t border-line pt-4">
          <div className="flex flex-col gap-3">
            <Link to="/forgot-password">
              <Button variant="tertiary" size="sm" className="text-spectral">
                Mot de passe oublié
              </Button>
            </Link>

            <Link to="/register/employee">
              <Button variant="tertiary" size="sm" className="text-spectral">
                Créer mon compte salarié
              </Button>
            </Link>

            <Link to="/register/partner">
              <Button variant="tertiary" size="sm" className="text-spectral">
                Devenir partenaire référencé
              </Button>
            </Link>
          </div>
        </div>
      </div>

    </div>
  );
}

export default Login;
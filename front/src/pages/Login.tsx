import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from 'react-router-dom'
import { useNavigate } from "react-router-dom";

import { login } from "../api/auth";

import { Button } from "../components/button";
import { Input } from "../components/input";
import type { LoginData } from "../types/auth";

function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const loginData: LoginData = {
      email,
      password
    };

    try {
      const data = await login(loginData);

      console.log("Connexion ok:", data);
      localStorage.setItem("user", JSON.stringify(data));

      const role = "role" in data ? data.role : undefined;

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
    } catch (error) {
      console.error("Connexion ko:", error);
      setError(true);
    }
  };

  return (
    <div className="w-full bg-white min-h-screen flex flex-col justify-between">
      <div className="px-2">
        <div className="p-10">
        <h1 className="font-marianne text-title-1 leading-11 font-bold text-blue-deep">
          Se connecter
        </h1>

        <p className="mt-1 font-spectral text-body leading-6 text-slate">
          Salarié, partenaire ou agent : un seul point d'entrée. Votre
          espace est déterminé par votre compte.
        </p>

        {error && (
          <p className="mt-2 text-sm font-spectral text-red">
            Identifiants incorrects. Veuillez réessayer.
          </p>
        )}

        <form className="mt-6" onSubmit={handleSubmit}>
          <div>
            <Input
              label="Courriel"
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="marie@tickettout.com"
            />
          </div>

          <div className="mt-5">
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
            >
              {showPassword
                ? "Masquer le mot de passe"
                : "Afficher le mot de passe"}
            </Button>
          </div>

          <a href="/admin">
            <Button
              variant="primary"
              fullWidth={true}
              className="mt-6"
            type="submit"
            >
              Se connecter
            </Button>
          </a>
        </form>

        <div className="mt-5 border-t border-line pt-4">
          <div className="flex flex-col gap-3">
            <Link to="/forgot-password">
              <Button variant="tertiary" size="sm" className="text-spectral">
                Mot de passe oublié
              </Button>
            </Link>

            <Link to="/activate/employee">
              <Button variant="tertiary" size="sm" className="text-spectral">
                Activer mon compte salarié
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

    </div>
  );
}

export default Login;
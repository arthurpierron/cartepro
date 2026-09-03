import { useNavigate } from 'react-router-dom'

import { logout } from "../api/auth";
import { useAuth } from "../contexts/AuthContext";

import { Button } from './button'

function Header() {
	const navigate = useNavigate();
	const { deauthenticate } = useAuth();

	const handleLogout = async () => {
		try {
			await logout();
		} finally {
			deauthenticate();
		}

		navigate('/login');
	};

	return (
		<header className="fixed z-50 w-full bg-white flex items-center gap-4 border-b border-line p-8">
			<div className="w-7 h-7 bg-blue-primary flex items-center justify-center">
				<span className="font-marianne text-[11px] font-bold text-white">
					TT
				</span>
			</div>

			<span className="font-marianne text-[21px] leading-none font-bold text-blue-primary">
				Ticket Tout
			</span>

			<Button variant="tertiary" size="sm" className="ml-auto" onClick={handleLogout}>
				Déconnexion
			</Button>
		</header>
	);
}

export default Header;
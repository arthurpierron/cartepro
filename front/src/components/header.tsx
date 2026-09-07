import { useNavigate } from 'react-router-dom'

import { logout } from "../api/auth";
import { useAuth } from "../contexts/AuthContext";

import { Button } from './button'

export function Header() {
	const { auth } = useAuth();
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
		<header className="fixed top-0 left-0 z-50 w-full h-28 bg-white flex items-center gap-4 border-b border-line p-8">
			<div className="w-7 h-7 bg-blue-primary flex items-center justify-center">
				<span className="font-marianne text-[11px] font-bold text-white">
					TT
				</span>
			</div>

			<span className="font-marianne text-[21px] leading-none font-bold text-blue-primary">
				Ticket Tout
			</span>

			{auth.status === 'authenticated' && (
				<Button variant="tertiary" size="sm" className="ml-auto" onClick={handleLogout}>
					Déconnexion
				</Button>
			)}
		</header>
	)
};

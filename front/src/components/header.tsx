import { useNavigate } from 'react-router-dom'

import { logout } from "../api/auth";
import { useAuth } from "../contexts/AuthContext";

import { Button } from './button'
import logo from '../assets/logo.svg'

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
			<img src={logo} alt="Ticket Tout" className="h-12 w-auto object-contain" />

			{auth.status === 'authenticated' && (
				<Button variant="tertiary" size="sm" className="ml-auto" onClick={handleLogout}>
					Déconnexion
				</Button>
			)}
		</header>
	)
};

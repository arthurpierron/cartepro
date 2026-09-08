import { Link } from "react-router-dom";
import { Button } from "../components/button";
import { Input } from "../components/input";
import { ViewHeader } from "../components/viewheader";

function ForgotPassword() {
	return (
		<div className="w-full lg:w-5/6">
			<div className="p-10 flex flex-col gap-6">
			<Link to="/login">
				<Button variant="tertiary" size="sm" className="self-start">
					← Retour à la connexion
				</Button>
			</Link>
			<ViewHeader
				title="Mot de passe oublié"
				subtitle="Entrez votre adresse e-mail pour recevoir un lien de réinitialisation de votre mot de passe."
			/>
			<Input
				label="Courriel"
				id="email"
				name="email"
				type="email"
				placeholder="jean.dupont@example.com"
			/>
			<Button
				variant='primary'
				onClick={() => { /* TODO: handle password reset */ }}
				className="self-end"
			>
				Envoyer le lien
			</Button>
			</div>
		</div>
	);
}

export default ForgotPassword;
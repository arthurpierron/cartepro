import { Button } from "../components/button";
import { Input } from "../components/input";

function ForgotPassword() {
	return (
		<div className="min-h-full p-10 font-marianne">
			<h1 className="text-2xl font-bold mb-4">Mot de passe oublié</h1>
			<p className="mb-4">Entrez votre adresse e-mail pour recevoir un lien de réinitialisation de votre mot de passe.</p>
			<Input
				label="Courriel"
				id="email"
				name="email"
				type="email"
				placeholder="Courriel"
			/>
			<Button variant='primary'>
				Envoyer le lien
			</Button>
		</div>
	);
}

export default ForgotPassword;
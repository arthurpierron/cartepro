import { useState } from 'react';

import { Input } from '../components/input'
// import { Checkbox } from '../components/checkbox'
import { Button } from '../components/button';

function EmployeeActivation() {
	const [activationCode, setActivationCode] = useState('');
	const [password, setPassword] = useState('');
	// const [termsAccepted, setTermsAccepted] = useState(false);

  return (
    <div className="p-6">
      <h1 className="font-marianne text-title-1 leading-11 font-bold text-blue-deep">
        Activer de mon compte salarié
      </h1>
      <p className="mt-1 font-spectral text-body leading-6 text-slate">
        Votre compte est ouvert par votre employeur. Saisissez le code d'activation reçu par courriel pour créer votre mot de passe.
      </p>

      <Input
        label="Code d'activation"
        id="activation-code"
        name="activation-code"
        type="text"
        placeholder="XXXX-XXXX"
        className="mt-6"
				value={activationCode}
				onChange={(e) => setActivationCode(e.target.value)}
      />
			<div className="text-sm text-slate p-2">
				9 caractères, tiret compris.
			</div>
			<Input
				label="Mot de passe"
				id="password"
				name="password"
				type="password"
				placeholder="Mot de passe"
				value={password}
				onChange={(e) => setPassword(e.target.value)}
			/>
			<div className="text-sm text-slate p-2">
				12 caractères minimum<br />
				Une majuscule et un chiffre
			</div>
			{/* <Checkbox
				label="J'accepte les conditions générales d'utilisation"
				id="terms"
				name="terms"
				// value={termsAccepted}
				// onChange={(e) => setTermsAccepted(e.target.checked)}
			/> */}
			<Button
				variant="primary"
				type="submit"
				fullWidth={true}
			>
				Activer mon compte
			</Button>
    </div>

  );
}

export default EmployeeActivation;
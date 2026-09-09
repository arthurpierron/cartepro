import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import type { Employee } from "../types/employee";
import type { Partner } from "../types/partner";
import { registerEmployee, registerPartner } from "../api/auth";
import { fetchCategories } from "../api/categories";
import type { Category } from "../api/categories";
import { REGIONS } from "../lib/regions";
import { Input } from "../components/input";
import { Select } from "../components/select";
import { Button } from "../components/button";
import { ViewHeader } from "../components/viewheader";
import { InfoBanner } from "../components/infobanner";

export type RegisterType = 'employee' | 'partner';
type RegisterData = Employee | Partner;

function Register({ type }: { type: RegisterType }) {
  const [showPassword, setShowPassword] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [registered, setRegistered] = useState(false);
	const [categories, setCategories] = useState<Category[]>([]);

	const [registerData, setRegisterData] = useState<RegisterData>(
		type === 'employee' ? {
			email: '',
			password: '',
			firstName: '',
			lastName: '',
			companySiren: ''
		} : {
			email: '',
			password: '',
			companyName: '',
			companyTag: '',
			companyDescription: '',
			category: '',
			location: '',
			siren: '',
			socialPurpose: ''
		}
	);

	useEffect(() => {
		if (type !== 'partner') return;
		fetchCategories()
			.then(setCategories)
			.catch((err: unknown) => console.error('Error loading categories:', err));
	}, [type]);

	function updateRegisterData(patch: Partial<Employee & Partner>) {
		setError(null);
		setRegisterData({ ...registerData, ...patch } as RegisterData);
	}

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);
		try {
			if (type === 'employee') {
				await registerEmployee(registerData as Employee);
			} else {
				const partnerData = registerData as Partner;
				await registerPartner({ ...partnerData, companyTag: partnerData.companyTag?.trim() || undefined });
			}
			setRegistered(true);
		} catch (error) {
			console.error('Error registering:', error);
			setError(error instanceof Error ? error.message : 'An unknown error occurred');
		}
	};

	if (registered) {
		return (
			<div className="w-full overflow-y-auto p-10 flex flex-col gap-6">
				<ViewHeader
					title="Inscription enregistrée"
					subtitle={
						type === 'employee'
							? "Votre rattachement doit encore être validé par un administrateur avant que vous puissiez vous connecter."
							: "Votre dossier partenaire est en cours d'instruction."
					}
				/>
				<InfoBanner>
					Vous serez informé une fois votre compte activé. Vous pourrez alors vous connecter avec les identifiants que vous venez de choisir.
				</InfoBanner>
				<Link to="/login">
					<Button variant="primary">Retour à la connexion</Button>
				</Link>
			</div>
		);
	}

	return (
		<div className="w-full overflow-y-auto p-10 flex flex-col gap-6">
			<Link to="/login">
				<Button variant="tertiary" size="sm" className="self-start">
					← Retour à la connexion
				</Button>
			</Link>
			<ViewHeader
				title={type === 'employee' ? "Inscription d'un employé" : "Inscription d'un partenaire"}
				subtitle={type === 'employee' ? "Veuillez remplir les informations pour créer un compte employé." : "Veuillez remplir les informations pour créer un compte partenaire."}
			/>
			{error && (
				<InfoBanner color="danger">
					{error}
				</InfoBanner>
			)}
			<main className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
				<Input
					label="Courriel"
					id="email"
					name="email"
					type="email"
					placeholder="jean.dupont@example.com"
					value={registerData.email}
					onChange={(e) => updateRegisterData({ email: e.target.value })}
				/>
				<div className="flex flex-col gap-2">
					<Input
						label="Mot de passe"
						id="password"
						name="password"
						type={showPassword ? "text" : "password"}
						placeholder="Mot de passe"
						value={registerData.password}
						onChange={(e) => updateRegisterData({ password: e.target.value })}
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
				{type === 'employee' && (<>
					<Input
						label="Prénom"
						id="first-name"
						name="first-name"
						type="text"
						placeholder="Jean"
						value={(registerData as Employee).firstName}
						onChange={(e) => updateRegisterData({ firstName: e.target.value })}
					/>
					<Input
						label="Nom de famille"
						id="last-name"
						name="last-name"
						type="text"
						placeholder="Dupont"
						value={(registerData as Employee).lastName}
						onChange={(e) => updateRegisterData({ lastName: e.target.value })}
					/>
				</>)}
				{type === 'partner' && (<>
					<Input
						label="Nom de l'entreprise"
						id="company-name"
						name="company-name"
						type="text"
						placeholder="Entreprise Dupont"
						value={(registerData as Partner).companyName}
						onChange={(e) => updateRegisterData({ companyName: e.target.value })}
					/>
					<Input
						label="Nom commercial (enseigne)"
						id="company-tag"
						name="company-tag"
						type="text"
						placeholder="Facultatif, si différent du nom de l'entreprise"
						value={(registerData as Partner).companyTag ?? ''}
						onChange={(e) => updateRegisterData({ companyTag: e.target.value })}
					/>
					<Input
						label="Description de l'entreprise"
						id="company-description"
						name="company-description"
						type="text"
						placeholder="Entreprise spécialisée dans la vente de produits électroniques."
						value={(registerData as Partner).companyDescription}
						onChange={(e) => updateRegisterData({ companyDescription: e.target.value })}
					/>
				</>)}
				{type === 'partner' && (<>
					<Input
						label="Raison sociale"
						id="social-reason"
						name="social-reason"
						type="text"
						placeholder="Entreprise Dupont SARL"
						value={(registerData as Partner).socialPurpose}
						onChange={(e) => updateRegisterData({ socialPurpose: e.target.value })}
					/>
					<Select
						label="Catégorie"
						id="category"
						name="category"
						placeholder="Sélectionner une catégorie"
						options={categories.map((c) => ({ value: c.nom, label: c.nom }))}
						value={(registerData as Partner).category}
						onChange={(e) => updateRegisterData({ category: e.target.value })}
					/>
				</>)}
				<Input
					label="Siren"
					id="siren"
					name="siren"
					type="text"
					placeholder="000000000"
					value={type === 'partner' ? (registerData as Partner).siren : (registerData as Employee).companySiren}
					onChange={(e) => type === 'partner' ? updateRegisterData({ siren: e.target.value }) : updateRegisterData({ companySiren: e.target.value })}
				/>
				{type === 'partner' && (
					<Select
						label="Région"
						id="region"
						name="region"
						placeholder="Sélectionner une région"
						options={REGIONS.map((region) => ({ value: region, label: region }))}
						value={(registerData as Partner).location}
						onChange={(e) => updateRegisterData({ location: e.target.value })}
					/>
				)}
			</main>
			<Button
				variant='primary'
				onClick={handleSubmit}
				className="self-end"
			>
				Transmettre la demande
			</Button>
			<InfoBanner>
				Votre inscription doit être validée par un administrateur avant que vous puissiez vous connecter.
			</InfoBanner>
		</div>
	);
}

export default Register;
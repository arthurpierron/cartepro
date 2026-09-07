import { useState } from "react";

import type { Employee } from "../types/employee";
import type { Partner } from "../types/partner";
import { registerEmployee, registerPartner } from "../api/auth";
import { Input } from "../components/input";
import { Button } from "../components/button";

export type RegisterType = 'employee' | 'partner';
type RegisterData = Employee | Partner;

function Register({ type }: { type: RegisterType }) {
	const [registerData, setRegisterData] = useState<RegisterData>(
		type === 'employee' ? {
			email: '',
			password: '',
			firstName: '',
			lastName: '',
			siren: ''
		} : {
			email: '',
			password: '',
			companyName: '',
			companyDescription: '',
			companyLocation: '',
			siren: '',
			socialPurpose: ''
		}
	);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		console.log(registerData);
		if (type === 'employee') {
			try {
				const data = await registerEmployee(registerData as Employee);
				console.log('Employee registered successfully:', data);
			} catch (error) {
				console.error('Error registering employee:', error);
			}
		} else {
			try {
				const data = await registerPartner(registerData as Partner);
				console.log('Partner registered successfully:', data);
			} catch (error) {
				console.error('Error registering partner:', error);
			}
		}
	};

	return (
		<main className="w-full min-h-full p-10">
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
				<Input
					label="Courriel"
					id="email"
					name="email"
					type="email"
					placeholder="Courriel"
					value={registerData.email}
					onChange={(e) => setRegisterData({...registerData, email: e.target.value})}
				/>
				<Input
					label="Mot de passe"
					id="password"
					name="password"
					type="password"
					placeholder="Mot de passe"
					value={registerData.password}
					onChange={(e) => setRegisterData({...registerData, password: e.target.value})}
				/>
				{type === 'employee' && (<>
					<Input
						label="Prénom"
						id="first-name"
						name="first-name"
						type="text"
						placeholder="Prénom"
						value={(registerData as Employee).firstName}
						onChange={(e) => setRegisterData({...registerData, firstName: e.target.value})}
					/>
					<Input
						label="Nom de famille"
						id="last-name"
						name="last-name"
						type="text"
						placeholder="Nom de famille"
						value={(registerData as Employee).lastName}
						onChange={(e) => setRegisterData({...registerData, lastName: e.target.value})}
					/>
				</>)}
				{type === 'partner' && (<>
					<Input
						label="Nom de l'entreprise"
						id="company-name"
						name="company-name"
						type="text"
						placeholder="Nom de l'entreprise"
						value={(registerData as Partner).companyName}
						onChange={(e) => setRegisterData({...registerData, companyName: e.target.value})}
					/>
					<Input
						label="Description de l'entreprise"
						id="company-description"
						name="company-description"
						type="text"
						placeholder="Description de l'entreprise"
						value={(registerData as Partner).companyDescription}
						onChange={(e) => setRegisterData({...registerData, companyDescription: e.target.value})}
					/>
				</>)}
				{type === 'partner' && (
					<Input
						label="Raison sociale"
						id="social-reason"
						name="social-reason"
						type="text"
						placeholder=""
						value={(registerData as Partner).socialPurpose}
						onChange={(e) => setRegisterData({...registerData, socialPurpose: e.target.value})}
					/>
				)}
				<Input
					label="Siren"
					id="siren"
					name="siren"
					type="text"
					placeholder=""
					value={registerData.siren}
					onChange={(e) => setRegisterData({...registerData, siren: e.target.value})}
				/>
				{type === 'partner' && (
					<Input
						label="Adresse"
						id="address"
						name="address"
						type="text"
						placeholder=""
						value={(registerData as Partner).companyLocation}
						onChange={(e) => setRegisterData({...registerData, companyLocation: e.target.value})}
					/>
				)}
			</div>
			<div className="min-h-full grow place-self-end">
				<Button
					variant='primary'
					onClick={handleSubmit}
				>
					Transmettre la demande
				</Button>
				</div>
		</main>
	);
}

export default Register;
import { useState } from 'react'

import { Input } from '../components/input'
import { Button } from '../components/button'

function PartnerRegister() {
	const [companyName, setCompanyName] = useState('');
	const [professionalEmail, setProfessionalEmail] = useState('');
	const [socialReason, setSocialReason] = useState('');
	const [address, setAddress] = useState('');
	const [activitySector, setActivitySector] = useState('');

  return (
    <div className="min-h-full p-10 font-marianne">
      <h1 className="font-marianne text-title-1 leading-11 font-bold text-blue-deep">
        Devenir partenaire référencé
      </h1>
      <p className="mt-1 font-spectral text-body leading-6 text-slate">
        Vérification par l'administration de votre entreprise sous 48h ouvrées.
      </p>
      <div className="min-h-full flex flex-col gap-4 mt-6">
				<div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
					<Input
						label="Nom de l'entreprise"
						id="company-name"
						name="company-name"
						type="text"
						placeholder="Nom de l'entreprise"
						value={companyName}
						onChange={(e) => setCompanyName(e.target.value)}
					/>
					<Input
						label="Courriel professionnel"
						id="professional-email"
						name="professional-email"
						type="email"
						placeholder=""
						value={professionalEmail}
						onChange={(e) => setProfessionalEmail(e.target.value)}
					/>
					<Input
						label="Raison sociale"
						id="social-reason"
						name="social-reason"
						type="text"
						placeholder=""
						value={socialReason}
						onChange={(e) => setSocialReason(e.target.value)}
					/>
					<Input
						label="Adresse"
						id="address"
						name="address"
						type="text"
						placeholder=""
						value={address}
						onChange={(e) => setAddress(e.target.value)}
					/>
					<Input
						label="Secteur d'activité"
						id="activity-sector"
						name="activity-sector"
						type="text"
						placeholder=""
						value={activitySector}
						onChange={(e) => setActivitySector(e.target.value)}
					/>
				</div>
				<div className="min-h-full grow place-self-end">
					<a href="" className="place-self-end">
						<Button
							variant='primary'
						>
							Transmettre la demande
						</Button>
					</a>
				</div>
			</div>
		</div>
	)
}

export default PartnerRegister;
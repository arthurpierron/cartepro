export interface EmployerData {
    companyName: string,
    siren: string
}

export interface Employer extends EmployerData {
    id: string
}
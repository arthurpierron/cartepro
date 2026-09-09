import { api } from './client'

export interface Category {
  nom: string
}

export async function fetchCategories(): Promise<Category[]> {
  const response = await api.get<Category[]>('/categories')
  return response.data
}

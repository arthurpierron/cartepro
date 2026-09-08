export interface Partner {
    email: string,
    password: string,
    companyName: string,
    companyDescription: string,
    /**
     * Sent in addition right now, still ignored by the back (registerPartner
     * doesn't accept categoryId yet): preparation for search by category.
     */
    categoryId: string,
    /** Chosen via a region dropdown, but stored in companyLocation: the only address field the back persists today. */
    companyLocation: string,
    siren: string,
    socialPurpose: string
}

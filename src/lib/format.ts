const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

/** Catalogue prices, which are in US dollars. Shoppers' prices come from `useRegion`. */
export const formatPrice = (amount: number) => currency.format(amount)

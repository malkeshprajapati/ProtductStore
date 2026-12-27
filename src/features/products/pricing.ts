export const salePrice = (price: number, discountPercentage: number) =>
  Math.round(price * (100 - discountPercentage)) / 100

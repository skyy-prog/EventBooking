// Used for money (paise) and seat counts, which must never have decimals.
export const wholeNumber = {
  validator: Number.isInteger,
  message: '{PATH} must be a whole number',
};

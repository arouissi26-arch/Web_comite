/** Never publish names without permission. Email is supplied at build time. */
export const showMembers = false;
export const contactEmail = import.meta.env.PUBLIC_CONTACT_EMAIL || '';

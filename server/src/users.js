/** @typedef {{ username: string, passwordHash: string, userId: string }} UserRow */

/** @type {Map<string, UserRow>} */
export const usersByUsername = new Map();

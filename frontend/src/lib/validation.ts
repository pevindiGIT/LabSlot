// The limits mirror the backend's RegisterRequest and LoginRequest.

export function emailError(email: string) {
  const value = email.trim()
  if (!value) return 'Enter your email address.'
  if (value.length > 254) return 'Email can be at most 254 characters.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Enter an email address like name@university.edu.'
}

export function fullNameError(name: string) {
  const value = name.trim()
  if (!value) return 'Enter your full name.'
  if (value.length > 100) return 'Name can be at most 100 characters.'
}

export function newPasswordError(password: string) {
  if (!password) return 'Create a password.'
  if (password.length < 8 || password.length > 72) return 'Use 8 to 72 characters.'
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) return 'Include at least one letter and one number.'
  // BCrypt's limit is in bytes, and non-ASCII characters take more than one.
  if (new TextEncoder().encode(password).length > 72) return 'This password is too long. Use fewer special characters.'
}

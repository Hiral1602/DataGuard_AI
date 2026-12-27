
export function getPasswordRequirements(password: string) {
  return [
    {
      label: "Minimum 8 characters",
      valid: password.length >= 8,
    },
    {
      label: "At least one uppercase letter",
      valid: /[A-Z]/.test(password),
    },
    {
      label: "At least one lowercase letter",
      valid: /[a-z]/.test(password),
    },
    {
      label: "At least one number",
      valid: /[0-9]/.test(password),
    },
    {
      label: "At least one special character",
      valid: /[^A-Za-z0-9\s]/.test(password),
    },
  ];
}

export function isPasswordValid(password: string): boolean {
  return getPasswordRequirements(password).every(
    (requirement) => requirement.valid
  );
}

function randomIndex(max: number): number {
  const array = new Uint32Array(1);
  const limit = Math.floor(4294967296 / max) * max;

  do {
    crypto.getRandomValues(array);
  } while (array[0] >= limit);

  return array[0] % max;
}

export function generatePassword(length = 16): string {
  const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lowercase = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "0123456789";
  const special = "!@#$%^&*_-+";

  const allCharacters =
    uppercase + lowercase + numbers + special;

  const pick = (characters: string) =>
    characters[randomIndex(characters.length)];

  const password = [
    pick(uppercase),
    pick(lowercase),
    pick(numbers),
    pick(special),
  ];

  while (password.length < Math.max(8, length)) {
    password.push(pick(allCharacters));
  }

  // Randomly shuffle the password characters
  for (let i = password.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);

    [password[i], password[j]] =
      [password[j], password[i]];
  }

  return password.join("");
}

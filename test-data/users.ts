export const PASSWORD = 'secret_sauce';
export const users = {
    standard: 'standard_user',
    locked: 'locked_out_user',
    problem: 'problem_user',
    glitch: 'performance_glitch_user',
    error: 'error_user',
    visual: 'visual_user',
} as const;

export const invalid = {
    username: 'invalid_user',
    password: 'wrong_password'
} as const;

export const caseVariants = {
    usernameUppercase: 'STANDARD_USER',
    usernameMixedCase: 'Standard_User',
    passwordUppercase: 'SECRET_SAUCE',
} as const;

export const whitespaceVariants = {
    usernameLeading: ' standard_user',
    usernameTrailing: 'standard_user ',
    passwordTrailing: 'secret_sauce ',
} as const;

export const unsafeInputs = {
    scriptTag: '<script>alert(1)</script>',
    longString: 'a'.repeat(500),
    sqlLike: "' OR 1=1 --",
} as const;
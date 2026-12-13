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
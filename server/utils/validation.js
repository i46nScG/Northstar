import { z } from "zod";

export const usernameSchema = z
    .string({ required_error: "Username is required." })
    .trim()
    .toLowerCase()
    .regex(
        /^[a-z0-9_]{3,24}$/,
        "Username must be 3–24 characters and use only lowercase letters, numbers, and underscores.",
    );

export const displayNameSchema = z
    .string({ required_error: "Display name is required." })
    .trim()
    .min(1, "Display name is required.")
    .max(50, "Display name must be at most 50 characters.");

export const emailSchema = z
    .string({ required_error: "Email is required." })
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(254, "Email must be at most 254 characters.");

const acceptedRegistrationEmailDomains = new Set([
    "gmail.com",
    "googlemail.com",
    "outlook.com",
    "hotmail.com",
    "live.com",
    "msn.com",
    "yahoo.com",
    "yahoo.co.id",
    "ymail.com",
    "rocketmail.com",
    "icloud.com",
    "me.com",
    "mac.com",
    "proton.me",
    "protonmail.com",
    "zoho.com",
    "aol.com",
    "gmx.com",
    "mail.com",
    "tuta.com",
    "tutamail.com",
    "tutanota.com",
]);

const registrationEmailSchema = emailSchema.refine(
    (email) => acceptedRegistrationEmailDomains.has(email.slice(email.lastIndexOf("@") + 1)),
    {
        message: `Invalid email. Please use a valid email address to regsiter.`,
    },
);

export const passwordSchema = z
    .string({ required_error: "Password is required." })
    .min(8, "Password must be between 8 and 72 characters.")
    .max(72, "Password must be between 8 and 72 characters.");

export const registerSchema = z.object({
    username: usernameSchema,
    displayName: displayNameSchema,
    email: registrationEmailSchema,
    password: passwordSchema,
    acceptedTerms: z.literal(true, {
        error: "You must agree to the Terms of Service.",
    }),
    acceptedPrivacy: z.literal(true, {
        error: "You must agree to the Privacy Policy.",
    }),
});

export const loginSchema = z.object({
    identifier: z
        .string({ required_error: "Username or email is required." })
        .trim()
        .toLowerCase()
        .min(1, "Please provide your username or email.")
        .max(254),
    password: z
        .string({ required_error: "Password is required." })
        .min(1, "Please provide your password.")
        .max(72, "Password must be at most 72 characters."),
});

export const bioSchema = z.string().trim().max(160, "Bio must be at most 160 characters.");

export const updateProfileSchema = z.object({
    displayName: displayNameSchema,
    bio: bioSchema,
});

export const updateUsernameSchema = z.object({
    username: usernameSchema,
});

export const updateEmailSchema = z.object({
    email: emailSchema,
    currentPassword: z
        .string({ required_error: "Current password is required." })
        .min(1, "Current password is required.")
        .max(72),
});

export const updatePasswordSchema = z.object({
    currentPassword: z
        .string({ required_error: "Current password is required." })
        .min(1, "Current password is required.")
        .max(72),
    newPassword: passwordSchema,
});

export const updatePrivacySchema = z.object({
    isPrivate: z.boolean({ required_error: "isPrivate must be a boolean." }),
});

export const MAX_POST_LENGTH = 500;

export const createPostSchema = z
    .object({
        content: z
            .string({ required_error: "Post content is required." })
            .trim()
            .min(1, "Post cannot be empty.")
            .max(MAX_POST_LENGTH, `Post must be at most ${MAX_POST_LENGTH} characters.`),
    })
    .strict("Posts can only contain text. Media or extra fields are not allowed.");

export function formatZodError(error) {
    return error.issues?.[0]?.message || "Invalid input.";
}

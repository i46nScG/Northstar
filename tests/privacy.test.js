import { beforeAll, afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../server/config/prisma.js";
import { canViewerSeeUserPosts, canViewFollowLists } from "../server/utils/privacy.js";

beforeAll(async () => {
    await prisma.notification.deleteMany();
    await prisma.like.deleteMany();
    await prisma.follow.deleteMany();
    await prisma.post.deleteMany();
    await prisma.user.deleteMany();
});

beforeEach(async () => {
    await prisma.notification.deleteMany();
    await prisma.like.deleteMany();
    await prisma.follow.deleteMany();
    await prisma.post.deleteMany();
    await prisma.user.deleteMany();
});

afterAll(async () => {
    await prisma.notification.deleteMany();
    await prisma.like.deleteMany();
    await prisma.follow.deleteMany();
    await prisma.post.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
});

describe("privacy utilities", () => {
    it("allows public accounts, owners, admins, and accepted followers", async () => {
        const publicUser = await prisma.user.create({
            data: {
                username: "public_user",
                displayName: "Public",
                email: "public@example.test",
                passwordHash: "hash",
            },
        });
        const owner = await prisma.user.create({
            data: {
                username: "private_owner",
                displayName: "Owner",
                email: "owner@example.test",
                passwordHash: "hash",
                isPrivate: true,
            },
        });

        expect(await canViewerSeeUserPosts(publicUser, null)).toBe(true);
        expect(await canViewerSeeUserPosts(owner, { id: owner.id, role: "USER" })).toBe(true);
        expect(await canViewerSeeUserPosts(owner, { id: "other", role: "ADMIN" })).toBe(true);

        const follower = await prisma.user.create({
            data: {
                username: "accepted_follower",
                displayName: "Follower",
                email: "follower@example.test",
                passwordHash: "hash",
            },
        });
        await prisma.follow.create({
            data: { followerId: follower.id, followingId: owner.id, status: "ACCEPTED" },
        });
        expect(await canViewerSeeUserPosts(owner, { id: follower.id, role: "USER" })).toBe(true);
        expect(await canViewFollowLists(owner, { id: follower.id, role: "USER" })).toBe(true);
    });

    it("denies private posts and follow lists to anonymous and pending users", async () => {
        const owner = await prisma.user.create({
            data: {
                username: "private_user",
                displayName: "Private",
                email: "private@example.test",
                passwordHash: "hash",
                isPrivate: true,
            },
        });
        const pending = await prisma.user.create({
            data: {
                username: "pending_user",
                displayName: "Pending",
                email: "pending@example.test",
                passwordHash: "hash",
            },
        });
        await prisma.follow.create({
            data: { followerId: pending.id, followingId: owner.id, status: "PENDING" },
        });

        expect(await canViewerSeeUserPosts(owner, null)).toBe(false);
        expect(await canViewerSeeUserPosts(owner, { id: pending.id, role: "USER" })).toBe(false);
        expect(await canViewFollowLists(owner, null)).toBe(false);
        expect(await canViewFollowLists(owner, { id: pending.id, role: "USER" })).toBe(false);
    });
});

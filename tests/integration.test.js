import { beforeAll, afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import supertest from "supertest";
import bcrypt from "bcryptjs";

vi.mock("../server/config/redis.js", async () => {
    const { default: session } = await import("express-session");
    class UpstashSessionStore extends session.MemoryStore {}
    return {
        redis: {},
        UpstashSessionStore,
    };
});

vi.mock("../server/middlewares/turnstile.js", () => ({
    requireTurnstile: (req, res, next) => next(),
}));

const { default: app } = await import("../server/app.js");
const { prisma } = await import("../server/config/prisma.js");

async function cleanDatabase() {
    await prisma.notification.deleteMany();
    await prisma.like.deleteMany();
    await prisma.follow.deleteMany();
    await prisma.post.deleteMany();
    await prisma.user.deleteMany();
}

async function getCsrf(agent) {
    const response = await agent.get("/api/csrf");
    expect(response.status).toBe(200);
    return response.body.csrfToken;
}

async function createUser(overrides = {}) {
    return prisma.user.create({
        data: {
            username: overrides.username || "test_user",
            displayName: overrides.displayName || "Test User",
            email: overrides.email || `${overrides.username || "test_user"}@example.test`,
            passwordHash: overrides.passwordHash || "hash",
            isPrivate: overrides.isPrivate ?? false,
            role: overrides.role || "USER",
            isSuspended: overrides.isSuspended ?? false,
        },
    });
}

async function loginAgent(agent, identifier, password = "Password123!") {
    const csrfToken = await getCsrf(agent);
    const response = await agent
        .post("/api/auth/login")
        .set("X-CSRF-Token", csrfToken)
        .send({ identifier, password, turnstileToken: "test-token" });
    expect(response.status).toBe(200);
    return csrfToken;
}

beforeAll(async () => {
    await cleanDatabase();
});

beforeEach(async () => {
    await cleanDatabase();
});

afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
});

describe("authentication and authorization", () => {
    it("registers, persists login, and logs out with a valid CSRF session", async () => {
        const agent = supertest.agent(app);
        const csrfToken = await getCsrf(agent);

        const register = await agent
            .post("/api/auth/register")
            .set("X-CSRF-Token", csrfToken)
            .send({
                username: "phase2_user",
                displayName: "Phase Two",
                email: "phase2@gmail.com",
                password: "Password123!",
                acceptedTerms: true,
                acceptedPrivacy: true,
                turnstileToken: "test-token",
            });
        expect(register.status).toBe(201);
        expect(register.body.message).toBe("Your account has been created. You can now sign in.");
        const registeredUser = await prisma.user.findUnique({
            where: { username: "phase2_user" },
        });
        expect(registeredUser).not.toBeNull();
        expect(registeredUser.email).toBe("phase2@gmail.com");

        await loginAgent(agent, "phase2_user");
        const me = await agent.get("/api/auth/me");
        expect(me.status).toBe(200);
        expect(me.body.user.username).toBe("phase2_user");

        const freshAgent = supertest.agent(app);
        const wrongPassword = await getCsrf(freshAgent);
        const failedLogin = await freshAgent
            .post("/api/auth/login")
            .set("X-CSRF-Token", wrongPassword)
            .send({
                identifier: "phase2_user",
                password: "WrongPassword123!",
                turnstileToken: "test-token",
            });
        expect(failedLogin.status).toBe(401);
        expect(failedLogin.body.error).toBe("Incorrect username/email or password.");

        const logoutToken = await getCsrf(agent);
        const logout = await agent
            .post("/api/auth/logout")
            .set("X-CSRF-Token", logoutToken);
        expect(logout.status).toBe(200);

        const afterLogout = await agent.get("/api/auth/me");
        expect(afterLogout.body.user).toBeNull();
    });

    it("rejects protected endpoints without login and enforces admin-only routes", async () => {
        const agent = supertest(app);
        const notifications = await agent.get("/api/notifications");
        expect(notifications.status).toBe(401);
        expect(notifications.body.error).toBe("Authentication required.");

        const csrfAgent = supertest.agent(app);
        await getCsrf(csrfAgent);
        const invalidCsrf = await csrfAgent
            .post("/api/posts")
            .set("X-CSRF-Token", "invalid-token")
            .send({ content: "must be rejected" });
        expect(invalidCsrf.status).toBe(403);
        expect(invalidCsrf.body.error).toBe(
            "Invalid security token. Refresh and try again.",
        );

        const member = await createUser({
            username: "regular_member",
            email: "regular@example.test",
            passwordHash: await bcrypt.hash("Password123!", 12),
        });
        const memberAgent = supertest.agent(app);
        await loginAgent(memberAgent, member.username);

        const stats = await memberAgent.get("/api/admin/stats");
        expect(stats.status).toBe(403);
    });
});

describe("posts, feed, and privacy", () => {
    it("creates, edits, likes, replies to, and deletes posts", async () => {
        const passwordHash = await bcrypt.hash("Password123!", 12);
        await createUser({
            username: "post_owner",
            email: "post-owner@example.test",
            passwordHash,
        });
        const agent = supertest.agent(app);
        await loginAgent(agent, "post_owner");
        const csrfToken = await getCsrf(agent);

        const created = await agent
            .post("/api/posts")
            .set("X-CSRF-Token", csrfToken)
            .send({ content: "Original post" });
        expect(created.status).toBe(201);
        expect(created.body.post.content).toBe("Original post");

        const edited = await agent
            .patch(`/api/posts/${created.body.post.id}`)
            .set("X-CSRF-Token", csrfToken)
            .send({ content: "Edited post" });
        expect(edited.status).toBe(200);
        expect(edited.body.post.content).toBe("Edited post");

        const liked = await agent
            .post(`/api/posts/${created.body.post.id}/like`)
            .set("X-CSRF-Token", csrfToken);
        expect(liked.status).toBe(200);
        expect(liked.body).toEqual({ liked: true, likeCount: 1 });
        const storedLike = await prisma.like.findUnique({
            where: {
                userId_postId: {
                    userId: (await prisma.user.findUnique({ where: { username: "post_owner" } })).id,
                    postId: created.body.post.id,
                },
            },
        });
        expect(storedLike).not.toBeNull();

        const unliked = await agent
            .delete(`/api/posts/${created.body.post.id}/like`)
            .set("X-CSRF-Token", csrfToken);
        expect(unliked.status).toBe(200);
        expect(unliked.body).toEqual({ liked: false, likeCount: 0 });

        const replied = await agent
            .post(`/api/posts/${created.body.post.id}/replies`)
            .set("X-CSRF-Token", csrfToken)
            .send({ content: "A reply" });
        expect(replied.status).toBe(201);
        expect(replied.body.reply.parentId).toBe(created.body.post.id);

        const detail = await agent.get(`/api/posts/${created.body.post.id}`);
        expect(detail.status).toBe(200);
        expect(detail.body.replies).toHaveLength(1);

        const deleted = await agent
            .delete(`/api/posts/${replied.body.reply.id}`)
            .set("X-CSRF-Token", csrfToken);
        expect(deleted.status).toBe(200);
        expect(deleted.body.id).toBe(replied.body.reply.id);
        expect(await prisma.post.findUnique({ where: { id: replied.body.reply.id } })).toBeNull();

        const deletedParent = await agent
            .delete(`/api/posts/${created.body.post.id}`)
            .set("X-CSRF-Token", csrfToken);
        expect(deletedParent.status).toBe(200);
        expect(await prisma.post.findUnique({ where: { id: created.body.post.id } })).toBeNull();

        await createUser({
            username: "other_owner",
            email: "other-owner@example.test",
            passwordHash: await bcrypt.hash("Password123!", 12),
        });
        const protectedPost = await prisma.post.create({
            data: {
                content: "Owner-only content",
                authorId: (await prisma.user.findUnique({ where: { username: "post_owner" } })).id,
            },
        });
        const otherAgent = supertest.agent(app);
        await loginAgent(otherAgent, "other_owner");
        const otherToken = await getCsrf(otherAgent);
        const forbiddenEdit = await otherAgent
            .patch(`/api/posts/${protectedPost.id}`)
            .set("X-CSRF-Token", otherToken)
            .send({ content: "Unauthorized edit" });
        expect(forbiddenEdit.status).toBe(403);
        expect(forbiddenEdit.body.error).toBe("You can only edit your own posts.");
        expect(
            await prisma.post.findUnique({ where: { id: protectedPost.id } }),
        ).toMatchObject({ content: "Owner-only content" });
    });

    it("paginates the feed and preserves public/private post visibility", async () => {
        const publicOwner = await createUser({
            username: "public_owner",
            email: "public-owner@example.test",
        });
        const privateOwner = await createUser({
            username: "private_owner",
            email: "private-owner@example.test",
            isPrivate: true,
        });

        await prisma.post.create({
            data: { content: "Public post", authorId: publicOwner.id },
        });
        await prisma.post.create({
            data: { content: "Second public post", authorId: publicOwner.id },
        });
        await prisma.post.create({
            data: { content: "Private post", authorId: privateOwner.id },
        });

        const anonymousFeed = await supertest(app).get("/api/posts?limit=1");
        expect(anonymousFeed.status).toBe(200);
        expect(anonymousFeed.body.posts).toHaveLength(1);
        expect(["Public post", "Second public post"]).toContain(
            anonymousFeed.body.posts[0].content,
        );
        expect(anonymousFeed.body.nextCursor).toBeTruthy();

        const secondPage = await supertest(app).get(
            `/api/posts?limit=1&cursor=${encodeURIComponent(anonymousFeed.body.nextCursor)}`,
        );
        expect(secondPage.status).toBe(200);
        expect(secondPage.body.posts).toHaveLength(1);
        expect(secondPage.body.posts[0].content).not.toBe(
            anonymousFeed.body.posts[0].content,
        );

        const privateProfile = await supertest(app).get("/api/users/private_owner");
        expect(privateProfile.status).toBe(200);
        expect(privateProfile.body.canViewPosts).toBe(false);
        expect(privateProfile.body.profile.username).toBe("private_owner");

        const privatePosts = await supertest(app).get("/api/posts/user/private_owner");
        expect(privatePosts.status).toBe(403);
        expect(privatePosts.body.error).toBe("This account is private.");
    });

    it("handles follow requests, accepted followers, and private follow lists", async () => {
        const passwordHash = await bcrypt.hash("Password123!", 12);
        await createUser({
            username: "private_owner",
            email: "owner@example.test",
            passwordHash,
            isPrivate: true,
        });
        await createUser({
            username: "pending_follower",
            email: "pending-follower@example.test",
            passwordHash,
        });

        const ownerAgent = supertest.agent(app);
        await loginAgent(ownerAgent, "private_owner");
        const ownerToken = await getCsrf(ownerAgent);

        const followerAgent = supertest.agent(app);
        await loginAgent(followerAgent, "pending_follower");
        const followerToken = await getCsrf(followerAgent);

        const follow = await followerAgent
            .post("/api/follows/private_owner")
            .set("X-CSRF-Token", followerToken);
        expect(follow.status).toBe(201);
        expect(follow.body.status).toBe("PENDING");

        const pendingPostLists = await followerAgent.get("/api/follows/private_owner/followers");
        expect(pendingPostLists.status).toBe(403);
        expect(pendingPostLists.body.error).toBe(
            "This account's follow lists are private.",
        );

        const ownerRecord = await prisma.user.findUnique({
            where: { username: "private_owner" },
        });
        const pendingPost = await prisma.post.create({
            data: { content: "Pending follower must not see", authorId: ownerRecord.id },
        });
        const pendingDetail = await followerAgent.get(`/api/posts/${pendingPost.id}`);
        expect(pendingDetail.status).toBe(403);
        expect(pendingDetail.body.error).toBe("This account is private.");

        const requests = await ownerAgent.get("/api/follows/requests");
        expect(requests.status).toBe(200);
        expect(requests.body.requests).toHaveLength(1);

        const accepted = await ownerAgent
            .post(`/api/follows/requests/${requests.body.requests[0].id}/accept`)
            .set("X-CSRF-Token", ownerToken);
        expect(accepted.status).toBe(200);

        const followerLists = await followerAgent.get("/api/follows/private_owner/followers");
        expect(followerLists.status).toBe(200);
        expect(followerLists.body.users.map((user) => user.username)).toContain(
            "pending_follower",
        );

        const ownerLists = await ownerAgent.get("/api/follows/private_owner/followers");
        expect(ownerLists.status).toBe(200);
        expect(ownerLists.body.users.map((user) => user.username)).toContain(
            "pending_follower",
        );

        const followerProfile = await followerAgent.get("/api/users/private_owner");
        expect(followerProfile.status).toBe(200);
        expect(followerProfile.body.followStatus).toBe("ACCEPTED");
        expect(followerProfile.body.canViewPosts).toBe(true);

        const owner = await prisma.user.findUnique({ where: { username: "private_owner" } });
        const privatePost = await prisma.post.create({
            data: { content: "Followers-only post", authorId: owner.id },
        });
        const acceptedDetail = await followerAgent.get(`/api/posts/${privatePost.id}`);
        expect(acceptedDetail.status).toBe(200);
        expect(acceptedDetail.body.post.content).toBe("Followers-only post");
    });
});

describe("notifications", () => {
    it("returns unread count and marks notifications read", async () => {
        const recipient = await createUser({
            username: "notification_user",
            email: "notification@example.test",
        });
        const actor = await createUser({
            username: "notification_actor",
            email: "notification-actor@example.test",
        });
        await prisma.notification.create({
            data: {
                recipientId: recipient.id,
                actorId: actor.id,
                type: "FOLLOW",
                read: false,
            },
        });

        const hashPassword = await bcrypt.hash("Password123!", 12);
        await prisma.user.update({
            where: { id: recipient.id },
            data: { passwordHash: hashPassword },
        });

        const agent = supertest.agent(app);
        await loginAgent(agent, "notification_user");
        const notifications = await agent.get("/api/notifications");
        expect(notifications.status).toBe(200);
        expect(notifications.body.unreadCount).toBe(1);

        const csrfToken = await getCsrf(agent);
        const marked = await agent
            .patch("/api/notifications/read")
            .set("X-CSRF-Token", csrfToken);
        expect(marked.status).toBe(200);
        expect(marked.body.unreadCount).toBe(0);
        expect(marked.body.message).toBe("Notifications marked as read.");
        expect(
            await prisma.notification.count({
                where: { recipientId: recipient.id, read: false },
            }),
        ).toBe(0);

        const reread = await agent.get("/api/notifications");
        expect(reread.body.unreadCount).toBe(0);
    });
});

describe("admin moderation authorization", () => {
    it("allows admin stats and rejects regular-user admin access", async () => {
        const passwordHash = await bcrypt.hash("Password123!", 12);
        await createUser({
            username: "admin_user",
            email: "admin@example.test",
            passwordHash,
            role: "ADMIN",
        });
        await createUser({
            username: "member_user",
            email: "member@example.test",
            passwordHash,
        });

        const adminAgent = supertest.agent(app);
        await loginAgent(adminAgent, "admin_user");
        const stats = await adminAgent.get("/api/admin/stats");
        expect(stats.status).toBe(200);
        expect(stats.body.summary).toBeDefined();
        expect(stats.body.summary.totalUsers).toBe(2);

        const memberRecord = await prisma.user.findUnique({
            where: { username: "member_user" },
        });
        const adminToken = await getCsrf(adminAgent);
        const detail = await adminAgent.get(`/api/admin/users/${memberRecord.id}`);
        expect(detail.status).toBe(200);
        expect(detail.body.user.username).toBe("member_user");

        const memberAgent = supertest.agent(app);
        await loginAgent(memberAgent, "member_user");
        const usersBeforeSuspension = await memberAgent.get("/api/admin/users");
        expect(usersBeforeSuspension.status).toBe(403);

        const suspended = await adminAgent
            .patch(`/api/admin/users/${memberRecord.id}/suspend`)
            .set("X-CSRF-Token", adminToken)
            .send({ isSuspended: true });
        expect(suspended.status).toBe(200);
        expect(suspended.body.user.isSuspended).toBe(true);
        expect(
            await prisma.user.findUnique({ where: { id: memberRecord.id } }),
        ).toMatchObject({ isSuspended: true });
    });
});

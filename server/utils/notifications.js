import { prisma } from "../config/prisma.js";

export async function createNotification({
    recipientId,
    actorId,
    type,
    postId = null,
}) {
    if (!recipientId || !actorId || recipientId === actorId) {
        return;
    }

    try {
        await prisma.notification.create({
            data: {
                recipientId,
                actorId,
                type,
                postId,
            },
        });
    } catch (error) {
        console.error("Failed to create notification:", error);
    }
}

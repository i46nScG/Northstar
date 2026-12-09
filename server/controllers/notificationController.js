import { prisma } from "../config/prisma.js";

export async function getNotifications(req, res, next) {
    try {
        const userId = req.session.user.id;

        const [notifications, unreadCount] = await Promise.all([
            prisma.notification.findMany({
                where: { recipientId: userId },
                orderBy: { createdAt: "desc" },
                take: 40,
                select: {
                    id: true,
                    type: true,
                    read: true,
                    postId: true,
                    createdAt: true,
                    actor: {
                        select: {
                            id: true,
                            username: true,
                            displayName: true,
                            role: true,
                        },
                    },
                    post: {
                        select: {
                            id: true,
                            content: true,
                        },
                    },
                },
            }),
            prisma.notification.count({
                where: { recipientId: userId, read: false },
            }),
        ]);

        res.json({ notifications, unreadCount });
    } catch (error) {
        next(error);
    }
}

export async function markNotificationsRead(req, res, next) {
    try {
        await prisma.notification.updateMany({
            where: {
                recipientId: req.session.user.id,
                read: false,
            },
            data: { read: true },
        });

        res.json({ message: "Notifications marked as read.", unreadCount: 0 });
    } catch (error) {
        next(error);
    }
}

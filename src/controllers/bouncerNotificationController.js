import mongoose from "mongoose";
import Notification from "../models/notificationModel.js";


// ========================================
// GET MY NOTIFICATIONS
// GET /api/bouncer/notifications
// ========================================

export const getNotifications = async (req, res, next) => {

    try {

        const userId = req.user._id;

        const [notifications, unreadCount] = await Promise.all([
            Notification.find({ userId })
                .sort({ createdAt: -1 })
                .limit(50),
            Notification.countDocuments({
                userId,
                isRead: false
            })
        ]);


        return res.status(200).json({

            success: true,

            message: "Notifications fetched successfully",

            data: {
                unreadCount,
                notifications
            }

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
//  MARK SINGLE NOTIFICATION AS READ
// PATCH /api/bouncer/notifications/:notificationId/read
// ========================================

export const markNotificationRead = async (req, res, next) => {

    try {

        const userId = req.user._id;
        const { notificationId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(notificationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID"
            });
        }

        const notification = await Notification.findOneAndUpdate(
            {
                _id: notificationId,
                userId
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date()
                }
            },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }


        return res.status(200).json({

            success: true,

            message: "Notification marked as read",

            data: notification

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
//  MARK ALL NOTIFICATIONS AS READ
// PATCH /api/bouncer/notifications/read-all
// ========================================

export const markAllNotificationsRead = async (req, res, next) => {

    try {

        const userId = req.user._id;

        await Notification.updateMany(
            {
                userId,
                isRead: false
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date()
                }
            }
        );


        return res.status(200).json({

            success: true,

            message: "All notifications marked as read"

        });

    } catch (error) {

        next(error);

    }

};
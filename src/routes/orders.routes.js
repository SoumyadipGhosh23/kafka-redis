import express from "express"
import { producer } from "../kafka/index.js";

const router = express.Router();

router.post("/", async (req, res) => {
    try {
        const { userId, items, totalAmount } = req.body;

        if (!userId || !Array.isArray(items) || items.length === 0 || !totalAmount) {
            return res.status(400).json({ success: false, message: "Invalid payload" });
        }

        const order = {
            orderId: `ord_${Date.now()}`,
            userId,
            items,
            totalAmount,
            createdAt: new Date().toISOString(),
        };

        await producer.send({
            topic: process.env.KAFKA_ORDER_TOPIC || "order-created",
            messages: [{ key: order.orderId, value: JSON.stringify(order) }],
        });

        return res.status(202).json({
            success: true,
            message: "Order accepted and event published",
            order,
        });
    } catch (error) {
        console.error("Order produce error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to publish order event" });
    }
});

export default router

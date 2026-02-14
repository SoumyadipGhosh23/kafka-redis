import dotenv from 'dotenv'
import { kafka } from '../index.js';
import { connectRedis, redisClient } from '../../redis/index.js';

dotenv.config();

async function run() {
    await connectRedis();

    const consumer = kafka.consumer({ groupId: "order-events-group" });
    await consumer.connect();
    await consumer.subscribe({
        topic: process.env.KAFKA_ORDER_TOPIC || "order-created",
        fromBeginning: false,
    });

    console.log("Order consumer started");

    await consumer.run({
        eachMessage: async ({ message }) => {
            const value = message.value?.toString();
            if (!value) return;

            const order = JSON.parse(value);

            await redisClient.incr("metrics:orders:created");
            await redisClient.lPush("orders:recent", JSON.stringify(order));
            await redisClient.lTrim("orders:recent", 0, 19);

            console.log("Processed order event:", order.orderId);
        },
    });
}

run().catch((err) => {
    console.error("Worker error:", err.message);
    process.exit(1);
});

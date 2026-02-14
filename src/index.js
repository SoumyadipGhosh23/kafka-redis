
import express from "express";
import productsRouter from "./routes/products.routes.js";
import ordersRouter from "./routes/orders.routes.js";
import dotenv from "dotenv";
import { connectRedis } from "./redis/index.js";
import { connectProducer } from "./kafka/index.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get("/health", (_, res) => {
    res.status(200).json({ ok: true, service: "ecommerce-api" });
});

app.use("/api/products", productsRouter);
app.use("/api/orders", ordersRouter);


async function startServer() {
    await connectRedis();
    await connectProducer();
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

}

startServer().catch((err) => {
    console.error("Startup error:", err.message);
    process.exit(1);
});
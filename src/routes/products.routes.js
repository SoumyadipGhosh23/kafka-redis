
import express from "express";
import { fetchProducts } from "../services/freeapi.service.js";
import { redisClient } from "../redis/index.js";

const router = express.Router();

router.get("/", async (req, res) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const cacheKey = `products:${page}:${limit}`;
        const ttl = Number(process.env.PRODUCTS_CACHE_TTL) || 60;

        const cached = await redisClient.get(cacheKey);
        if (cached) {
            return res.status(200).json({
                success: true,
                source: "redis-cache",
                data: JSON.parse(cached),
            });
        }

        const data = await fetchProducts(page, limit);
        await redisClient.setEx(cacheKey, ttl, JSON.stringify(data));

        return res.status(200).json({
            success: true,
            source: "freeapi",
            data,
        });
    } catch (error) {
        console.error("Products fetch error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch products",
        });
    }
});

// Clear one cache key by page/limit
router.delete("/cache", async (req, res) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const cacheKey = `products:${page}:${limit}`;

        const deleted = await redisClient.del(cacheKey);

        return res.status(200).json({
            success: true,
            message: deleted ? "Cache key deleted" : "Cache key not found",
            cacheKey,
        });
    } catch (error) {
        console.error("Cache delete error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to delete cache key",
        });
    }
});

export default router;

import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const FREEAPI_BASE_URL = process.env.FREEAPI_BASE_URL;

async function fetchProducts(page = 1, limit = 10) {
    console.log(FREEAPI_BASE_URL);
    const options = {
        method: "GET",
        url: `${FREEAPI_BASE_URL}/ecommerce/products`,
        params: { page: String(page), limit: String(limit) },
        headers: { accept: "application/json" },
        timeout: 5000,
    };

    const { data } = await axios.request(options);
    return data;
}

export { fetchProducts };

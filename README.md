# Kafka + Redis Ecommerce Playground

A minimal Express.js project to learn where **Redis** and **Kafka** fit in a real backend.

## What this project demonstrates

- Product data comes from a free external API (no local DB).
- Redis is used as a **cache layer** for product reads.
- Kafka is used as an **event backbone** for order creation.
- A separate worker consumes order events and updates Redis metrics.

## Why Redis and Kafka here

- Redis solves repeated slow reads by caching hot product queries.
- Kafka decouples order intake from downstream processing.
- This gives better response-time behavior and clearer scalability boundaries.

## Project structure

```text
src/
  index.js                          # app bootstrap (Express + Redis + Kafka producer connect)
  routes/
    products.routes.js              # GET products (cache-aside), DELETE cache key
    orders.routes.js                # POST order -> publish Kafka event
  services/
    freeapi.service.js              # external ecommerce API call
  redis/
    index.js                        # Redis client and connection
  kafka/
    index.js                        # Kafka client and producer
    workers/
      order-events.worker.js        # Kafka consumer worker
```

## Prerequisites

- Node.js 18+
- Docker

## 1. Install dependencies

```bash
npm install
```

## 2. Add environment variables

Create a `.env` file:

```env
PORT=3000
FREEAPI_BASE_URL=https://api.freeapi.app/api/v1
REDIS_URL=redis://localhost:6379
PRODUCTS_CACHE_TTL=60
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=ecommerce-app
KAFKA_ORDER_TOPIC=order-created
```

## 3. Run Redis in Docker

```bash
docker pull redis:7
docker run -d --name local-redis -p 6379:6379 redis:7
docker ps
```

## 4. Run Kafka in Docker (Apache image)

```bash
docker rm -f local-kafka 2>/dev/null || true

docker run -d --name local-kafka \
  -p 9092:9092 \
  -e KAFKA_NODE_ID=1 \
  -e KAFKA_PROCESS_ROLES=broker,controller \
  -e KAFKA_LISTENERS=PLAINTEXT://:9092,CONTROLLER://:9093 \
  -e KAFKA_ADVERTISED_LISTENERS=PLAINTEXT://localhost:9092 \
  -e KAFKA_LISTENER_SECURITY_PROTOCOL_MAP=CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT \
  -e KAFKA_CONTROLLER_LISTENER_NAMES=CONTROLLER \
  -e KAFKA_CONTROLLER_QUORUM_VOTERS=1@localhost:9093 \
  -e KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR=1 \
  -e KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR=1 \
  -e KAFKA_TRANSACTION_STATE_LOG_MIN_ISR=1 \
  -e KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS=0 \
  -e KAFKA_CLUSTER_ID=MkU3OEVBNTcwNTJENDM2Qk \
  apache/kafka:3.7.1

docker ps
docker logs -f local-kafka
```

## 5. Run app and worker

Use two terminals:

Terminal 1:

```bash
npm run dev
```

Terminal 2:

```bash
npm run worker:orders
```

## 6. Test the flow

### Health check

```bash
curl "http://localhost:3000/health"
```

### Product cache behavior

```bash
curl "http://localhost:3000/api/products?page=1&limit=10"
curl "http://localhost:3000/api/products?page=1&limit=10"
```

- First call should return source as free API.
- Second call should return source as Redis cache.

### Clear one cache key

```bash
curl -X DELETE "http://localhost:3000/api/products/cache?page=1&limit=10"
```

### Publish order event

```bash
curl -X POST "http://localhost:3000/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "userId":"u_101",
    "items":[{"productId":"p1","qty":2}],
    "totalAmount":499
  }'
```

In the worker terminal, you should see:

```text
Processed order event: ord_...
```

### Verify Redis updates

```bash
docker exec -it local-redis redis-cli
GET metrics:orders:created
LRANGE orders:recent 0 5
```

## Execution model (important)

- Redis and Kafka run as separate Docker containers (separate services).
- Express API runs as one Node.js process.
- Worker runs as another Node.js process.
- API handles HTTP quickly; worker handles async event processing.

This is the core architecture pattern the repo is teaching.
